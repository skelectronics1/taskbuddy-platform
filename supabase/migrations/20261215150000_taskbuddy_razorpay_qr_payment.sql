-- Razorpay QR settlement is recorded atomically with the canonical payment order.
insert into public.taskbuddy_feature_controls(feature_key,display_name,description,enabled,category,is_locked)
values('razorpay_qr_payments','Razorpay One-time Booking QR','Allow one-time fixed-amount booking QR payments with a five-minute expiry. Disabled until Razorpay QR API access and end-to-end test validation are confirmed.',false,'finance',false)
on conflict(feature_key) do nothing;

create or replace function public.taskbuddy_apply_razorpay_qr_payment(
  p_session_id uuid,p_gateway_payment_id text,p_payment_method text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_session public.taskbuddy_payment_qr_sessions%rowtype;
  v_booking public.bookings%rowtype;
  v_order_id text;
  v_gateway_paid bigint;
  v_wallet_paid bigint;
  v_total bigint;
  v_new_paid bigint;
  v_advance_due bigint;
  v_overpayment boolean:=false;
begin
  if coalesce(auth.jwt()->>'role','')<>'service_role' then raise exception 'Service role required'; end if;
  select * into v_session from public.taskbuddy_payment_qr_sessions where id=p_session_id for update;
  if not found then raise exception 'TaskBuddy QR session not found'; end if;
  if v_session.status='paid' and v_session.gateway_payment_id=p_gateway_payment_id then
    return jsonb_build_object('success',true,'duplicate',true,'session_id',v_session.id);
  end if;
  if v_session.status<>'active' or v_session.gateway<>'razorpay' then raise exception 'QR session is not active'; end if;
  if v_session.expires_at<=now() then
    update public.taskbuddy_payment_qr_sessions set status='expired' where id=v_session.id;
    raise exception 'QR session has expired';
  end if;
  select * into v_booking from public.bookings where id=v_session.booking_id for update;
  if not found or v_booking.customer_user_id<>v_session.customer_user_id or v_booking.partner_user_id is distinct from v_session.partner_user_id then
    raise exception 'QR session booking ownership mismatch';
  end if;
  v_total:=round(coalesce(v_booking.estimated_total,0)*100)::bigint;
  select coalesce(sum(round(amount*100)::bigint),0) into v_gateway_paid
  from public.taskbuddy_payment_orders where booking_id=v_booking.id and status='paid' and purpose<>'wallet_topup';
  select coalesce(sum(amount_paise),0) into v_wallet_paid
  from public.taskbuddy_customer_wallet_ledger where booking_id=v_booking.id
    and direction='debit' and entry_type='booking_debit' and status='posted';
  v_new_paid:=v_gateway_paid+v_wallet_paid+v_session.amount_paise;
  v_overpayment:=v_new_paid>v_total;
  v_order_id:='qr_'||replace(gen_random_uuid()::text,'-','');
  insert into public.taskbuddy_payment_orders(
    order_id,booking_id,customer_user_id,amount,currency,purpose,status,
    gateway,gateway_order_id,gateway_payment_id,gateway_payment_method,
    payment_status_detail,metadata,created_at,updated_at,paid_at
  ) values (
    v_order_id,v_booking.id,v_booking.customer_user_id,v_session.amount_paise/100.0,
    'INR','booking_balance','paid','razorpay',v_session.gateway_qr_code_id,
    p_gateway_payment_id,coalesce(p_payment_method,'upi'),
    case when v_overpayment then 'QR payment received after booking balance changed; Admin review required' else 'Razorpay QR payment captured' end,
    jsonb_build_object('qr_session_id',v_session.id,'qr_code_id',v_session.gateway_qr_code_id,'overpayment_review',v_overpayment),
    now(),now(),now()
  );
  update public.taskbuddy_payment_qr_sessions
  set status='paid',gateway_payment_id=p_gateway_payment_id,paid_at=now(),
      metadata=metadata||jsonb_build_object('payment_order_id',v_order_id,'overpayment_review',v_overpayment)
  where id=v_session.id;
  if not v_overpayment then
    v_new_paid:=v_gateway_paid+v_wallet_paid+v_session.amount_paise;
    v_advance_due:=round(v_total*coalesce(v_booking.advance_percent,50)/100)::bigint;
    update public.bookings set payment_status=case when v_new_paid>=v_total then 'paid'
      when v_new_paid>=v_advance_due then 'advance_paid' else 'partially_paid' end,updated_at=now()
    where id=v_booking.id;
  else
    insert into public.taskbuddy_finance_alerts(alert_type,severity,status,transaction_id,booking_id,customer_user_id,title,message,dedupe_key,metadata)
    select 'qr_overpayment_review','warning','open',ft.id,v_booking.id,v_booking.customer_user_id,
      'QR payment needs review','A QR payment was received after the booking balance changed; verify and resolve the excess amount.',
      'qr_overpayment:'||v_order_id,jsonb_build_object('qr_session_id',v_session.id,'payment_order_id',v_order_id,'amount_paise',v_session.amount_paise)
    from public.taskbuddy_finance_transactions ft where ft.idempotency_key='payment:razorpay:'||v_order_id
    on conflict(dedupe_key) do nothing;
  end if;
  return jsonb_build_object('success',true,'session_id',v_session.id,'payment_order_id',v_order_id,'overpayment_review',v_overpayment);
end;
$function$;

revoke all on function public.taskbuddy_apply_razorpay_qr_payment(uuid,text,text) from public,anon,authenticated;
grant execute on function public.taskbuddy_apply_razorpay_qr_payment(uuid,text,text) to service_role;
