-- Separate in-app work-start OTP challenge.
-- Codes are hashed, expire, and are only accessed by the trusted Edge Function.
create table if not exists public.booking_start_challenges (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings(id) on delete cascade,
  customer_user_id uuid not null references auth.users(id) on delete cascade,
  partner_user_id uuid not null references auth.users(id) on delete cascade,
  code_hash text not null,
  attempts integer not null default 0 check (attempts >= 0 and attempts <= 5),
  expires_at timestamptz not null default (now() + interval '10 minutes'),
  consumed_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists booking_start_challenges_active_idx
  on public.booking_start_challenges (booking_id, created_at desc)
  where consumed_at is null;
create index if not exists booking_start_challenges_customer_created_idx
  on public.booking_start_challenges (customer_user_id, created_at desc);
alter table public.booking_start_challenges enable row level security;
revoke all on table public.booking_start_challenges from anon, authenticated;
grant all on table public.booking_start_challenges to service_role;
