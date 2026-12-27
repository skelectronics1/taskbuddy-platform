alter table public.bookings add column if not exists quote_approved_at timestamptz null;
create or replace function private.guard_booking_participant_updates()
returns trigger language plpgsql security definer set search_path=''
as $$
declare v_role text;
begin
 if coalesce(auth.jwt()->>'role','')='service_role' then return new; end if;
 v_role=(select public.taskbuddy_app_role());
 if v_role='admin' then return new; end if;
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
   or new.quote_approved_at is distinct from old.quote_approved_at or new.cancellation_reason is distinct from old.cancellation_reason then raise exception 'Partner may only update the assigned booking workflow status'; end if;
  if not exists(select 1 from public.taskbuddy_feature_controls where feature_key='booking_status_updates' and enabled)
   or not exists(select 1 from public.taskbuddy_feature_controls where feature_key='partner_booking_status_updates' and enabled) then raise exception 'BOOKING_STATUS_UPDATES_DISABLED'; end if;
  if not ((old.booking_status='assigned' and new.booking_status='partner_en_route') or (old.booking_status='partner_en_route' and new.booking_status='in_progress') or (old.booking_status='in_progress' and new.booking_status='awaiting_customer_approval')) then raise exception 'Invalid Partner booking status transition'; end if;
  return new;
 end if;
 if v_role='customer' and old.customer_user_id=(select auth.uid()) then
  if not exists(select 1 from public.taskbuddy_feature_controls where feature_key='customer_app' and enabled) then raise exception 'CUSTOMER_APP_DISABLED'; end if;
  if new.quote_approved_at is distinct from old.quote_approved_at then
   if old.quote_approved_at is not null or new.quote_approved_at is null or old.estimated_total<=0 or old.booking_status not in ('requested','matching','assigned')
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