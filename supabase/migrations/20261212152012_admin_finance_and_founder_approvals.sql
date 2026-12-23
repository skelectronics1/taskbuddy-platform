
create table if not exists public.taskbuddy_finance_ledger (
 id uuid primary key default gen_random_uuid(),
 booking_id uuid null references public.bookings(id) on delete restrict,
 partner_user_id uuid null references auth.users(id) on delete restrict,
 entry_type text not null check (entry_type in ('customer_payment','platform_fee','gst','partner_earning','refund','payout','adjustment')),
 direction text not null check (direction in ('credit','debit')),
 amount numeric(12,2) not null check (amount > 0),
 currency text not null default 'INR' check (currency = 'INR'),
 status text not null default 'recorded' check (status in ('pending','recorded','reversed','failed')),
 external_reference text null,
 description text not null check (char_length(description) between 2 and 500),
 metadata jsonb not null default '{}'::jsonb,
 created_by uuid not null references auth.users(id),
 created_at timestamptz not null default now()
);
create index if not exists taskbuddy_finance_ledger_created_idx on public.taskbuddy_finance_ledger(created_at desc);
create index if not exists taskbuddy_finance_ledger_booking_idx on public.taskbuddy_finance_ledger(booking_id);
alter table public.taskbuddy_finance_ledger enable row level security;
drop policy if exists "taskbuddy finance admin select" on public.taskbuddy_finance_ledger;
create policy "taskbuddy finance admin select" on public.taskbuddy_finance_ledger for select to authenticated using ((auth.jwt()->'app_metadata'->>'taskbuddy_role')='admin');
drop policy if exists "taskbuddy finance admin insert" on public.taskbuddy_finance_ledger;
create policy "taskbuddy finance admin insert" on public.taskbuddy_finance_ledger for insert to authenticated with check ((auth.jwt()->'app_metadata'->>'taskbuddy_role')='admin' and created_by=auth.uid());
drop policy if exists "taskbuddy finance admin update" on public.taskbuddy_finance_ledger;
create policy "taskbuddy finance admin update" on public.taskbuddy_finance_ledger for update to authenticated using ((auth.jwt()->'app_metadata'->>'taskbuddy_role')='admin') with check ((auth.jwt()->'app_metadata'->>'taskbuddy_role')='admin');

create table if not exists public.taskbuddy_founder_approvals (
 id uuid primary key default gen_random_uuid(),
 action_key text not null check (char_length(action_key) between 2 and 100),
 title text not null check (char_length(title) between 3 and 160),
 details text not null check (char_length(details) between 3 and 2000),
 target_type text null,
 target_id text null,
 proposed_payload jsonb not null default '{}'::jsonb,
 status text not null default 'pending' check (status in ('pending','approved','rejected','cancelled')),
 requested_by uuid not null references auth.users(id),
 decided_by uuid null references auth.users(id),
 decision_note text null,
 decided_at timestamptz null,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create index if not exists taskbuddy_founder_approvals_status_idx on public.taskbuddy_founder_approvals(status,created_at desc);
alter table public.taskbuddy_founder_approvals enable row level security;
drop policy if exists "taskbuddy approvals admin select" on public.taskbuddy_founder_approvals;
create policy "taskbuddy approvals admin select" on public.taskbuddy_founder_approvals for select to authenticated using ((auth.jwt()->'app_metadata'->>'taskbuddy_role')='admin');
drop policy if exists "taskbuddy approvals admin insert" on public.taskbuddy_founder_approvals;
create policy "taskbuddy approvals admin insert" on public.taskbuddy_founder_approvals for insert to authenticated with check ((auth.jwt()->'app_metadata'->>'taskbuddy_role')='admin' and requested_by=auth.uid());
drop policy if exists "taskbuddy approvals admin update" on public.taskbuddy_founder_approvals;
create policy "taskbuddy approvals admin update" on public.taskbuddy_founder_approvals for update to authenticated using ((auth.jwt()->'app_metadata'->>'taskbuddy_role')='admin') with check ((auth.jwt()->'app_metadata'->>'taskbuddy_role')='admin');
