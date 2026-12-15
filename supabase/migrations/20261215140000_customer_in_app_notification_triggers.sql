-- Real in-app notifications for Customer booking, payment and support events.
begin;

create or replace function public.taskbuddy_notify_customer_booking_event()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_enabled boolean;
  v_title text;
  v_body text;
  v_key text;
begin
  if tg_op='INSERT' then
    v_title := 'Booking request received';
    v_body := 'Your service request has been submitted and is awaiting Partner matching.';
    v_key := 'booking:'||new.id::text||':created';
  elsif old.booking_status is distinct from new.booking_status then
    v_title := case new.booking_status
      when 'assigned' then 'Partner assigned'
      when 'partner_en_route' then 'Partner is on the way'
      when 'in_progress' then 'Service in progress'
      when 'awaiting_customer_approval' then 'Your confirmation is needed'
      when 'completed' then 'Booking completed'
      when 'cancelled' then 'Booking cancelled'
      when 'disputed' then 'Booking needs review'
      else 'Booking status updated'
    end;
    v_body := 'Your booking status is now: '||replace(new.booking_status,'_',' ')||'.';
    v_key := 'booking:'||new.id::text||':status:'||new.booking_status||':'||coalesce(new.updated_at::text,clock_timestamp()::text);
  else
    return new;
  end if;

  select in_app_enabled into v_enabled
  from public.taskbuddy_notification_preferences
  where user_id=new.customer_user_id;

  if coalesce(v_enabled,true) then
    insert into public.taskbuddy_notifications(
      recipient_user_id,recipient_role,category,priority,title,body,
      booking_id,entity_type,entity_id,dedupe_key,metadata
    ) values (
      new.customer_user_id,'customer','booking',
      case when new.booking_status='disputed' then 'high' else 'normal' end,
      v_title,v_body,new.id,'booking',new.id::text,v_key,
      jsonb_build_object('booking_status',new.booking_status)
    ) on conflict(dedupe_key) do nothing;
  end if;
  return new;
end;
$$;

drop trigger if exists taskbuddy_customer_booking_notifications on public.bookings;
create trigger taskbuddy_customer_booking_notifications
after insert or update of booking_status on public.bookings
for each row execute function public.taskbuddy_notify_customer_booking_event();

create or replace function public.taskbuddy_notify_customer_payment_event()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_enabled boolean;
begin
  if tg_op='UPDATE' and old.status is not distinct from new.status then return new; end if;
  if new.booking_id is null or new.status not in ('paid','failed','refunded','refund_pending') then return new; end if;

  select in_app_enabled into v_enabled
  from public.taskbuddy_notification_preferences
  where user_id=new.customer_user_id;

  if coalesce(v_enabled,true) then
    insert into public.taskbuddy_notifications(
      recipient_user_id,recipient_role,category,priority,title,body,
      booking_id,entity_type,entity_id,dedupe_key,metadata
    ) values (
      new.customer_user_id,'customer','payment',
      case when new.status in ('failed','refund_pending') then 'high' else 'normal' end,
      case new.status when 'paid' then 'Payment received' when 'failed' then 'Payment failed' when 'refunded' then 'Refund processed' else 'Refund update' end,
      'Your booking payment status is: '||replace(new.status,'_',' ')||'.',
      new.booking_id,'payment_order',new.id::text,
      'payment:'||new.id::text||':status:'||new.status||':'||coalesce(new.updated_at::text,clock_timestamp()::text),
      jsonb_build_object('payment_status',new.status,'amount',new.amount,'currency',new.currency)
    ) on conflict(dedupe_key) do nothing;
  end if;
  return new;
end;
$$;

drop trigger if exists taskbuddy_customer_payment_notifications on public.taskbuddy_payment_orders;
create trigger taskbuddy_customer_payment_notifications
after insert or update of status on public.taskbuddy_payment_orders
for each row execute function public.taskbuddy_notify_customer_payment_event();

create or replace function public.taskbuddy_notify_customer_support_reply()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user uuid;
  v_role text;
  v_subject text;
  v_booking uuid;
  v_enabled boolean;
begin
  if new.sender_role<>'admin' then return new; end if;
  select requester_user_id,requester_role,subject,booking_id
    into v_user,v_role,v_subject,v_booking
  from public.support_tickets where id=new.ticket_id;
  if v_user is null or v_role<>'customer' then return new; end if;

  select in_app_enabled into v_enabled
  from public.taskbuddy_notification_preferences where user_id=v_user;

  if coalesce(v_enabled,true) then
    insert into public.taskbuddy_notifications(
      recipient_user_id,recipient_role,category,priority,title,body,
      booking_id,entity_type,entity_id,dedupe_key,metadata
    ) values (
      v_user,'customer','support','normal','TaskBuddy Support replied',
      'A reply was added to your support request: '||left(v_subject,120)||'.',
      v_booking,'support_ticket',new.ticket_id::text,
      'support-message:'||new.id::text,
      jsonb_build_object('ticket_id',new.ticket_id)
    ) on conflict(dedupe_key) do nothing;
  end if;
  return new;
end;
$$;

drop trigger if exists taskbuddy_customer_support_reply_notifications on public.support_ticket_messages;
create trigger taskbuddy_customer_support_reply_notifications
after insert on public.support_ticket_messages
for each row execute function public.taskbuddy_notify_customer_support_reply();

commit;
