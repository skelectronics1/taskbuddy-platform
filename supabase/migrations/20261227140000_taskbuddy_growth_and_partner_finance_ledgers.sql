-- TaskBuddy approved marketplace finance and growth ledgers.
-- This migration is intentionally additive. It does not alter existing booking/payment rows
-- or activate any campaign, payout, refund, or live-payment provider.
create extension if not exists pgcrypto;

create table if not exists public.taskbuddy_loyalty_accounts (
  user_id uuid primary key references auth.users(id) on delete cascade,
  points_balance integer not null default 0 check (points_balance >= 0),
  lifetime_points_earned bigint not null default 0 check (lifetime_points_earned >= 0),
  updated_at timestamptz not null default now()
);

create table if not exists public.taskbuddy_loyalty_points_ledger (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  booking_id uuid references public.bookings(id) on delete set null,
  entry_type text not null check (entry_type in ('booking_reward','redemption','expiry','admin_adjustment','reversal')),
  points integer not null check (points <> 0),
  expires_at timestamptz,
  status text not null default 'posted' check (status in ('pending','posted','reversed')),
  idempotency_key text not null unique,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  check ((entry_type = 'booking_reward' and points > 0 and expires_at is not null)
      or (entry_type <> 'booking_reward' and expires_at is null))
);
create index if not exists taskbuddy_points_user_expiry_idx
  on public.taskbuddy_loyalty_points_ledger(user_id, expires_at)
  where status = 'posted' and points > 0;

create table if not exists public.taskbuddy_membership_tiers (
  tier_key text primary key check (tier_key in ('regular','silver','gold','platinum')),
  display_name text not null,
  min_completed_bookings integer not null check (min_completed_bookings >= 0),
  max_completed_bookings integer,
  priority_rank integer not null unique,
  benefits jsonb not null default '{}'::jsonb,
  enabled boolean not null default true,
  updated_at timestamptz not null default now(),
  check (max_completed_bookings is null or max_completed_bookings >= min_completed_bookings)
);
insert into public.taskbuddy_membership_tiers(tier_key,display_name,min_completed_bookings,max_completed_bookings,priority_rank,enabled)
values ('regular','Regular',0, null,0,false),
       ('silver','Silver',0,null,1,false),
       ('gold','Gold',0,null,2,false),
       ('platinum','Platinum',0,null,3,false)
on conflict (tier_key) do nothing;
comment on table public.taskbuddy_membership_tiers is
  'Founder-controlled membership configuration. Disabled by default until exact approved thresholds and benefits are entered. Eligibility is based on completed bookings in a rolling 12-month window.';

create table if not exists public.taskbuddy_customer_memberships (
  user_id uuid primary key references auth.users(id) on delete cascade,
  tier_key text not null default 'regular' references public.taskbuddy_membership_tiers(tier_key),
  completed_bookings_12m integer not null default 0 check (completed_bookings_12m >= 0),
  calculated_at timestamptz,
  updated_at timestamptz not null default now()
);

create table if not exists public.taskbuddy_campaigns (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  campaign_type text not null check (campaign_type in ('coupon','promotion','referral_bonus')),
  status text not null default 'draft' check (status in ('draft','scheduled','active','paused','ended','cancelled')),
  starts_at timestamptz,
  ends_at timestamptz,
  budget_amount numeric(12,2) not null default 0 check (budget_amount >= 0),
  max_redemptions integer check (max_redemptions is null or max_redemptions > 0),
  created_by uuid references auth.users(id),
  approved_by uuid references auth.users(id),
  approved_at timestamptz,
  config jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (ends_at is null or starts_at is null or ends_at > starts_at)
);
create table if not exists public.taskbuddy_coupons (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid references public.taskbuddy_campaigns(id) on delete restrict,
  code text not null unique,
  discount_type text not null check (discount_type in ('percentage','fixed')),
  discount_value numeric(12,2) not null check (discount_value > 0),
  max_discount_amount numeric(12,2) check (max_discount_amount is null or max_discount_amount >= 0),
  minimum_booking_amount numeric(12,2) not null default 0 check (minimum_booking_amount >= 0),
  service_category_ids uuid[] not null default '{}',
  service_area_ids uuid[] not null default '{}',
  per_customer_limit integer not null default 1 check (per_customer_limit > 0),
  total_limit integer check (total_limit is null or total_limit > 0),
  starts_at timestamptz,
  ends_at timestamptz,
  stackable boolean not null default false,
  enabled boolean not null default false,
  created_at timestamptz not null default now(),
  check (ends_at is null or starts_at is null or ends_at > starts_at)
);
create table if not exists public.taskbuddy_coupon_redemptions (
  id uuid primary key default gen_random_uuid(),
  coupon_id uuid not null references public.taskbuddy_coupons(id) on delete restrict,
  campaign_id uuid references public.taskbuddy_campaigns(id) on delete restrict,
  customer_user_id uuid not null references auth.users(id) on delete restrict,
  booking_id uuid not null references public.bookings(id) on delete restrict,
  discount_amount numeric(12,2) not null check (discount_amount >= 0),
  status text not null default 'reserved' check (status in ('reserved','applied','reversed')),
  idempotency_key text not null unique,
  created_at timestamptz not null default now(),
  unique(coupon_id,booking_id)
);

