-- Verified Razorpay Partner Cash refills settle TaskBuddy receivables FIFO.
alter table public.taskbuddy_partner_cash_refills
  add column if not exists gateway text,
  add column if not exists gateway_order_id text,
  add column if not exists gateway_payment_id text,
  add column if not exists gateway_payment_method text;

alter table public.taskbuddy_partner_cash_refills
  drop constraint if exists taskbuddy_partner_cash_refills_refill_method_check;
alter table public.taskbuddy_partner_cash_refills
  add constraint taskbuddy_partner_cash_refills_refill_method_check
  check (refill_method in ('bank_transfer','cash_deposit','upi_transfer','admin_verified_adjustment','razorpay'));

create unique index if not exists taskbuddy_partner_cash_refills_gateway_order_unique
  on public.taskbuddy_partner_cash_refills(gateway,gateway_order_id)
  where gateway_order_id is not null;
create unique index if not exists taskbuddy_partner_cash_refills_gateway_payment_unique
  on public.taskbuddy_partner_cash_refills(gateway,gateway_payment_id)
  where gateway_payment_id is not null;

alter table public.taskbuddy_finance_transactions
  drop constraint if exists taskbuddy_finance_transactions_transaction_type_check;
alter table public.taskbuddy_finance_transactions
  add constraint taskbuddy_finance_transactions_transaction_type_check
  check (transaction_type in ('customer_payment','cash_collection','partner_cash_refill','refund','partner_payout','gateway_fee','gateway_settlement','platform_fee','tax','expense','adjustment','chargeback','reversal'));

alter table public.taskbuddy_finance_transactions
  drop constraint if exists taskbuddy_finance_transactions_gateway_check;
alter table public.taskbuddy_finance_transactions
  add constraint taskbuddy_finance_transactions_gateway_check
  check (gateway is null or gateway = any (array['razorpay','cashfree','cash','manual','wallet']));

alter table public.taskbuddy_partner_cash_settlements
  drop constraint if exists taskbuddy_partner_cash_settlements_settlement_method_check;
alter table public.taskbuddy_partner_cash_settlements
  add constraint taskbuddy_partner_cash_settlements_settlement_method_check
  check (settlement_method in ('payout_deduction','partner_bank_transfer','cash_deposit','admin_adjustment','razorpay_refill'));

create or replace function private.apply_verified_partner_cash_refill()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_limit public.taskbuddy_partner_cash_limits%rowtype;
  v_obligation public.taskbuddy_partner_cash_obligations%rowtype;
  v_remaining bigint;
  v_apply bigint;
begin
  if new.status<>'verified' or (tg_op='UPDATE' and old.status='verified') then return new; end if;
  if new.refill_method<>'razorpay' or new.gateway<>'razorpay'
     or new.gateway_order_id is null or new.gateway_payment_id is null then
    raise exception 'Razorpay refill must have verified gateway references';
  end if;
  select * into v_limit from public.taskbuddy_partner_cash_limits
  where partner_user_id=new.partner_user_id for update;
  if not found or v_limit.collected_cash_outstanding_paise<=0 then
    raise exception 'No outstanding TaskBuddy cash obligation exists for this Partner';
  end if;
  if new.amount_paise>v_limit.collected_cash_outstanding_paise then
    raise exception 'Cash refill cannot exceed the outstanding TaskBuddy cash obligation';
  end if;

  v_remaining:=new.amount_paise;
  for v_obligation in
    select * from public.taskbuddy_partner_cash_obligations
    where partner_user_id=new.partner_user_id and outstanding_paise>0
      and status in ('open','partially_settled')
    order by created_at,id for update
  loop
    exit when v_remaining<=0;
    v_apply:=least(v_remaining,v_obligation.outstanding_paise);
    insert into public.taskbuddy_partner_cash_settlements(
      partner_user_id,payout_id,obligation_id,amount_paise,settlement_method,
      status,approved_by,approved_at,settled_at,idempotency_key,metadata
    ) values (
      new.partner_user_id,null,v_obligation.id,v_apply,'razorpay_refill',
      'settled',null,null,now(),'razorpay-refill:'||new.id||':'||v_obligation.id,
      jsonb_build_object('refill_id',new.id,'gateway_payment_id',new.gateway_payment_id)
    ) on conflict(idempotency_key) do nothing;
    update public.taskbuddy_partner_cash_obligations
    set outstanding_paise=outstanding_paise-v_apply,
        status=case when outstanding_paise-v_apply=0 then 'settled' else 'partially_settled' end,
        updated_at=now()
    where id=v_obligation.id;
    v_remaining:=v_remaining-v_apply;
  end loop;
  if v_remaining<>0 then raise exception 'Cash refill could not be allocated completely to open obligations'; end if;

  update public.taskbuddy_partner_cash_limits
  set collected_cash_outstanding_paise=collected_cash_outstanding_paise-new.amount_paise,
      last_refilled_at=now(),
      limit_status=case
        when cash_limit_paise<=0 then 'not_configured'
        when collected_cash_outstanding_paise-new.amount_paise>=cash_limit_paise then 'limit_reached'
        else 'active' end,
      block_reason=case
        when cash_limit_paise<=0 then 'Cash limit not configured. Contact TaskBuddy Admin.'
        when collected_cash_outstanding_paise-new.amount_paise>=cash_limit_paise then 'Cash limit fully used. Refill pending Admin verification.'
        else null end,
      updated_at=now()
  where partner_user_id=new.partner_user_id;

  insert into public.taskbuddy_finance_transactions(
    transaction_type,status,direction,partner_user_id,gateway,gateway_order_id,
    gateway_transaction_id,idempotency_key,gross_paise,platform_fee_paise,
    tax_paise,gateway_fee_paise,gateway_fee_tax_paise,partner_payable_paise,
    net_platform_amount_paise,currency,payment_method,description,occurred_at,
    settled_at,metadata
  ) values (
    'partner_cash_refill','succeeded','inflow',new.partner_user_id,'razorpay',
    new.gateway_order_id,new.gateway_payment_id,'partner-cash-refill:'||new.id,
    new.amount_paise,0,0,0,0,0,new.amount_paise,'INR',
    coalesce(new.gateway_payment_method,'razorpay'),
    'Verified Partner Cash Limit refill',now(),now(),
    jsonb_build_object('cash_refill_id',new.id,'payment_id',new.gateway_payment_id)
  ) on conflict(idempotency_key) do nothing;
  return new;
end;
$function$;

drop trigger if exists taskbuddy_partner_cash_refill_verified on public.taskbuddy_partner_cash_refills;
create trigger taskbuddy_partner_cash_refill_verified
after update of status on public.taskbuddy_partner_cash_refills
for each row execute function private.apply_verified_partner_cash_refill();

revoke all on function private.apply_verified_partner_cash_refill() from public,anon,authenticated;
