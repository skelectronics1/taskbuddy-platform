-- Re-check Partner eligibility at the final acceptance boundary.
-- Dispatch filtering is not sufficient because Partner selections/documents can change
-- after an offer is issued. Preserve the existing row-lock and assignment semantics.

create or replace function private.apply_partner_offer_response()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_booking record;
  v_partner record;
  v_role text;
  v_required_skill text;
begin
  if new.offer_status is distinct from old.offer_status and new.offer_status = 'accepted' then
    v_role := (select public.taskbuddy_app_role());
    if auth.uid() is distinct from new.partner_user_id and v_role <> 'admin' then
      raise exception 'OFFER_FORBIDDEN';
    end if;

    if not exists(select 1 from public.taskbuddy_feature_controls where feature_key='partner_app' and enabled)
      or not exists(select 1 from public.taskbuddy_feature_controls where feature_key='partner_live_offers' and enabled)
      or not exists(select 1 from public.taskbuddy_feature_controls where feature_key='partner_job_acceptance' and enabled)
      or not exists(select 1 from public.taskbuddy_feature_controls where feature_key='partner_matching' and enabled)
      or not exists(select 1 from public.taskbuddy_feature_controls where feature_key='partner_availability' and enabled) then
      raise exception 'PARTNER_ACCEPTANCE_DISABLED';
    end if;

    select b.id, b.partner_user_id, b.booking_status, b.required_skill_name,
           b.service_category_id, b.service_area_id, sc.slug as service_slug,
           sc.activation_status as service_activation_status
      into v_booking
    from public.bookings b
    join public.service_categories sc on sc.id = b.service_category_id
    where b.id = new.booking_id
    for update of b;

    if not found then raise exception 'BOOKING_NOT_FOUND'; end if;
    if v_booking.partner_user_id is not null or v_booking.booking_status not in ('requested','matching') then
      raise exception 'BOOKING_ALREADY_ASSIGNED';
    end if;
    if v_booking.service_activation_status <> 'active' then
      raise exception 'SERVICE_NOT_ACTIVE';
    end if;

    select onboarding_status, availability_status, vehicle_type, pet_care_opt_in
      into v_partner
    from public.partner_profiles
    where user_id = new.partner_user_id
    for update;

    if not found or v_partner.onboarding_status <> 'verified' or v_partner.availability_status <> 'available' then
      raise exception 'PARTNER_NOT_AVAILABLE';
    end if;

    -- Final acceptance must match the Partner's current service and area selections.
    if not exists (
      select 1 from public.partner_service_categories psc
      where psc.partner_user_id = new.partner_user_id
        and psc.service_category_id = v_booking.service_category_id
    ) then
      raise exception 'PARTNER_SERVICE_NOT_SELECTED';
    end if;

    if not exists (
      select 1 from public.partner_service_areas psa
      where psa.partner_user_id = new.partner_user_id
        and psa.service_area_id = v_booking.service_area_id
    ) then
      raise exception 'PARTNER_AREA_NOT_SELECTED';
    end if;

    -- Pickup & Drop requires a cycle or two-wheeler. Home Shifting is deliberately
    -- not subject to this service-specific vehicle restriction.
    if v_booking.service_slug = 'pickup-drop' then
      if v_partner.vehicle_type not in ('cycle','two_wheeler') then
        raise exception 'PICKUP_DROP_VEHICLE_REQUIRED';
      end if;

      if v_partner.vehicle_type = 'two_wheeler' and not exists (
        select 1 from public.partner_identity_verifications piv
        where piv.partner_user_id = new.partner_user_id
          and piv.identity_type = 'vehicle_rc'
          and piv.status = 'verified'
      ) then
        raise exception 'PICKUP_DROP_RC_NOT_VERIFIED';
      end if;
    end if;

    if v_booking.service_slug = 'pet-care' and coalesce(v_partner.pet_care_opt_in,false) is not true then
      raise exception 'PET_CARE_OPT_IN_REQUIRED';
    end if;

    if v_booking.service_slug = 'driving' and not exists (
      select 1 from public.partner_identity_verifications piv
      where piv.partner_user_id = new.partner_user_id
        and piv.identity_type = 'driving_license'
        and piv.status = 'verified'
        and (piv.expires_at is null or piv.expires_at > now())
    ) then
      raise exception 'DRIVING_LICENSE_NOT_VERIFIED';
    end if;

    v_required_skill := lower(regexp_replace(btrim(coalesce(v_booking.required_skill_name,'')), '[[:space:]]+', ' ', 'g'));
    if v_required_skill <> '' then
      if not exists(select 1 from public.taskbuddy_feature_controls where feature_key='partner_skills' and enabled)
        or not exists(select 1 from public.taskbuddy_feature_controls where feature_key='partner_skill_documents' and enabled) then
        raise exception 'PARTNER_SKILL_MATCHING_DISABLED';
      end if;
      if not exists (
        select 1 from public.partner_skill_documents d
        where d.partner_user_id = new.partner_user_id and d.status = 'approved'
          and lower(regexp_replace(btrim(d.skill_name), '[[:space:]]+', ' ', 'g')) = v_required_skill
      ) then
        raise exception 'PARTNER_SPECIALIST_SKILL_NOT_VERIFIED';
      end if;
    end if;

    update public.bookings
      set partner_user_id = new.partner_user_id, booking_status = 'assigned', updated_at = now()
    where id = new.booking_id and partner_user_id is null;
    if not found then raise exception 'BOOKING_ALREADY_ASSIGNED'; end if;

    new.responded_at = now();

    update public.booking_partner_offers
      set offer_status = 'withdrawn', responded_at = now()
    where booking_id = new.booking_id and id <> new.id and offer_status = 'pending';

    insert into public.booking_events(booking_id,actor_user_id,actor_role,event_type,details)
      values(new.booking_id,new.partner_user_id,'partner','partner_accepted',jsonb_build_object('offer_id',new.id));
  elsif new.offer_status is distinct from old.offer_status then
    new.responded_at = now();
  end if;

  return new;
end;
$function$;