create table if not exists public.taskbuddy_referral_codes (
  id uuid primary key default gen_random_uuid(),
  owner_user_id uuid not null unique references auth.users(id) on delete cascade,
  code text not null unique,
  enabled boolean not null default true,
  created_at timestamptz not null default now()
);
create table if not exists public.taskbuddy_referral_attributions (
  id uuid primary key default gen_random_uuid(),
  referral_code_id uuid not null references public.taskbuddy_referral_codes(id) on delete restrict,
  referrer_user_id uuid not null references auth.users(id) on delete restrict,
  referred_user_id uuid not null unique references auth.users(id) on delete restrict,
  first_qualifying_booking_id uuid unique references public.bookings(id) on delete set null,
  attributed_at timestamptz not null default now(),
  qualified_at timestamptz,
  status text not null default 'pending' check (status in ('pending','qualified','reversed','ineligible')),
  check (referrer_user_id <> referred_user_id)
);
create table if not exists public.taskbuddy_referral_profit_ledger (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings(id) on delete restrict,
  beneficiary_user_id uuid not null references auth.users(id) on delete restrict,
  attribution_id uuid not null references public.taskbuddy_referral_attributions(id) on delete restrict,
  reward_side text not null check (reward_side in ('referrer','referred_customer')),
  verified_net_profit numeric(12,2) not null check (verified_net_profit >= 0),
  pool_amount numeric(12,2) not null check (pool_amount >= 0),
  reward_amount numeric(12,2) not null check (reward_amount >= 0),
  status text not null default 'pending' check (status in ('pending','posted','reversed')),
  idempotency_key text not null unique,
  finance_ledger_entry_id uuid references public.taskbuddy_finance_ledger(id) on delete set null,
  created_at timestamptz not null default now(),
  unique(booking_id,reward_side)
);
comment on table public.taskbuddy_referral_profit_ledger is
  'Referral reward is 1% of verified actual TaskBuddy net profit, split 0.5% to referrer and 0.5% to referred customer after first qualifying completed booking; never calculate from gross booking value.';

create table if not exists public.taskbuddy_partner_cash_credit_accounts (
  partner_user_id uuid primary key references auth.users(id) on delete cascade,
  credit_limit numeric(12,2) not null default 1500 check (credit_limit >= 0),
  outstanding_amount numeric(12,2) not null default 0 check (outstanding_amount >= 0),
  status text not null default 'active' check (status in ('active','blocked','suspended')),
  updated_at timestamptz not null default now(),
  check (outstanding_amount <= credit_limit)
);
create table if not exists public.taskbuddy_partner_cash_credit_ledger (
  id uuid primary key default gen_random_uuid(),
  partner_user_id uuid not null references auth.users(id) on delete restrict,
  booking_id uuid references public.bookings(id) on delete set null,
  entry_type text not null check (entry_type in ('cash_collected','gateway_refill','limit_increase','limit_decrease','admin_adjustment','reversal')),
  direction text not null check (direction in ('debit','credit')),
  amount numeric(12,2) not null check (amount > 0),
  status text not null default 'posted' check (status in ('pending','posted','reversed')),
  payment_order_id uuid references public.taskbuddy_payment_orders(id) on delete set null,
  external_reference text,
  idempotency_key text not null unique,
  metadata jsonb not null default '{}'::jsonb,
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now()
);
comment on table public.taskbuddy_partner_cash_credit_accounts is
  'Cash collection credit exposure is separate from Partner earnings. Initial approved limit is ₹1,500. Gateway refill restores available credit and does not create or deduct Partner earnings.';

