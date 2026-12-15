
-- TaskBuddy Customer Wallet: verified top-ups, immutable ledger, Admin controls.
-- All money is stored in paise. Wallet is closed-loop: no cash/UPI/bank withdrawals.

create table if not exists public.taskbuddy_customer_wallet_accounts (
  customer_user_id uuid primary key references auth.users(id) on delete restrict,
  currency text not null default 'INR' check (currency = 'INR'),
  balance_paise bigint not null default 0 check (balance_paise >= 0),
  wallet_status text not null default 'active' check (wallet_status in ('active','frozen','closed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.taskbuddy_customer_wallet_ledger (
  id uuid primary key default gen_random_uuid(),
  customer_user_id uuid not null references auth.users(id) on delete restrict,
  entry_type text not null check (entry_type in ('top_up','booking_debit','refund_credit','taskbuddy_credit','admin_adjustment','reversal')),
  direction text not null check (direction in ('credit','debit')),
  amount_paise bigint not null check (amount_paise > 0),
  balance_after_paise bigint not null check (balance_after_paise >= 0),
  status text not null default 'posted' check (status in ('pending','posted','reversed','failed')),
  payment_order_id text references public.taskbuddy_payment_orders(order_id) on delete restrict,
  booking_id uuid references public.bookings(id) on delete restrict,
  gateway text,
  gateway_payment_id text,
  idempotency_key text not null unique,
  description text not null default '',
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  metadata jsonb not null default '{}'::jsonb,
  constraint taskbuddy_wallet_gateway_payment_unique unique (gateway,gateway_payment_id)
);

create index if not exists taskbuddy_wallet_ledger_customer_created_idx
  on public.taskbuddy_customer_wallet_ledger(customer_user_id,created_at desc);
create index if not exists taskbuddy_wallet_ledger_booking_idx
  on public.taskbuddy_customer_wallet_ledger(booking_id) where booking_id is not null;

alter table public.taskbuddy_customer_wallet_accounts enable row level security;
alter table public.taskbuddy_customer_wallet_ledger enable row level security;

drop policy if exists "Customers read own wallet account" on public.taskbuddy_customer_wallet_accounts;
create policy "Customers read own wallet account" on public.taskbuddy_customer_wallet_accounts
  for select to authenticated using (customer_user_id=(select auth.uid()));
drop policy if exists "Authorized admins read customer wallet accounts" on public.taskbuddy_customer_wallet_accounts;
create policy "Authorized admins read customer wallet accounts" on public.taskbuddy_customer_wallet_accounts
  for select to authenticated using (public.taskbuddy_admin_has_permission('customer_wallet_read'));
drop policy if exists "Customers read own wallet ledger" on public.taskbuddy_customer_wallet_ledger;
create policy "Customers read own wallet ledger" on public.taskbuddy_customer_wallet_ledger
  for select to authenticated using (customer_user_id=(select auth.uid()));
drop policy if exists "Authorized admins read customer wallet ledger" on public.taskbuddy_customer_wallet_ledger;
create policy "Authorized admins read customer wallet ledger" on public.taskbuddy_customer_wallet_ledger
  for select to authenticated using (public.taskbuddy_admin_has_permission('customer_wallet_read'));

revoke insert,update,delete on public.taskbuddy_customer_wallet_accounts from anon,authenticated;
revoke insert,update,delete on public.taskbuddy_customer_wallet_ledger from anon,authenticated;
grant select on public.taskbuddy_customer_wallet_accounts to authenticated;
grant select on public.taskbuddy_customer_wallet_ledger to authenticated;
grant all on public.taskbuddy_customer_wallet_accounts to service_role;
grant all on public.taskbuddy_customer_wallet_ledger to service_role;

insert into public.taskbuddy_feature_controls(feature_key,display_name,description,enabled,category,is_locked)
values('customer_wallet_topups','Customer Wallet Top-ups',
 'Allow Customers to add funds to their TaskBuddy Wallet through verified Razorpay payments. Keep disabled until end-to-end staging validation and Founder launch approval.',
 false,'finance',false)
on conflict(feature_key) do nothing;

create or replace function public.taskbuddy_credit_customer_wallet_from_paid_order(p_order_id text)
returns uuid language plpgsql security definer set search_path=''
as $function$
declare
  v_order public.taskbuddy_payment_orders%rowtype;
  v_amount bigint;
  v_balance bigint;
  v_ledger_id uuid;
  v_tx_id uuid;
  v_journal_id uuid;
begin
  select * into v_order from public.taskbuddy_payment_orders
  where order_id=p_order_id and gateway='razorpay' and purpose='wallet_topup'
    and status='paid' and gateway_payment_id is not null
  for update;
  if not found then raise exception 'Verified Razorpay wallet top-up order not found'; end if;
  v_amount:=round(v_order.amount*100)::bigint;
  if v_amount<=0 or v_order.customer_user_id is null then raise exception 'Wallet top-up order is invalid'; end if;

  insert into public.taskbuddy_customer_wallet_accounts(customer_user_id)
  values(v_order.customer_user_id) on conflict(customer_user_id) do nothing;
  select balance_paise into v_balance from public.taskbuddy_customer_wallet_accounts
  where customer_user_id=v_order.customer_user_id for update;

  insert into public.taskbuddy_customer_wallet_ledger(
    customer_user_id,entry_type,direction,amount_paise,balance_after_paise,status,
    payment_order_id,gateway,gateway_payment_id,idempotency_key,description,metadata
  ) values(
    v_order.customer_user_id,'top_up','credit',v_amount,v_balance+v_amount,'posted',
    v_order.order_id,v_order.gateway,v_order.gateway_payment_id,'wallet-topup:'||v_order.order_id,
    'Verified Razorpay wallet top-up',
    jsonb_build_object('gateway_order_id',v_order.gateway_order_id,'purpose',v_order.purpose)
  ) on conflict(idempotency_key) do nothing returning id into v_ledger_id;

  if v_ledger_id is null then
    select id into v_ledger_id from public.taskbuddy_customer_wallet_ledger
    where idempotency_key='wallet-topup:'||v_order.order_id;
    return v_ledger_id;
  end if;

  update public.taskbuddy_customer_wallet_accounts
  set balance_paise=balance_paise+v_amount,updated_at=now()
  where customer_user_id=v_order.customer_user_id;

  select id into v_tx_id from public.taskbuddy_finance_transactions
  where idempotency_key='payment:razorpay:'||v_order.order_id limit 1;
  if v_tx_id is not null then
    insert into public.taskbuddy_finance_journal_entries(
      transaction_id,status,idempotency_key,debit_total_paise,credit_total_paise,description,posted_at
    ) values(
      v_tx_id,'posted','journal:wallet-topup:'||v_order.order_id,v_amount,v_amount,
      'Allocate captured payment to Customer Wallet liability',coalesce(v_order.paid_at,now())
    ) on conflict(idempotency_key) do nothing returning id into v_journal_id;
    if v_journal_id is not null then
      insert into public.taskbuddy_finance_journal_lines(
        journal_entry_id,line_number,account_code,debit_paise,customer_user_id,description
      ) values(v_journal_id,1,'customer_funds_pending_allocation',v_amount,v_order.customer_user_id,
        'Move captured funds from pending customer allocation to wallet');
      insert into public.taskbuddy_finance_journal_lines(
        journal_entry_id,line_number,account_code,credit_paise,customer_user_id,description
      ) values(v_journal_id,2,'customer_wallet_liability',v_amount,v_order.customer_user_id,
        'Recognize Customer Wallet balance as TaskBuddy liability');
    end if;
  end if;
  return v_ledger_id;
end;
$function$;

create or replace function public.taskbuddy_wallet_topup_paid_order_trigger()
returns trigger language plpgsql security definer set search_path=''
as $function$
begin
  if new.status='paid' and new.purpose='wallet_topup'
     and (tg_op='INSERT' or old.status is distinct from new.status) then
    perform public.taskbuddy_credit_customer_wallet_from_paid_order(new.order_id);
  end if;
  return new;
end;
$function$;
drop trigger if exists taskbuddy_wallet_topup_paid_order on public.taskbuddy_payment_orders;
create trigger taskbuddy_wallet_topup_paid_order
after insert or update of status on public.taskbuddy_payment_orders
for each row execute function public.taskbuddy_wallet_topup_paid_order_trigger();

create or replace function public.taskbuddy_ensure_customer_wallet_account()
returns trigger language plpgsql security definer set search_path=''
as $function$
begin
  insert into public.taskbuddy_customer_wallet_accounts(customer_user_id)
  values(new.user_id) on conflict(customer_user_id) do nothing;
  return new;
end;
$function$;
drop trigger if exists taskbuddy_customer_wallet_account_on_profile on public.customer_profiles;
create trigger taskbuddy_customer_wallet_account_on_profile
after insert on public.customer_profiles
for each row execute function public.taskbuddy_ensure_customer_wallet_account();
insert into public.taskbuddy_customer_wallet_accounts(customer_user_id)
select user_id from public.customer_profiles on conflict(customer_user_id) do nothing;

create or replace function public.taskbuddy_admin_set_customer_wallet_status(
  p_customer_user_id uuid,p_wallet_status text,p_reason text
) returns jsonb language plpgsql security definer set search_path=''
as $function$
declare v_before jsonb; v_after jsonb; v_actor uuid; v_balance bigint;
begin
  v_actor:=auth.uid();
  if v_actor is null or not public.taskbuddy_admin_has_permission('customer_wallet_manage') then
    raise exception 'Not authorized to manage Customer Wallet status';
  end if;
  if p_wallet_status not in ('active','frozen','closed') or length(btrim(coalesce(p_reason,'')))<5 then
    raise exception 'A valid wallet status and action reason of at least 5 characters are required';
  end if;
  insert into public.taskbuddy_customer_wallet_accounts(customer_user_id)
  values(p_customer_user_id) on conflict(customer_user_id) do nothing;
  select jsonb_build_object('wallet_status',wallet_status,'balance_paise',balance_paise),balance_paise
  into v_before,v_balance from public.taskbuddy_customer_wallet_accounts
  where customer_user_id=p_customer_user_id for update;
  if p_wallet_status='closed' and v_balance>0 then
    raise exception 'Wallet cannot be closed while a positive balance remains; freeze it instead';
  end if;
  update public.taskbuddy_customer_wallet_accounts set wallet_status=p_wallet_status,updated_at=now()
  where customer_user_id=p_customer_user_id;
  select jsonb_build_object('wallet_status',wallet_status,'balance_paise',balance_paise)
  into v_after from public.taskbuddy_customer_wallet_accounts where customer_user_id=p_customer_user_id;
  insert into public.admin_audit_log(actor_user_id,action,target_type,target_id,before_state,after_state)
  values(v_actor,'customer_wallet_status_changed','customer_wallet',p_customer_user_id::text,
    v_before||jsonb_build_object('reason',btrim(p_reason)),v_after||jsonb_build_object('reason',btrim(p_reason)));
  return jsonb_build_object('success',true,'before',v_before,'after',v_after);
end;
$function$;

create or replace function public.taskbuddy_admin_adjust_customer_wallet(
  p_customer_user_id uuid,p_direction text,p_amount_paise bigint,p_reason text,p_idempotency_key text
) returns jsonb language plpgsql security definer set search_path=''
as $function$
declare v_actor uuid; v_balance bigint; v_next bigint; v_ledger_id uuid; v_status text;
begin
  v_actor:=auth.uid();
  if v_actor is null or coalesce(auth.jwt()->'app_metadata'->>'taskbuddy_role','')<>'admin'
     or not public.taskbuddy_admin_has_permission('customer_wallet_adjust') then
    raise exception 'Only the Founder Admin can make manual Customer Wallet balance adjustments';
  end if;
  if p_direction not in ('credit','debit') or p_amount_paise is null or p_amount_paise<=0
     or length(btrim(coalesce(p_reason,'')))<5 or length(btrim(coalesce(p_idempotency_key,'')))<12 then
    raise exception 'A valid direction, amount, reason and idempotency key are required';
  end if;
  insert into public.taskbuddy_customer_wallet_accounts(customer_user_id)
  values(p_customer_user_id) on conflict(customer_user_id) do nothing;
  select balance_paise,wallet_status into v_balance,v_status
  from public.taskbuddy_customer_wallet_accounts where customer_user_id=p_customer_user_id for update;
  if v_status='closed' then raise exception 'Closed Customer Wallet cannot be adjusted'; end if;
  if p_direction='debit' and v_status<>'active' then raise exception 'A frozen Wallet cannot be debited'; end if;
  if p_direction='debit' and v_balance<p_amount_paise then raise exception 'Insufficient Wallet balance for debit'; end if;
  v_next:=case when p_direction='credit' then v_balance+p_amount_paise else v_balance-p_amount_paise end;
  insert into public.taskbuddy_customer_wallet_ledger(
    customer_user_id,entry_type,direction,amount_paise,balance_after_paise,status,idempotency_key,description,created_by,metadata
  ) values(
    p_customer_user_id,'admin_adjustment',p_direction,p_amount_paise,v_next,'posted',btrim(p_idempotency_key),
    btrim(p_reason),v_actor,jsonb_build_object('admin_reason',btrim(p_reason),'manual_adjustment',true)
  ) on conflict(idempotency_key) do nothing returning id into v_ledger_id;
  if v_ledger_id is null then
    select id into v_ledger_id from public.taskbuddy_customer_wallet_ledger where idempotency_key=btrim(p_idempotency_key);
    return jsonb_build_object('success',true,'duplicate',true,'ledger_id',v_ledger_id);
  end if;
  update public.taskbuddy_customer_wallet_accounts set balance_paise=v_next,updated_at=now()
  where customer_user_id=p_customer_user_id;
  insert into public.admin_audit_log(actor_user_id,action,target_type,target_id,before_state,after_state)
  values(v_actor,'customer_wallet_manual_adjustment','customer_wallet',p_customer_user_id::text,
    jsonb_build_object('balance_paise',v_balance),
    jsonb_build_object('balance_paise',v_next,'direction',p_direction,'amount_paise',p_amount_paise,
      'reason',btrim(p_reason),'ledger_id',v_ledger_id));
  return jsonb_build_object('success',true,'duplicate',false,'ledger_id',v_ledger_id,
    'balance_before_paise',v_balance,'balance_after_paise',v_next);
end;
$function$;

revoke all on function public.taskbuddy_credit_customer_wallet_from_paid_order(text) from public,anon,authenticated;
grant execute on function public.taskbuddy_credit_customer_wallet_from_paid_order(text) to service_role;
revoke all on function public.taskbuddy_wallet_topup_paid_order_trigger() from public,anon,authenticated;
revoke all on function public.taskbuddy_ensure_customer_wallet_account() from public,anon,authenticated;
revoke all on function public.taskbuddy_admin_set_customer_wallet_status(uuid,text,text) from public,anon;
revoke all on function public.taskbuddy_admin_adjust_customer_wallet(uuid,text,bigint,text,text) from public,anon;
grant execute on function public.taskbuddy_admin_set_customer_wallet_status(uuid,text,text) to authenticated;
grant execute on function public.taskbuddy_admin_adjust_customer_wallet(uuid,text,bigint,text,text) to authenticated;

do $$
begin
 if exists(select 1 from pg_publication where pubname='supabase_realtime') then
  if not exists(select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='taskbuddy_customer_wallet_accounts') then
   alter publication supabase_realtime add table public.taskbuddy_customer_wallet_accounts;
  end if;
  if not exists(select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='taskbuddy_customer_wallet_ledger') then
   alter publication supabase_realtime add table public.taskbuddy_customer_wallet_ledger;
  end if;
 end if;
end $$;
