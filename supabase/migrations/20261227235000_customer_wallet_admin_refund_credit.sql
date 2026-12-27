-- Customer wallet refund credits: append-only ledger, owner-visible history, Admin-only credit RPC.
create table if not exists public.customer_wallet_transactions (
  id uuid primary key default gen_random_uuid(),
  transaction_id text not null unique,
  customer_user_id uuid not null references auth.users(id) on delete restrict,
  booking_id uuid null references public.bookings(id) on delete restrict,
  transaction_type text not null check (transaction_type in ('refund_credit','service_debit','admin_adjustment')),
  direction text not null check (direction in ('credit','debit')),
  amount numeric(12,2) not null check (amount > 0),
  currency text not null default 'INR' check (currency = 'INR'),
  refund_reference text null,
  idempotency_key text not null unique,
  description text not null,
  metadata jsonb not null default '{}'::jsonb,
  created_by uuid null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(),
  constraint customer_wallet_refund_reference_unique unique (refund_reference)
);
create index if not exists customer_wallet_transactions_customer_created_idx
  on public.customer_wallet_transactions(customer_user_id, created_at desc);
create index if not exists customer_wallet_transactions_booking_idx
  on public.customer_wallet_transactions(booking_id) where booking_id is not null;
alter table public.customer_wallet_transactions enable row level security;
revoke all on public.customer_wallet_transactions from public, anon, authenticated;
grant select on public.customer_wallet_transactions to authenticated;
drop policy if exists customer_wallet_transactions_owner_read on public.customer_wallet_transactions;
create policy customer_wallet_transactions_owner_read
  on public.customer_wallet_transactions for select to authenticated
  using (customer_user_id = (select auth.uid()));