create table if not exists public.taskbuddy_partner_payout_requests (
  id uuid primary key default gen_random_uuid(),
  partner_user_id uuid not null references auth.users(id) on delete restrict,
  amount numeric(12,2) not null check (amount > 0),
  status text not null default 'requested' check (status in ('requested','approved','processing','paid','rejected','failed','cancelled')),
  payout_provider text,
  provider_payout_id text,
  idempotency_key text not null unique,
  requested_at timestamptz not null default now(),
  decided_by uuid references auth.users(id),
  decided_at timestamptz,
  paid_at timestamptz,
  failure_reason text,
  metadata jsonb not null default '{}'::jsonb
);
create unique index if not exists taskbuddy_payout_provider_ref_unique
  on public.taskbuddy_partner_payout_requests(payout_provider,provider_payout_id)
  where provider_payout_id is not null;

create table if not exists public.taskbuddy_refund_requests (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings(id) on delete restrict,
  payment_order_id uuid references public.taskbuddy_payment_orders(id) on delete restrict,
  customer_user_id uuid not null references auth.users(id) on delete restrict,
  amount numeric(12,2) not null check (amount > 0),
  refund_destination text not null default 'wallet' check (refund_destination in ('wallet','original_payment_method')),
  status text not null default 'requested' check (status in ('requested','approval_pending','approved','processing','refunded','rejected','failed')),
  provider_refund_id text,
  idempotency_key text not null unique,
  requested_at timestamptz not null default now(),
  approved_by uuid references auth.users(id),
  approved_at timestamptz,
  refunded_at timestamptz,
  failure_reason text,
  metadata jsonb not null default '{}'::jsonb
);
create unique index if not exists taskbuddy_refund_provider_ref_unique
  on public.taskbuddy_refund_requests(provider_refund_id)
  where provider_refund_id is not null;

create table if not exists public.taskbuddy_partner_offer_settings (
  id smallint primary key default 1 check (id = 1),
  response_timeout_seconds integer not null default 10 check (response_timeout_seconds between 5 and 120),
  updated_by uuid references auth.users(id),
  updated_at timestamptz not null default now()
);
insert into public.taskbuddy_partner_offer_settings(id,response_timeout_seconds)
values (1,10) on conflict (id) do nothing;

-- Existing Partners receive the approved initial cash-credit limit without changing earnings.
insert into public.taskbuddy_partner_cash_credit_accounts(partner_user_id,credit_limit,outstanding_amount,status)
select user_id,1500,0,'active' from public.partner_profiles
on conflict (partner_user_id) do nothing;

create or replace function public.taskbuddy_initialize_partner_cash_credit()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.taskbuddy_partner_cash_credit_accounts(partner_user_id,credit_limit,outstanding_amount,status)
  values(new.user_id,1500,0,'active') on conflict (partner_user_id) do nothing;
  return new;
end;
$$;
revoke all on function public.taskbuddy_initialize_partner_cash_credit() from public, anon, authenticated;
drop trigger if exists taskbuddy_initialize_partner_cash_credit on public.partner_profiles;
create trigger taskbuddy_initialize_partner_cash_credit
after insert on public.partner_profiles
for each row execute function public.taskbuddy_initialize_partner_cash_credit();

