-- Customer Wallet can pay all or part of the approved remaining booking balance.
create or replace function public.taskbuddy_customer_pay_booking_from_wallet(
  p_booking_id uuid,p_amount_paise bigint,p_idempotency_key text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user uuid:=auth.uid();
  v_booking public.bookings%rowtype;
  v_account public.taskbuddy_customer_wallet_accounts%rowtype;
  v_total_paise bigint;
  v_gateway_paid bigint;
  v_wallet_paid bigint;
  v_due bigint;
  v_advance_due bigint;
  v_new_paid bigint;
  v_fee bigint;
  v_tax bigint;
  v_partner_payable bigint;
  v_ledger_id uuid;
  v_existing public.taskbuddy_customer_wallet_ledger%rowtype;
  v_claims jsonb;
begin
  if v_user is null or public.taskbuddy_app_role()<>'customer' then raise exception 'Sign in with your TaskBuddy Customer account'; end if;
  if p_amount_paise<=0 or length(btrim(coalesce(p_idempotency_key,'')))<12 or length(p_idempotency_key)>120 then raise exception 'Valid Wallet payment amount and idempotency key are required'; end if;
  select * into v_booking from public.bookings where id=p_booking_id and customer_user_id=v_user for update;
  if not found then raise exception 'Customer booking not found'; end if;
  if v_booking.booking_status='cancelled' then raise exception 'Cancelled bookings cannot be paid'; end if;
  if v_booking.quote_approved_at is null then raise exception 'Approve the final TaskBuddy quote before payment'; end if;
  v_total_paise:=round(coalesce(v_booking.estimated_total,0)*100)::bigint;
  if v_total_paise<=0 then raise exception 'Booking total is not valid'; end if;

  select * into v_account from public.taskbuddy_customer_wallet_accounts where customer_user_id=v_user for update;
  if not found or v_account.wallet_status<>'active' then raise exception 'TaskBuddy Wallet is unavailable or restricted'; end if;
  select * into v_existing from public.taskbuddy_customer_wallet_ledger where idempotency_key='wallet-booking:'||p_idempotency_key;
  if found then return jsonb_build_object('success',true,'duplicate',true,'ledger_id',v_existing.id,'amount_paise',v_existing.amount_paise,'balance_after_paise',v_existing.balance_after_paise); end if;

  select coalesce(sum(round(amount*100)::bigint),0) into v_gateway_paid
  from public.taskbuddy_payment_orders where booking_id=p_booking_id and status='paid' and purpose<>'wallet_topup';
  select coalesce(sum(amount_paise),0) into v_wallet_paid
  from public.taskbuddy_customer_wallet_ledger
  where booking_id=p_booking_id and customer_user_id=v_user
    and entry_type='booking_debit' and direction='debit' and status='posted';
  v_due:=greatest(0,v_total_paise-v_gateway_paid-v_wallet_paid);
  if v_due<=0 then raise exception 'This booking has no remaining payment due'; end if;
  if p_amount_paise>v_due then raise exception 'Wallet payment exceeds the remaining booking balance'; end if;
  if v_account.balance_paise<p_amount_paise then raise exception 'Insufficient TaskBuddy Wallet balance'; end if;

  insert into public.taskbuddy_customer_wallet_ledger(
    customer_user_id,entry_type,direction,amount_paise,balance_after_paise,
    status,booking_id,idempotency_key,description,metadata
  ) values (
    v_user,'booking_debit','debit',p_amount_paise,
    v_account.balance_paise-p_amount_paise,'posted',p_booking_id,
    'wallet-booking:'||p_idempotency_key,'Customer paid TaskBuddy booking using Wallet',
    jsonb_build_object('booking_number',v_booking.booking_number,'payment_source','customer_wallet')
  ) returning id into v_ledger_id;

  update public.taskbuddy_customer_wallet_accounts
  set balance_paise=balance_paise-p_amount_paise,updated_at=now()
  where customer_user_id=v_user;

  v_fee:=round(p_amount_paise*greatest(0,v_booking.platform_fee)/v_booking.estimated_total)::bigint;
  v_tax:=round(p_amount_paise*greatest(0,v_booking.gst_amount)/v_booking.estimated_total)::bigint;
  v_partner_payable:=greatest(0,p_amount_paise-v_fee-v_tax);
  insert into public.taskbuddy_finance_transactions(
    transaction_type,status,direction,booking_id,customer_user_id,partner_user_id,
    gateway,gateway_transaction_id,idempotency_key,gross_paise,platform_fee_paise,
    tax_paise,gateway_fee_paise,gateway_fee_tax_paise,partner_payable_paise,
    net_platform_amount_paise,currency,payment_method,description,occurred_at,settled_at,metadata
  ) values (
    'customer_payment','succeeded','inflow',p_booking_id,v_user,v_booking.partner_user_id,
    'wallet','wallet-ledger:'||v_ledger_id,'wallet-booking-tx:'||p_idempotency_key,
    p_amount_paise,v_fee,v_tax,0,0,v_partner_payable,v_fee,'INR','wallet_balance',
    'Customer booking payment using TaskBuddy Wallet',now(),now(),
    jsonb_build_object('wallet_ledger_id',v_ledger_id,'booking_number',v_booking.booking_number)
  ) on conflict(idempotency_key) do nothing;

  v_new_paid:=v_gateway_paid+v_wallet_paid+p_amount_paise;
  v_advance_due:=round(v_total_paise*coalesce(v_booking.advance_percent,50)/100)::bigint;
  v_claims:=auth.jwt();
  perform set_config('request.jwt.claims',jsonb_set(v_claims,'{role}','"service_role"'::jsonb)::text,true);
  update public.bookings
  set payment_status=case when v_new_paid>=v_total_paise then 'paid'
    when v_new_paid>=v_advance_due then 'advance_paid' else 'partially_paid' end,
    updated_at=now()
  where id=p_booking_id;
  perform set_config('request.jwt.claims',v_claims::text,true);

  return jsonb_build_object('success',true,'ledger_id',v_ledger_id,
    'amount_paise',p_amount_paise,'balance_after_paise',v_account.balance_paise-p_amount_paise,
    'remaining_due_paise',greatest(0,v_total_paise-v_new_paid));
end;
$function$;

revoke all on function public.taskbuddy_customer_pay_booking_from_wallet(uuid,bigint,text) from public,anon;
grant execute on function public.taskbuddy_customer_pay_booking_from_wallet(uuid,bigint,text) to authenticated;