create or replace function public.taskbuddy_admin_credit_customer_wallet_refund(
  p_customer_user_id uuid,
  p_amount numeric,
  p_refund_reference text,
  p_reason text,
  p_booking_id uuid default null,
  p_idempotency_key text default null
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_actor uuid := (select auth.uid());
  v_transaction_id text;
  v_entry_id uuid;
  v_existing public.customer_wallet_transactions%rowtype;
  v_booking_customer uuid;
  v_paid_total numeric(12,2) := 0;
  v_prior_refunds numeric(12,2) := 0;
begin
  if v_actor is null then raise exception 'AUTHENTICATION_REQUIRED'; end if;
  if not public.taskbuddy_admin_has_permission('finance.refund_wallet_credit') then
    raise exception 'ADMIN_FINANCE_PERMISSION_REQUIRED';
  end if;
  if p_customer_user_id is null then raise exception 'CUSTOMER_REQUIRED'; end if;
  if p_amount is null or p_amount <= 0 or p_amount > 1000000 then
    raise exception 'INVALID_REFUND_AMOUNT';
  end if;
  if p_refund_reference is null or length(btrim(p_refund_reference)) < 4 then
    raise exception 'REFUND_REFERENCE_REQUIRED';
  end if;
  if p_reason is null or length(btrim(p_reason)) < 5 then
    raise exception 'REFUND_REASON_REQUIRED';
  end if;
  if p_idempotency_key is null or length(btrim(p_idempotency_key)) < 12 then
    raise exception 'IDEMPOTENCY_KEY_REQUIRED';
  end if;
  if not exists (select 1 from auth.users u where u.id = p_customer_user_id) then
    raise exception 'CUSTOMER_NOT_FOUND';
  end if;
  if p_booking_id is null then raise exception 'BOOKING_REQUIRED_FOR_REFUND_CREDIT'; end if;
  select b.customer_user_id into v_booking_customer
    from public.bookings b where b.id = p_booking_id for update;
  if not found or v_booking_customer <> p_customer_user_id then
    raise exception 'BOOKING_CUSTOMER_MISMATCH';
  end if;
  select (
    coalesce((select sum(amount) from public.taskbuddy_payment_orders
      where booking_id=p_booking_id and customer_user_id=p_customer_user_id
        and status='paid' and purpose <> 'gateway_test'),0)
    + coalesce((select sum(amount) from public.customer_wallet_transactions
      where booking_id=p_booking_id and customer_user_id=p_customer_user_id
        and transaction_type='service_debit' and direction='debit'),0)
  )::numeric(12,2) into v_paid_total;
  if v_paid_total <= 0 then raise exception 'NO_VERIFIED_PAYMENT_TO_REFUND'; end if;
  select coalesce(sum(amount),0)::numeric(12,2) into v_prior_refunds
    from public.customer_wallet_transactions
   where booking_id=p_booking_id and transaction_type='refund_credit';

  perform pg_advisory_xact_lock(hashtextextended(p_customer_user_id::text, 0));
  select * into v_existing from public.customer_wallet_transactions
    where refund_reference = btrim(p_refund_reference)
       or idempotency_key = btrim(p_idempotency_key)
    limit 1;
  if found then
    if v_existing.customer_user_id = p_customer_user_id
       and v_existing.amount = p_amount
       and v_existing.refund_reference = btrim(p_refund_reference)
       and v_existing.idempotency_key = btrim(p_idempotency_key) then
      return jsonb_build_object('success',true,'duplicate',true,
        'transaction_id',v_existing.transaction_id,'entry_id',v_existing.id);
    end if;
    raise exception 'REFUND_ALREADY_CREDITED_OR_IDEMPOTENCY_CONFLICT';
  end if;

  if v_prior_refunds + round(p_amount,2) > v_paid_total then
    raise exception 'REFUND_EXCEEDS_VERIFIED_PAID_AMOUNT';
  end if;

  v_entry_id := gen_random_uuid();
  v_transaction_id := 'TBW-RF-' || upper(substr(replace(v_entry_id::text,'-',''),1,16));
  insert into public.customer_wallet_transactions(
    id,transaction_id,customer_user_id,booking_id,transaction_type,direction,
    amount,currency,refund_reference,idempotency_key,description,metadata,created_by
  ) values (
    v_entry_id,v_transaction_id,p_customer_user_id,p_booking_id,'refund_credit','credit',
    round(p_amount,2),'INR',btrim(p_refund_reference),btrim(p_idempotency_key),
    btrim(p_reason),
    jsonb_build_object('source','admin_refund_wallet_credit','refund_reference',btrim(p_refund_reference)),
    v_actor
  );

  insert into public.admin_audit_log(actor_user_id,action,target_type,target_id,before_state,after_state)
  values (
    v_actor,'customer_wallet_refund_credit','customer_wallet_transaction',v_entry_id::text,'{}'::jsonb,
    jsonb_build_object('transaction_id',v_transaction_id,'customer_user_id',p_customer_user_id,
      'booking_id',p_booking_id,'amount',round(p_amount,2),'currency','INR',
      'refund_reference',btrim(p_refund_reference),'reason',btrim(p_reason))
  );
  return jsonb_build_object('success',true,'duplicate',false,
    'transaction_id',v_transaction_id,'entry_id',v_entry_id,
    'customer_user_id',p_customer_user_id,'amount',round(p_amount,2),'currency','INR');
end;
$function$;

revoke all on function public.taskbuddy_admin_credit_customer_wallet_refund(uuid,numeric,text,text,uuid,text) from public, anon;
grant execute on function public.taskbuddy_admin_credit_customer_wallet_refund(uuid,numeric,text,text,uuid,text) to authenticated;


create or replace function public.taskbuddy_admin_lookup_booking_for_refund(p_booking_number bigint)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_booking record;
  v_paid_total numeric(12,2) := 0;
  v_prior_refunds numeric(12,2) := 0;
begin
  if not public.taskbuddy_admin_has_permission('finance.refund_wallet_credit') then
    raise exception 'ADMIN_FINANCE_PERMISSION_REQUIRED';
  end if;
  if p_booking_number is null or p_booking_number <= 0 then
    raise exception 'BOOKING_REFERENCE_REQUIRED';
  end if;
  select b.id,b.booking_number,b.customer_user_id,b.booking_status,b.payment_status,
         b.estimated_total,cp.first_name,cp.last_name
    into v_booking
    from public.bookings b
    left join public.customer_profiles cp on cp.user_id=b.customer_user_id
   where b.booking_number=p_booking_number
   limit 1;
  if not found then raise exception 'BOOKING_NOT_FOUND'; end if;
  select (
    coalesce((select sum(amount) from public.taskbuddy_payment_orders
      where booking_id=v_booking.id and customer_user_id=v_booking.customer_user_id
        and status='paid' and purpose <> 'gateway_test'),0)
    + coalesce((select sum(amount) from public.customer_wallet_transactions
      where booking_id=v_booking.id and customer_user_id=v_booking.customer_user_id
        and transaction_type='service_debit' and direction='debit'),0)
  )::numeric(12,2) into v_paid_total;
  select coalesce(sum(amount),0)::numeric(12,2) into v_prior_refunds
    from public.customer_wallet_transactions
   where booking_id=v_booking.id and transaction_type='refund_credit';
  return jsonb_build_object(
    'booking_id',v_booking.id,
    'booking_number',v_booking.booking_number,
    'customer_user_id',v_booking.customer_user_id,
    'customer_name',trim(coalesce(v_booking.first_name,'')||' '||coalesce(v_booking.last_name,'')),
    'booking_status',v_booking.booking_status,
    'payment_status',v_booking.payment_status,
    'booking_total',v_booking.estimated_total,
    'verified_paid_total',v_paid_total,
    'prior_wallet_refunds',v_prior_refunds,
    'refundable_remaining',greatest(0,v_paid_total-v_prior_refunds)
  );
end;
$function$;
revoke all on function public.taskbuddy_admin_lookup_booking_for_refund(bigint) from public, anon;
grant execute on function public.taskbuddy_admin_lookup_booking_for_refund(bigint) to authenticated;


create or replace function public.taskbuddy_customer_pay_booking_from_wallet(
  p_booking_id uuid,
  p_amount numeric,
  p_idempotency_key text
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user uuid := (select auth.uid());
  v_booking record;
  v_slug text;
  v_advance_percent numeric(5,2);
  v_total numeric(12,2);
  v_gateway_paid numeric(12,2) := 0;
  v_wallet_paid numeric(12,2) := 0;
  v_wallet_balance numeric(12,2) := 0;
  v_paid_total numeric(12,2) := 0;
  v_advance_due numeric(12,2) := 0;
  v_allowed_due numeric(12,2) := 0;
  v_entry_id uuid;
  v_transaction_id text;
  v_existing public.customer_wallet_transactions%rowtype;
  v_new_status text;
begin
  if v_user is null then raise exception 'AUTHENTICATION_REQUIRED'; end if;
  if (select public.taskbuddy_app_role()) <> 'customer' then raise exception 'CUSTOMER_ROLE_REQUIRED'; end if;
  if p_booking_id is null then raise exception 'BOOKING_REQUIRED'; end if;
  if p_amount is null or p_amount <= 0 or p_amount > 1000000 then raise exception 'INVALID_WALLET_PAYMENT_AMOUNT'; end if;
  if p_idempotency_key is null or length(btrim(p_idempotency_key)) < 12 then raise exception 'IDEMPOTENCY_KEY_REQUIRED'; end if;

  select b.id,b.customer_user_id,b.estimated_total,b.advance_percent,b.quote_approved_at,
         b.booking_status,b.service_category_id
    into v_booking
    from public.bookings b where b.id=p_booking_id for update;
  if not found or v_booking.customer_user_id <> v_user then raise exception 'BOOKING_NOT_FOUND_FOR_CUSTOMER'; end if;
  if v_booking.booking_status in ('cancelled','canceled','completed') then raise exception 'BOOKING_NOT_PAYABLE'; end if;
  if v_booking.quote_approved_at is null then raise exception 'FINAL_QUOTE_NOT_APPROVED'; end if;
  v_total := coalesce(v_booking.estimated_total,0);
  if v_total <= 0 then raise exception 'INVALID_BOOKING_TOTAL'; end if;

  select c.slug into v_slug from public.service_categories c where c.id=v_booking.service_category_id;
  v_advance_percent := case when coalesce(v_slug,'') ilike '%gift%' then 100 else coalesce(v_booking.advance_percent,50) end;
  perform pg_advisory_xact_lock(hashtextextended(v_user::text, 0));

  select * into v_existing from public.customer_wallet_transactions
   where idempotency_key=btrim(p_idempotency_key) limit 1;
  if found then
    if v_existing.customer_user_id=v_user and v_existing.booking_id=p_booking_id
       and v_existing.amount=round(p_amount,2) and v_existing.transaction_type='service_debit' then
      return jsonb_build_object('success',true,'duplicate',true,'transaction_id',v_existing.transaction_id,
        'amount',v_existing.amount,'currency',v_existing.currency);
    end if;
    raise exception 'WALLET_PAYMENT_IDEMPOTENCY_CONFLICT';
  end if;

  select coalesce(sum(amount),0)::numeric(12,2) into v_gateway_paid
    from public.taskbuddy_payment_orders
   where booking_id=p_booking_id and customer_user_id=v_user and status='paid' and purpose <> 'gateway_test';
  select coalesce(sum(amount),0)::numeric(12,2) into v_wallet_paid
    from public.customer_wallet_transactions
   where booking_id=p_booking_id and customer_user_id=v_user
     and transaction_type='service_debit' and direction='debit';
  v_paid_total := v_gateway_paid + v_wallet_paid;
  v_advance_due := greatest(0,round(v_total*v_advance_percent/100,2)-v_paid_total);
  v_allowed_due := case when v_advance_due>0 then v_advance_due else greatest(0,v_total-v_paid_total) end;

  select coalesce(sum(case when direction='credit' then amount else -amount end),0)::numeric(12,2)
    into v_wallet_balance
    from public.customer_wallet_transactions where customer_user_id=v_user;
  if round(p_amount,2)>v_wallet_balance then raise exception 'INSUFFICIENT_WALLET_BALANCE'; end if;
  if round(p_amount,2)>v_allowed_due then raise exception 'WALLET_PAYMENT_EXCEEDS_CURRENT_BOOKING_DUE'; end if;

  v_entry_id := gen_random_uuid();
  v_transaction_id := 'TBW-PAY-' || upper(substr(replace(v_entry_id::text,'-',''),1,16));
  insert into public.customer_wallet_transactions(
    id,transaction_id,customer_user_id,booking_id,transaction_type,direction,amount,currency,
    refund_reference,idempotency_key,description,metadata,created_by
  ) values (
    v_entry_id,v_transaction_id,v_user,p_booking_id,'service_debit','debit',round(p_amount,2),'INR',
    null,btrim(p_idempotency_key),'Customer wallet payment for TaskBuddy booking',
    jsonb_build_object('source','customer_wallet_booking_payment'),v_user
  );

  v_paid_total := v_paid_total + round(p_amount,2);
  v_new_status := case
    when v_paid_total >= v_total then 'paid'
    when v_paid_total >= round(v_total*v_advance_percent/100,2) then 'advance_paid'
    else 'partially_paid'
  end;
  update public.bookings set payment_status=v_new_status,updated_at=now() where id=p_booking_id;

  insert into public.booking_events(booking_id,actor_user_id,actor_role,event_type,details)
  values(p_booking_id,v_user,'customer','customer_wallet_payment',
    jsonb_build_object('transaction_id',v_transaction_id,'amount',round(p_amount,2),'currency','INR','payment_status',v_new_status));

  return jsonb_build_object('success',true,'duplicate',false,'transaction_id',v_transaction_id,
    'entry_id',v_entry_id,'amount',round(p_amount,2),'currency','INR',
    'wallet_balance',v_wallet_balance-round(p_amount,2),'payment_status',v_new_status);
end;
$function$;
revoke all on function public.taskbuddy_customer_pay_booking_from_wallet(uuid,numeric,text) from public, anon;
grant execute on function public.taskbuddy_customer_pay_booking_from_wallet(uuid,numeric,text) to authenticated;

create or replace view public.customer_wallet_balances
with (security_invoker = true) as
select customer_user_id,
  coalesce(sum(case when direction='credit' then amount else -amount end),0)::numeric(12,2) as balance,
  'INR'::text as currency
from public.customer_wallet_transactions
group by customer_user_id;
grant select on public.customer_wallet_balances to authenticated;

create or replace function private.guard_customer_wallet_transaction_immutable()
returns trigger language plpgsql security invoker set search_path=''
as $function$
begin
  raise exception 'WALLET_LEDGER_IS_APPEND_ONLY' using errcode='55000';
end;
$function$;
revoke all on function private.guard_customer_wallet_transaction_immutable() from public, anon, authenticated;
drop trigger if exists trg_customer_wallet_transaction_immutable on public.customer_wallet_transactions;
create trigger trg_customer_wallet_transaction_immutable
before update or delete on public.customer_wallet_transactions
for each row execute function private.guard_customer_wallet_transaction_immutable();
