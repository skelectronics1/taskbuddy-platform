-- Fix Partner acceptance: only an active offer acceptance may assign an unassigned booking.
create or replace function private.guard_booking_participant_updates()
returns trigger language plpgsql security definer set search_path=''
as $$
declare v_role text;
begin
 if coalesce(auth.jwt()->>'role','')='service_role' then return new; end if;
 v_role=(select public.taskbuddy_app_role());
 if v_role='admin' then return new; end if;
 if v_role='partner' and old.partner_user_id is null and new.partner_user_id=(select auth.uid())
  and old.booking_status in ('requested','matching') and new.booking_status='assigned'
  and exists(select 1 from public.booking_partner_offers o where o.booking_id=old.id and o.partner_user_id=(select auth.uid()) and o.offer_status='pending' and o.expires_at>now())
  and (to_jsonb(new)-'partner_user_id'-'booking_status'-'updated_at') is not distinct from (to_jsonb(old)-'partner_user_id'-'booking_status'-'updated_at') then
  if not exists(select 1 from public.taskbuddy_feature_controls where feature_key='partner_app' and enabled)
   or not exists(select 1 from public.taskbuddy_feature_controls where feature_key='partner_job_acceptance' and enabled)
   or not exists(select 1 from public.taskbuddy_feature_controls where feature_key='partner_matching' and enabled) then raise exception 'PARTNER_ACCEPTANCE_DISABLED'; end if;
  return new;
 end if;
 if v_role='partner' and old.partner_user_id=(select auth.uid()) then
  if not exists(select 1 from public.taskbuddy_feature_controls where feature_key='partner_app' and enabled) then raise exception 'PARTNER_APP_DISABLED'; end if;
  if new.customer_user_id is distinct from old.customer_user_id or new.partner_user_id is distinct from old.partner_user_id
   or new.service_category_id is distinct from old.service_category_id or new.service_area_id is distinct from old.service_area_id
   or new.customer_address_id is distinct from old.customer_address_id or new.task_description is distinct from old.task_description
   or new.requested_date is distinct from old.requested_date or new.requested_time is distinct from old.requested_time
   or new.address_snapshot is distinct from old.address_snapshot or new.scope_snapshot is distinct from old.scope_snapshot
   or new.estimated_subtotal is distinct from old.estimated_subtotal or new.platform_fee is distinct from old.platform_fee
   or new.gst_amount is distinct from old.gst_amount or new.estimated_total is distinct from old.estimated_total
   or new.payment_status is distinct from old.payment_status or new.advance_percent is distinct from old.advance_percent
   or new.quote_approved_at is distinct from old.quote_approved_at or new.cancellation_reason is distinct from old.cancellation_reason then
    raise exception 'Partner may only update the assigned booking workflow status';
  end if;
  if not exists(select 1 from public.taskbuddy_feature_controls where feature_key='booking_status_updates' and enabled)
   or not exists(select 1 from public.taskbuddy_feature_controls where feature_key='partner_booking_status_updates' and enabled) then raise exception 'BOOKING_STATUS_UPDATES_DISABLED'; end if;
  if not ((old.booking_status='assigned' and new.booking_status='partner_en_route') or (old.booking_status='partner_en_route' and new.booking_status='in_progress') or (old.booking_status='in_progress' and new.booking_status='awaiting_customer_approval')) then raise exception 'Invalid Partner booking status transition'; end if;
  return new;
 end if;
 if v_role='customer' and old.customer_user_id=(select auth.uid()) then
  if not exists(select 1 from public.taskbuddy_feature_controls where feature_key='customer_app' and enabled) then raise exception 'CUSTOMER_APP_DISABLED'; end if;
  if new.quote_approved_at is distinct from old.quote_approved_at then
   if old.quote_approved_at is not null or new.quote_approved_at is null or old.estimated_total<=0 or old.booking_status in ('cancelled','completed')
    or (to_jsonb(new)-'quote_approved_at'-'updated_at') is distinct from (to_jsonb(old)-'quote_approved_at'-'updated_at') then raise exception 'Customer quote approval is not valid for this booking.'; end if;
   insert into public.booking_events(booking_id,actor_user_id,actor_role,event_type,details)
   values(old.id,(select auth.uid()),'customer','quote_approved',jsonb_build_object('approved_total',old.estimated_total,'approved_at',new.quote_approved_at));
   return new;
  end if;
  if new.customer_user_id is distinct from old.customer_user_id or new.partner_user_id is distinct from old.partner_user_id
   or new.service_category_id is distinct from old.service_category_id or new.service_area_id is distinct from old.service_area_id
   or new.customer_address_id is distinct from old.customer_address_id or new.task_description is distinct from old.task_description
   or new.requested_date is distinct from old.requested_date or new.requested_time is distinct from old.requested_time
   or new.address_snapshot is distinct from old.address_snapshot or new.scope_snapshot is distinct from old.scope_snapshot
   or new.estimated_subtotal is distinct from old.estimated_subtotal or new.platform_fee is distinct from old.platform_fee
   or new.gst_amount is distinct from old.gst_amount or new.estimated_total is distinct from old.estimated_total
   or new.payment_status is distinct from old.payment_status or new.advance_percent is distinct from old.advance_percent
   or new.quote_approved_at is distinct from old.quote_approved_at then raise exception 'Customer may only approve a quote or cancel a booking'; end if;
  if old.booking_status not in ('requested','matching','assigned') or new.booking_status<>'cancelled' or length(btrim(coalesce(new.cancellation_reason,'')))<3 then raise exception 'Customer cancellation is not available at this booking stage or reason is missing'; end if;
  if not exists(select 1 from public.taskbuddy_feature_controls where feature_key='customer_cancellation' and enabled) then raise exception 'CUSTOMER_CANCELLATION_DISABLED'; end if;
  return new;
 end if;
 raise exception 'Booking update is not permitted for this account';
