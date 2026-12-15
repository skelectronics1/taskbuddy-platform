-- Section A completion: Customer settings persistence and safe account-deletion requests.
-- Additive and reversible; no Auth users or historical records are deleted.
begin;

alter table public.customer_profiles
  add column if not exists preferred_language text not null default 'en';

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conrelid='public.customer_profiles'::regclass
      and conname='customer_profiles_preferred_language_check'
  ) then
    alter table public.customer_profiles
      add constraint customer_profiles_preferred_language_check
      check (preferred_language in ('en','hi')) not valid;
  end if;
end $$;

create table if not exists public.customer_account_deletion_requests (
  id uuid primary key default gen_random_uuid(),
  customer_user_id uuid not null references auth.users(id) on delete restrict,
  reason text not null default '',
  status text not null default 'pending'
    check (status in ('pending','under_review','approved','rejected','completed','withdrawn')),
  requested_at timestamptz not null default now(),
  reviewed_at timestamptz,
  reviewed_by uuid references auth.users(id) on delete set null,
  admin_note text,
  completed_at timestamptz
);

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conrelid='public.customer_account_deletion_requests'::regclass
      and conname='customer_account_deletion_reason_length_check'
  ) then
    alter table public.customer_account_deletion_requests
      add constraint customer_account_deletion_reason_length_check
      check (char_length(reason)<=1000) not valid;
  end if;
end $$;

create unique index if not exists customer_account_deletion_one_open_request_idx
  on public.customer_account_deletion_requests(customer_user_id)
  where status in ('pending','under_review');

create index if not exists customer_account_deletion_requests_recent_idx
  on public.customer_account_deletion_requests(customer_user_id,requested_at desc);

alter table public.customer_account_deletion_requests enable row level security;
drop policy if exists "Customers read own account deletion requests" on public.customer_account_deletion_requests;
create policy "Customers read own account deletion requests"
  on public.customer_account_deletion_requests
  for select to authenticated
  using (customer_user_id=(select auth.uid()) and (select taskbuddy_app_role())='customer');

drop policy if exists "Customers request own account deletion" on public.customer_account_deletion_requests;
create policy "Customers request own account deletion"
  on public.customer_account_deletion_requests
  for insert to authenticated
  with check (
    customer_user_id=(select auth.uid())
    and (select taskbuddy_app_role())='customer'
    and status='pending'
    and reviewed_at is null
    and reviewed_by is null
    and completed_at is null
    and admin_note is null
  );

grant select,insert on public.customer_account_deletion_requests to authenticated;

commit;
