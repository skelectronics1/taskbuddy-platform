-- Fail closed: a service cannot accept bookings until its workflow is configured
-- and at least one verified, available, trained, service/area-eligible Partner exists.
-- This migration changes database function definitions only; it does not alter
-- feature switches, service activation states, or existing booking data.

create or replace function private.taskbuddy_snapshot_service_workflow()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $function$
declare
  v_config jsonb;
  v_version integer;
begin
  if tg_op = 'UPDATE' then
    if new.service_workflow_config_snapshot is distinct from old.service_workflow_config_snapshot
      or new.service_workflow_version is distinct from old.service_workflow_version then
      raise exception 'SERVICE_WORKFLOW_SNAPSHOT_IMMUTABLE';
    end if;
    return new;
  end if;

  select sc.workflow_config, sc.workflow_version
    into v_config, v_version
  from public.service_categories sc
  where sc.id = new.service_category_id
    and sc.activation_status = 'active';

  if not found then
    raise exception using errcode = '23514', message = 'SERVICE_NOT_AVAILABLE';
  end if;

  if v_config is null or v_config = '{}'::jsonb then
    raise exception using errcode = '23514', message = 'SERVICE_WORKFLOW_NOT_CONFIGURED';
  end if;

  new.service_workflow_config_snapshot := v_config;
  new.service_workflow_version := greatest(coalesce(v_version, 1), 1);
  new.service_form_data := coalesce(new.service_form_data, '{}'::jsonb);
  return new;
end;
$function$;

create or replace function private.enforce_taskbuddy_booking_controls()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_global public.booking_control_settings%rowtype;
  v_area public.service_areas%rowtype;
  v_area_control public.booking_area_controls%rowtype;
  v_service_control public.booking_area_service_controls%rowtype;
  v_config jsonb;
  v_slug text;
  v_limit integer;
  v_count bigint;
begin
  if (select public.taskbuddy_app_role()) <> 'customer'
     or auth.uid() is distinct from new.customer_user_id then
    raise exception using errcode='42501', message='Only the signed-in Customer can create a booking.';
  end if;

  perform pg_advisory_xact_lock(hashtext('taskbuddy-global-booking:' || new.requested_date::text));
  perform pg_advisory_xact_lock(hashtext('taskbuddy-area-booking:' || new.service_area_id::text || ':' || new.requested_date::text));

  select * into v_global from public.booking_control_settings where id=1;
  if not found or not v_global.global_enabled then
    raise exception using errcode='23514', message='BOOKING_GLOBAL_DISABLED: New bookings are temporarily paused by TaskBuddy.';
  end if;

  select * into v_area from public.service_areas where id=new.service_area_id;
  if not found or v_area.activation_status <> 'active' then
    raise exception using errcode='23514', message='BOOKING_AREA_INACTIVE: This service area is not active.';
  end if;

  select * into v_area_control from public.booking_area_controls where area_id=new.service_area_id;
  if not found or not v_area_control.enabled then
    raise exception using errcode='23514', message='BOOKING_AREA_DISABLED: Bookings are switched off in this area.';
  end if;

  select sc.workflow_config, sc.slug
    into v_config, v_slug
  from public.service_categories sc
  where sc.id=new.service_category_id and sc.activation_status='active';
  if not found then
    raise exception using errcode='23514', message='BOOKING_SERVICE_INACTIVE: This service is not active.';
  end if;
  if v_config is null or v_config = '{}'::jsonb then
    raise exception using errcode='23514', message='SERVICE_WORKFLOW_NOT_CONFIGURED';
  end if;

  select * into v_service_control from public.booking_area_service_controls
   where area_id=new.service_area_id and service_category_id=new.service_category_id;
  if not found or not v_service_control.enabled then
    raise exception using errcode='23514', message='BOOKING_SERVICE_AREA_DISABLED: This service is not available in the selected area.';
  end if;

  -- Do not create an orphan booking that cannot be offered to a verified Partner.
  if not exists (
    select 1
    from public.partner_service_categories psc
    join public.partner_service_areas psa
      on psa.partner_user_id = psc.partner_user_id
     and psa.service_area_id = new.service_area_id
    join public.partner_profiles pp
      on pp.user_id = psc.partner_user_id
    where psc.service_category_id = new.service_category_id
      and pp.onboarding_status = 'verified'
      and pp.availability_status = 'available'
      and exists (
        select 1 from public.partner_training_completions t
        where t.partner_user_id = pp.user_id
          and t.is_current = true
          and t.status = 'passed'
          and t.completed_at is not null
          and t.quiz_passed_at is not null
          and t.certificate_issued_at is not null
          and t.revoked_at is null
      )
      and (
        v_slug <> 'pickup-drop'
        or pp.vehicle_type = 'cycle'
        or (
          pp.vehicle_type = 'two_wheeler'
          and exists (
            select 1 from public.partner_identity_verifications v
            where v.partner_user_id = pp.user_id
              and v.identity_type = 'vehicle_rc'
              and v.status = 'verified'
          )
        )
      )
      and (v_slug <> 'pet-care' or pp.pet_care_opt_in = true)
      and (
        v_slug <> 'driving'
        or exists (
          select 1 from public.partner_identity_verifications v
          where v.partner_user_id = pp.user_id
            and v.identity_type = 'driving_license'
            and v.status = 'verified'
        )
      )
      and (
        new.required_skill_name is null
        or exists (
          select 1 from public.partner_skill_documents d
          where d.partner_user_id = pp.user_id
            and d.status = 'approved'
            and lower(btrim(d.skill_name)) = lower(btrim(new.required_skill_name))
        )
      )
  ) then
    raise exception using errcode='23514', message='BOOKING_PARTNER_COVERAGE_UNAVAILABLE';
  end if;

  if v_global.daily_limit is not null then
    select count(*) into v_count from public.bookings
      where requested_date=new.requested_date and booking_status <> 'cancelled';
    if v_count >= v_global.daily_limit then
      raise exception using errcode='23514', message='BOOKING_GLOBAL_LIMIT: The platform daily booking limit has been reached.';
    end if;
  end if;

  v_limit := coalesce(v_area_control.daily_limit, v_area.daily_booking_limit);
  if v_limit <= 0 then
    raise exception using errcode='23514', message='BOOKING_AREA_LIMIT_ZERO: The booking limit for this area is zero.';
  end if;
  select count(*) into v_count from public.bookings
    where service_area_id=new.service_area_id and requested_date=new.requested_date and booking_status <> 'cancelled';
  if v_count >= v_limit then
    raise exception using errcode='23514', message='BOOKING_AREA_LIMIT: The area daily booking limit has been reached.';
  end if;

  if v_service_control.daily_limit is not null then
    select count(*) into v_count from public.bookings
      where service_area_id=new.service_area_id and service_category_id=new.service_category_id
        and requested_date=new.requested_date and booking_status <> 'cancelled';
    if v_count >= v_service_control.daily_limit then
      raise exception using errcode='23514', message='BOOKING_SERVICE_LIMIT: The service daily booking limit has been reached in this area.';
    end if;
  end if;

  return new;
end;
$function$;

comment on function private.taskbuddy_snapshot_service_workflow() is
  'Snapshots only an active, non-empty approved service workflow; empty configuration fails closed.';
comment on function private.enforce_taskbuddy_booking_controls() is
  'Enforces booking switches, area/service limits, non-empty workflow configuration and at least one verified available eligible Partner.';