end; $$;

create or replace function private.apply_partner_offer_response()
returns trigger language plpgsql security definer set search_path=''
as $$
declare v_booking record;
begin
 if new.offer_status is distinct from old.offer_status and new.offer_status='accepted' then
  if auth.uid() is distinct from new.partner_user_id and (select public.taskbuddy_app_role())<>'admin' then raise exception 'OFFER_FORBIDDEN'; end if;
  if not exists(select 1 from public.taskbuddy_feature_controls where feature_key='partner_app' and enabled)
   or not exists(select 1 from public.taskbuddy_feature_controls where feature_key='partner_job_acceptance' and enabled)
   or not exists(select 1 from public.taskbuddy_feature_controls where feature_key='partner_matching' and enabled) then raise exception 'PARTNER_ACCEPTANCE_DISABLED'; end if;
  select id,partner_user_id,booking_status into v_booking from public.bookings where id=new.booking_id for update;
  if not found or v_booking.partner_user_id is not null or v_booking.booking_status not in ('requested','matching') then raise exception 'BOOKING_ALREADY_ASSIGNED'; end if;
  update public.bookings set partner_user_id=new.partner_user_id,booking_status='assigned',updated_at=now() where id=new.booking_id and partner_user_id is null;
  if not found then raise exception 'BOOKING_ALREADY_ASSIGNED'; end if;
  new.responded_at=now();
  update public.booking_partner_offers set offer_status='withdrawn',responded_at=now() where booking_id=new.booking_id and id<>new.id and offer_status='pending';
  insert into public.booking_events(booking_id,actor_user_id,actor_role,event_type,details) values(new.booking_id,new.partner_user_id,'partner','partner_accepted',jsonb_build_object('offer_id',new.id));
 elsif new.offer_status is distinct from old.offer_status then new.responded_at=now();
 end if;
 return new;
end; $$;

-- Allow the nested acceptance trigger to withdraw competing offers after assignment.
create or replace function private.guard_booking_partner_offer_mutation()
returns trigger language plpgsql security definer set search_path=''
as $$
begin
 if tg_op='UPDATE' then
  if new.booking_id is distinct from old.booking_id or new.partner_user_id is distinct from old.partner_user_id
   or new.offered_at is distinct from old.offered_at or new.expires_at is distinct from old.expires_at then
   raise exception 'Offer identity and expiry are immutable.';
  end if;
  if (select public.taskbuddy_app_role())='partner' then
   if new.offer_status='withdrawn' and pg_trigger_depth()>1 and exists(
    select 1 from public.bookings b where b.id=new.booking_id and b.partner_user_id=(select auth.uid()) and b.booking_status='assigned'
   ) then return new; end if;
   if old.partner_user_id is distinct from (select auth.uid()) then raise exception 'OFFER_FORBIDDEN'; end if;
   if old.offer_status<>'pending' or old.expires_at<=now() or new.offer_status not in ('accepted','rejected') then
    raise exception 'Only an active pending offer can be accepted or rejected.';
   end if;
  end if;
 end if;
 return new;
end; $$;
