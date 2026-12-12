-- TaskBuddy core marketplace schema (additive; no existing customer/auth data is modified).
-- Service and area records are created inactive; Founder must explicitly activate launch coverage.
-- High-impact booking/payment/KYC transitions remain server-controlled.

create table if not exists public.service_categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  description text not null default '',
  activation_status text not null default 'draft'
    check (activation_status in ('draft','active','inactive','future')),
  pricing_mode text not null default 'scope'
    check (pricing_mode in ('scope','fixed','hourly','quote')),
  requires_partner_opt_in boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.service_areas (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  city text not null,
  state text not null,
  postal_codes text[] not null default '{}',
  activation_status text not null default 'draft'
    check (activation_status in ('draft','active','inactive')),
  daily_booking_limit integer not null default 0 check (daily_booking_limit >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (name, city, state)
);

create table if not exists public.partner_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default '',
  city text not null default '',
  state text not null default '',
  onboarding_status text not null default 'draft'
    check (onboarding_status in ('draft','submitted','under_review','verified','rejected','suspended')),
  availability_status text not null default 'offline'
    check (availability_status in ('offline','available','busy')),
  pet_care_opt_in boolean not null default false,
  vehicle_type text not null default 'none'
    check (vehicle_type in ('none','cycle','two_wheeler')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.partner_service_categories (
  partner_user_id uuid not null references public.partner_profiles(user_id) on delete cascade,
  service_category_id uuid not null references public.service_categories(id) on delete restrict,
  created_at timestamptz not null default now(),
  primary key (partner_user_id, service_category_id)
);

create table if not exists public.partner_service_areas (
  partner_user_id uuid not null references public.partner_profiles(user_id) on delete cascade,
  service_area_id uuid not null references public.service_areas(id) on delete restrict,
  created_at timestamptz not null default now(),
  primary key (partner_user_id, service_area_id)
);

create table if not exists public.customer_addresses (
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
  is_default boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check ((latitude is null and longitude is null) or
         (latitude between -90 and 90 and longitude between -180 and 180))
);

create unique index if not exists customer_addresses_one_default_idx
  on public.customer_addresses(customer_user_id) where is_default;

create table if not exists public.bookings (
  id uuid primary key default gen_random_uuid(),
  booking_number bigint generated always as identity unique,
  customer_user_id uuid not null references auth.users(id) on delete restrict,
  partner_user_id uuid references auth.users(id) on delete restrict,
  service_category_id uuid not null references public.service_categories(id) on delete restrict,
  service_area_id uuid not null references public.service_areas(id) on delete restrict,
  customer_address_id uuid references public.customer_addresses(id) on delete set null,
  task_description text not null check (char_length(btrim(task_description)) between 10 and 5000),
  requested_date date not null,
  requested_time time not null,
  address_snapshot jsonb not null default '{}'::jsonb,
  scope_snapshot jsonb not null default '{}'::jsonb,
  estimated_subtotal numeric(12,2) not null default 0 check (estimated_subtotal >= 0),
  platform_fee numeric(12,2) not null default 0 check (platform_fee >= 0),
  gst_amount numeric(12,2) not null default 0 check (gst_amount >= 0),
  estimated_total numeric(12,2) not null default 0 check (estimated_total >= 0),
  advance_percent numeric(5,2) not null default 50 check (advance_percent between 0 and 100),
  booking_status text not null default 'requested'
    check (booking_status in ('requested','matching','assigned','partner_en_route','in_progress','awaiting_customer_approval','completed','cancelled','disputed')),
  payment_status text not null default 'pending'
    check (payment_status in ('pending','advance_paid','partially_paid','paid','cash_due','refunded','refund_pending','failed')),
  cancellation_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists bookings_customer_created_idx
  on public.bookings(customer_user_id, created_at desc);
create index if not exists bookings_partner_status_idx
  on public.bookings(partner_user_id, booking_status, created_at desc);
create index if not exists bookings_area_category_date_idx
  on public.bookings(service_area_id, service_category_id, requested_date, booking_status);

create table if not exists public.booking_events (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings(id) on delete cascade,
  actor_user_id uuid references auth.users(id) on delete set null,
  actor_role text not null check (actor_role in ('customer','partner','admin','system')),
  event_type text not null,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists booking_events_booking_created_idx
  on public.booking_events(booking_id, created_at);

create table if not exists public.support_tickets (
  id uuid primary key default gen_random_uuid(),
  requester_user_id uuid not null references auth.users(id) on delete cascade,
  requester_role text not null check (requester_role in ('customer','partner','admin')),
  subject text not null check (char_length(btrim(subject)) between 3 and 160),
  description text not null check (char_length(btrim(description)) between 5 and 5000),
  booking_id uuid references public.bookings(id) on delete set null,
  status text not null default 'open'
    check (status in ('open','in_progress','waiting_for_customer','resolved','closed')),
  priority text not null default 'normal'
    check (priority in ('low','normal','high','urgent')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists support_tickets_requester_created_idx
  on public.support_tickets(requester_user_id, created_at desc);

create table if not exists public.app_feedback (
  id uuid primary key default gen_random_uuid(),
  reporter_user_id uuid not null references auth.users(id) on delete cascade,
  reporter_role text not null check (reporter_role in ('customer','partner','admin')),
  app_version text not null default '',
  feature_area text not null default '',
  feedback_type text not null default 'usability'
    check (feedback_type in ('bug','error','usability','performance')),
  details text not null check (char_length(btrim(details)) between 5 and 5000),
  status text not null default 'received'
    check (status in ('received','triaged','in_progress','fixed','closed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists app_feedback_created_idx on public.app_feedback(status, created_at desc);

create table if not exists public.admin_audit_log (
  id bigint generated always as identity primary key,
  actor_user_id uuid references auth.users(id) on delete set null,
  action text not null,
  target_type text not null,
  target_id text,
  before_state jsonb not null default '{}'::jsonb,
  after_state jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists admin_audit_log_created_idx on public.admin_audit_log(created_at desc);

-- Explicit grants are required for newly created public-schema tables on current Supabase projects.
revoke all on public.service_categories, public.service_areas, public.partner_profiles,
  public.partner_service_categories, public.partner_service_areas, public.customer_addresses,
  public.bookings, public.booking_events, public.support_tickets, public.app_feedback,
  public.admin_audit_log from anon, authenticated;

grant select, insert, update, delete on public.service_categories, public.service_areas to authenticated;
grant select, insert on public.partner_profiles to authenticated;
grant update (display_name, city, state, availability_status, pet_care_opt_in, vehicle_type, updated_at) on public.partner_profiles to authenticated;
grant select, insert, delete on public.partner_service_categories, public.partner_service_areas to authenticated;
grant select, insert, update, delete on public.customer_addresses to authenticated;
grant select, insert on public.bookings to authenticated;
grant select on public.booking_events to authenticated;
grant select, insert on public.support_tickets, public.app_feedback to authenticated;
grant update (status, priority, updated_at) on public.support_tickets to authenticated;
grant update (status, updated_at) on public.app_feedback to authenticated;
grant select on public.admin_audit_log to authenticated;
grant usage, select on sequence public.bookings_booking_number_seq to authenticated;
grant all on public.service_categories, public.service_areas, public.partner_profiles,
  public.partner_service_categories, public.partner_service_areas, public.customer_addresses,
  public.bookings, public.booking_events, public.support_tickets, public.app_feedback,
  public.admin_audit_log to service_role;

alter table public.service_categories enable row level security;
alter table public.service_areas enable row level security;
alter table public.partner_profiles enable row level security;
alter table public.partner_service_categories enable row level security;
alter table public.partner_service_areas enable row level security;
alter table public.customer_addresses enable row level security;
alter table public.bookings enable row level security;
alter table public.booking_events enable row level security;
alter table public.support_tickets enable row level security;
alter table public.app_feedback enable row level security;
alter table public.admin_audit_log enable row level security;

create policy "Authenticated users read active service categories"
on public.service_categories for select to authenticated
using (activation_status = 'active' or (select public.taskbuddy_app_role()) = 'admin');
create policy "Admins manage service categories"
on public.service_categories for all to authenticated
using ((select public.taskbuddy_app_role()) = 'admin')
with check ((select public.taskbuddy_app_role()) = 'admin');

create policy "Authenticated users read active service areas"
on public.service_areas for select to authenticated
using (activation_status = 'active' or (select public.taskbuddy_app_role()) = 'admin');
create policy "Admins manage service areas"
on public.service_areas for all to authenticated
using ((select public.taskbuddy_app_role()) = 'admin')
with check ((select public.taskbuddy_app_role()) = 'admin');

create policy "Partners read own partner profile"
on public.partner_profiles for select to authenticated
using (user_id = (select auth.uid()) and (select public.taskbuddy_app_role()) = 'partner');
create policy "Partners create own partner profile"
on public.partner_profiles for insert to authenticated
with check (user_id = (select auth.uid()) and (select public.taskbuddy_app_role()) = 'partner' and onboarding_status = 'draft' and availability_status = 'offline');
create policy "Partners update own nonapproval profile fields"
on public.partner_profiles for update to authenticated
using (user_id = (select auth.uid()) and (select public.taskbuddy_app_role()) = 'partner')
with check (user_id = (select auth.uid()) and (select public.taskbuddy_app_role()) = 'partner');
create policy "Admins read partner profiles"
on public.partner_profiles for select to authenticated
using ((select public.taskbuddy_app_role()) = 'admin');
create policy "Admins update partner profiles"
on public.partner_profiles for update to authenticated
using ((select public.taskbuddy_app_role()) = 'admin')
with check ((select public.taskbuddy_app_role()) = 'admin');

create policy "Partners read own service categories"
on public.partner_service_categories for select to authenticated
using (partner_user_id = (select auth.uid()) and (select public.taskbuddy_app_role()) = 'partner');
create policy "Partners select own service categories"
on public.partner_service_categories for insert to authenticated
with check (partner_user_id = (select auth.uid()) and (select public.taskbuddy_app_role()) = 'partner' and exists (select 1 from public.service_categories c where c.id = service_category_id and c.activation_status = 'active'));
create policy "Partners remove own service categories"
on public.partner_service_categories for delete to authenticated
using (partner_user_id = (select auth.uid()) and (select public.taskbuddy_app_role()) = 'partner');
create policy "Admins read partner service categories"
on public.partner_service_categories for select to authenticated
using ((select public.taskbuddy_app_role()) = 'admin');

create policy "Partners read own service areas"
on public.partner_service_areas for select to authenticated
using (partner_user_id = (select auth.uid()) and (select public.taskbuddy_app_role()) = 'partner');
create policy "Partners add own service areas"
on public.partner_service_areas for insert to authenticated
with check (partner_user_id = (select auth.uid()) and (select public.taskbuddy_app_role()) = 'partner' and exists (select 1 from public.service_areas a where a.id = service_area_id and a.activation_status = 'active'));
create policy "Partners remove own service areas"
on public.partner_service_areas for delete to authenticated
using (partner_user_id = (select auth.uid()) and (select public.taskbuddy_app_role()) = 'partner');
create policy "Admins read partner service areas"
on public.partner_service_areas for select to authenticated
using ((select public.taskbuddy_app_role()) = 'admin');

create policy "Customers manage own addresses"
on public.customer_addresses for all to authenticated
using (customer_user_id = (select auth.uid()) and (select public.taskbuddy_app_role()) = 'customer')
with check (customer_user_id = (select auth.uid()) and (select public.taskbuddy_app_role()) = 'customer');
create policy "Admins read customer addresses"
on public.customer_addresses for select to authenticated
using ((select public.taskbuddy_app_role()) = 'admin');

create policy "Customers read own bookings"
on public.bookings for select to authenticated
using (customer_user_id = (select auth.uid()) and (select public.taskbuddy_app_role()) = 'customer');
create policy "Assigned partners read assigned bookings"
on public.bookings for select to authenticated
using (partner_user_id = (select auth.uid()) and (select public.taskbuddy_app_role()) = 'partner');
create policy "Admins read all bookings"
on public.bookings for select to authenticated
using ((select public.taskbuddy_app_role()) = 'admin');
create policy "Customers create own requested bookings in active coverage"
on public.bookings for insert to authenticated
with check (
  customer_user_id = (select auth.uid())
  and partner_user_id is null
  and booking_status = 'requested'
  and payment_status = 'pending'
  and advance_percent = 50
  and estimated_subtotal = 0 and platform_fee = 0 and gst_amount = 0 and estimated_total = 0
  and (select public.taskbuddy_app_role()) = 'customer'
  and exists (select 1 from public.service_categories c where c.id = service_category_id and c.activation_status = 'active')
  and exists (select 1 from public.service_areas a where a.id = service_area_id and a.activation_status = 'active')
);

create policy "Booking participants and admins read booking events"
on public.booking_events for select to authenticated
using (
  (select public.taskbuddy_app_role()) = 'admin'
  or exists (
    select 1 from public.bookings b
    where b.id = booking_id
      and (b.customer_user_id = (select auth.uid()) or b.partner_user_id = (select auth.uid()))
  )
);

create policy "Users read own support tickets"
on public.support_tickets for select to authenticated
using (requester_user_id = (select auth.uid()) and requester_role = (select public.taskbuddy_app_role()));
create policy "Users create own support tickets"
on public.support_tickets for insert to authenticated
with check (
  requester_user_id = (select auth.uid())
  and requester_role = (select public.taskbuddy_app_role())
  and requester_role in ('customer','partner')
);
create policy "Admins read support tickets"
on public.support_tickets for select to authenticated
using ((select public.taskbuddy_app_role()) = 'admin');
create policy "Admins update support tickets"
on public.support_tickets for update to authenticated
using ((select public.taskbuddy_app_role()) = 'admin')
with check ((select public.taskbuddy_app_role()) = 'admin');

create policy "Users read own app feedback"
on public.app_feedback for select to authenticated
using (reporter_user_id = (select auth.uid()) and reporter_role = (select public.taskbuddy_app_role()));
create policy "Users submit own app feedback"
on public.app_feedback for insert to authenticated
with check (
  reporter_user_id = (select auth.uid())
  and reporter_role = (select public.taskbuddy_app_role())
  and reporter_role in ('customer','partner')
);
create policy "Admins read app feedback"
on public.app_feedback for select to authenticated
using ((select public.taskbuddy_app_role()) = 'admin');
create policy "Admins update app feedback"
on public.app_feedback for update to authenticated
using ((select public.taskbuddy_app_role()) = 'admin')
with check ((select public.taskbuddy_app_role()) = 'admin');

create policy "Admins read audit log"
on public.admin_audit_log for select to authenticated
using ((select public.taskbuddy_app_role()) = 'admin');

comment on table public.bookings is 'Core booking records. Client roles may create Customer requests and read only participant records; status, assignment, and financial transitions are server-controlled.';
comment on table public.partner_kyc_review_cases is 'KYC review metadata only; never store raw Aadhaar/PAN images or full document numbers.';
comment on table public.admin_audit_log is 'Append-only administrative audit records; clients have read-only access and only service-role workflows may write.';