-- Read-only owner access. All writes and state transitions are server-side only.
do $$
declare t text;
begin
  foreach t in array array[
    'taskbuddy_loyalty_accounts','taskbuddy_loyalty_points_ledger',
    'taskbuddy_customer_memberships','taskbuddy_campaigns','taskbuddy_coupons',
    'taskbuddy_coupon_redemptions','taskbuddy_referral_codes','taskbuddy_referral_attributions',
    'taskbuddy_referral_profit_ledger','taskbuddy_partner_cash_credit_accounts',
    'taskbuddy_partner_cash_credit_ledger','taskbuddy_partner_payout_requests',
    'taskbuddy_refund_requests','taskbuddy_partner_offer_settings','taskbuddy_membership_tiers'
  ] loop
    execute format('alter table public.%I enable row level security',t);
    execute format('revoke all on table public.%I from public, anon, authenticated',t);
    execute format('grant all on table public.%I to service_role',t);
  end loop;
end $$;

grant select on table
  public.taskbuddy_loyalty_accounts,
  public.taskbuddy_loyalty_points_ledger,
  public.taskbuddy_customer_memberships,
  public.taskbuddy_referral_codes,
  public.taskbuddy_referral_attributions,
  public.taskbuddy_referral_profit_ledger,
  public.taskbuddy_partner_cash_credit_accounts,
  public.taskbuddy_partner_cash_credit_ledger,
  public.taskbuddy_partner_payout_requests,
  public.taskbuddy_refund_requests
to authenticated;

drop policy if exists taskbuddy_loyalty_account_owner_read on public.taskbuddy_loyalty_accounts;
create policy taskbuddy_loyalty_account_owner_read on public.taskbuddy_loyalty_accounts
for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists taskbuddy_loyalty_points_owner_read on public.taskbuddy_loyalty_points_ledger;
create policy taskbuddy_loyalty_points_owner_read on public.taskbuddy_loyalty_points_ledger
for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists taskbuddy_membership_owner_read on public.taskbuddy_customer_memberships;
create policy taskbuddy_membership_owner_read on public.taskbuddy_customer_memberships
for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists taskbuddy_referral_code_owner_read on public.taskbuddy_referral_codes;
create policy taskbuddy_referral_code_owner_read on public.taskbuddy_referral_codes
for select to authenticated using (owner_user_id = (select auth.uid()));
drop policy if exists taskbuddy_referral_attribution_participant_read on public.taskbuddy_referral_attributions;
create policy taskbuddy_referral_attribution_participant_read on public.taskbuddy_referral_attributions
for select to authenticated using (referrer_user_id = (select auth.uid()) or referred_user_id = (select auth.uid()));
drop policy if exists taskbuddy_referral_reward_owner_read on public.taskbuddy_referral_profit_ledger;
create policy taskbuddy_referral_reward_owner_read on public.taskbuddy_referral_profit_ledger
for select to authenticated using (beneficiary_user_id = (select auth.uid()));
drop policy if exists taskbuddy_cash_credit_partner_read on public.taskbuddy_partner_cash_credit_accounts;
create policy taskbuddy_cash_credit_partner_read on public.taskbuddy_partner_cash_credit_accounts
for select to authenticated using (partner_user_id = (select auth.uid()));
drop policy if exists taskbuddy_cash_credit_ledger_partner_read on public.taskbuddy_partner_cash_credit_ledger;
create policy taskbuddy_cash_credit_ledger_partner_read on public.taskbuddy_partner_cash_credit_ledger
for select to authenticated using (partner_user_id = (select auth.uid()));
drop policy if exists taskbuddy_payout_partner_read on public.taskbuddy_partner_payout_requests;
create policy taskbuddy_payout_partner_read on public.taskbuddy_partner_payout_requests
for select to authenticated using (partner_user_id = (select auth.uid()));
drop policy if exists taskbuddy_refund_customer_read on public.taskbuddy_refund_requests;
create policy taskbuddy_refund_customer_read on public.taskbuddy_refund_requests
for select to authenticated using (customer_user_id = (select auth.uid()));

comment on table public.taskbuddy_refund_requests is
  'Refund workflow records only. A provider refund is not issued by this table; server-side provider adapter, approval policy, webhook reconciliation and finance-ledger posting are required.';
comment on table public.taskbuddy_partner_payout_requests is
  'Payout workflow records only. Never store bank credentials here; provider tokens/IDs only. Payout execution requires a verified payout provider adapter and reconciliation.';
comment on table public.taskbuddy_campaigns is
  'Campaigns default to draft. Activation requires Founder-approved configuration, eligibility checks, budget controls and profit validation.';
