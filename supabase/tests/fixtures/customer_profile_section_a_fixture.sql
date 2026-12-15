create extension if not exists pgcrypto;
do $$ begin create role anon nologin; exception when duplicate_object then null; end $$;
do $$ begin create role authenticated nologin; exception when duplicate_object then null; end $$;
do $$ begin create role service_role nologin bypassrls; exception when duplicate_object then null; end $$;
create schema if not exists auth;
create schema if not exists private;
create or replace function auth.uid()
returns uuid language sql stable as $$
  select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid
$$;
create or replace function public.taskbuddy_app_role()
returns text language sql stable as 'select ''customer''::text';
create or replace function private.customer_has_verified_phone()
returns boolean language sql stable as 'select true';

create table if not exists auth.users(id uuid primary key);
create table public.customer_profiles(
  user_id uuid primary key references auth.users(id) on delete cascade,
  first_name text not null,
  last_name text not null,
  date_of_birth date not null,
  gender text,
  constraint customer_profiles_gender_check check (gender is null or gender in ('male','female','other','prefer_not_to_say')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table public.customer_addresses(
  id uuid primary key default gen_random_uuid(),
  customer_user_id uuid not null references auth.users(id) on delete cascade,
  label text not null default 'Home',
  address_text text not null,
  locality text not null default '',
  city text not null,
  state text not null,
  postal_code text not null default '',
  latitude double precision,
  longitude double precision,
  constraint customer_addresses_check check ((latitude is null or latitude between -90 and 90) and (longitude is null or longitude between -180 and 180)),
  is_default boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.taskbuddy_phone_otp_challenges(
  id uuid primary key default gen_random_uuid(),
  phone_e164 text not null,
  purpose text not null constraint taskbuddy_phone_otp_challenges_purpose_check check (purpose in ('customer_signup','partner_signup','customer_login','partner_login')),
  otp_hash text not null,
  expires_at timestamptz not null,
  request_id text not null,
  app_name text not null,
  status text not null,
  attempts integer not null default 0,
  provider_status text not null default 'pending',
  created_at timestamptz not null default now(),
  invalidated_at timestamptz,
  consumed_at timestamptz,
  verified_at timestamptz
);

create table public.bookings(
  id uuid primary key default gen_random_uuid(),
  customer_user_id uuid not null references auth.users(id),
  booking_status text not null default 'requested',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table public.taskbuddy_payment_orders(
  id uuid primary key default gen_random_uuid(),
  booking_id uuid references public.bookings(id),
  customer_user_id uuid not null references auth.users(id),
  amount numeric not null default 1,
  currency text not null default 'INR',
  status text not null default 'created',
  updated_at timestamptz not null default now()
);
create table public.support_tickets(
  id uuid primary key default gen_random_uuid(),
  requester_user_id uuid not null references auth.users(id),
  requester_role text not null,
  subject text not null,
  description text not null,
  booking_id uuid references public.bookings(id),
  status text not null default 'open',
  priority text not null default 'normal',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table public.support_ticket_messages(
  id uuid primary key default gen_random_uuid(),
  ticket_id uuid not null references public.support_tickets(id) on delete cascade,
  sender_user_id uuid not null references auth.users(id),
  sender_role text not null,
  message text not null,
  created_at timestamptz not null default now()
);
alter table public.customer_profiles enable row level security;
alter table public.customer_addresses enable row level security;

create policy "Customers can create their own profile"
  on public.customer_profiles for insert to authenticated with check (true);
create policy "Customers can update their own profile"
  on public.customer_profiles for update to authenticated using (true) with check (true);
create policy "Verified phone required to create customer profile"
  on public.customer_profiles for insert to authenticated with check (true);
create policy "Verified phone required to update customer profile"
  on public.customer_profiles for update to authenticated using (true) with check (true);

