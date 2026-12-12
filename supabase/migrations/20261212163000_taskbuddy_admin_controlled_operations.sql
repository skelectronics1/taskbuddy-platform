-- TaskBuddy Founder-controlled app features, Partner offers and booking lifecycle.
create table if not exists public.taskbuddy_feature_controls (
 feature_key text primary key, display_name text not null, description text not null default '',
 enabled boolean not null default false, category text not null default 'platform',
 is_locked boolean not null default false, updated_by uuid null, updated_at timestamptz not null default now(),
 constraint taskbuddy_feature_controls_key_check check(feature_key ~ '^[a-z][a-z0-9_]{1,63}$')
);
alter table public.taskbuddy_feature_controls enable row level security;
drop policy if exists "Authenticated users read feature controls" on public.taskbuddy_feature_controls;
create policy "Authenticated users read feature controls" on public.taskbuddy_feature_controls for select to authenticated using(true);
drop policy if exists "Admins manage feature controls" on public.taskbuddy_feature_controls;
create policy "Admins manage feature controls" on public.taskbuddy_feature_controls for all to authenticated
using((select public.taskbuddy_app_role())='admin') with check((select public.taskbuddy_app_role())='admin');
grant select,insert,update,delete on public.taskbuddy_feature_controls to authenticated;

create table if not exists public.taskbuddy_feature_control_audit (
 id uuid primary key default gen_random_uuid(), feature_key text not null, old_enabled boolean not null,
 new_enabled boolean not null, actor_user_id uuid not null, note text not null default '', created_at timestamptz not null default now()
);
alter table public.taskbuddy_feature_control_audit enable row level security;
drop policy if exists "Admins read feature control audit" on public.taskbuddy_feature_control_audit;
create policy "Admins read feature control audit" on public.taskbuddy_feature_control_audit for select to authenticated
using((select public.taskbuddy_app_role())='admin');
drop policy if exists "Admins create feature control audit" on public.taskbuddy_feature_control_audit;
create policy "Admins create feature control audit" on public.taskbuddy_feature_control_audit for insert to authenticated
with check((select public.taskbuddy_app_role())='admin' and actor_user_id=(select auth.uid()));
grant select,insert on public.taskbuddy_feature_control_audit to authenticated;

insert into public.taskbuddy_feature_controls(feature_key,display_name,description,enabled,category,is_locked) values
('customer_app','Customer App','Customer account, profile and booking interface.',true,'apps',false),
('partner_app','Partner App','Partner onboarding and work interface.',true,'apps',false),
('admin_app','Founder Admin','Private Founder/Admin workspace.',true,'apps',true),
('booking_requests','Booking Requests','Allow eligible Customers to submit new service requests; global and area booking controls also apply.',true,'operations',false),
('partner_matching','Partner Matching','Allow eligible verified Partners to receive matching booking requests.',true,'operations',false),
('booking_status_updates','Booking Status Updates','Allow booking lifecycle status changes and customer updates.',true,'operations',false),
('customer_support','Customer Support','Customer support ticket creation and Admin handling.',true,'operations',false),
('customer_feedback','Customer Feedback','Customer feedback and issue reporting.',true,'operations',false),
('live_location_tracking','Live Location Tracking','Location sharing and live map tracking. Requires approved Maps provider and consent.',false,'integrations',false),
('maps_provider','Maps Provider','Map tiles, geocoding and route services. API credentials are not configured.',false,'integrations',false),
('cashfree_payments','Cashfree Payments','Cashfree gateway. Keep disabled until Sandbox and production checks pass.',false,'integrations',false),
('partner_kyc_provider','Partner KYC Provider','External Partner identity verification. Keep disabled until provider contract and credentials are validated.',false,'integrations',false),
('saarthi_ai','SAARTHI AI','AI assistant and automated business actions. Keep disabled until API key, guardrails and approval routing are tested.',false,'integrations',false),
('push_notifications','Push Notifications','Native push notification provider and delivery pipeline.',false,'integrations',false),
('customer_cancellation','Customer Cancellation','Customer cancellation flow, subject to policy and Admin review where needed.',true,'operations',false),
('partner_availability','Partner Availability','Partner online/offline availability controls.',true,'operations',false),
('partner_job_acceptance','Partner Job Acceptance','Partner accept/reject controls for matching requests.',true,'operations',false)
on conflict(feature_key) do update set display_name=excluded.display_name,description=excluded.description,category=excluded.category,is_locked=excluded.is_locked,updated_at=now();

create table if not exists public.booking_partner_offers (
 id uuid primary key default gen_random_uuid(), booking_id uuid not null references public.bookings(id) on delete cascade,
 partner_user_id uuid not null references public.partner_profiles(user_id) on delete cascade,
 offer_status text not null default 'pending' check(offer_status in ('pending','accepted','rejected','expired','withdrawn')),
 offered_at timestamptz not null default now(), expires_at timestamptz not null default(now()+interval '3 minutes'),
 responded_at timestamptz null, unique(booking_id,partner_user_id)
);
create index if not exists booking_partner_offers_partner_status_idx on public.booking_partner_offers(partner_user_id,offer_status,expires_at);
create index if not exists booking_partner_offers_booking_status_idx on public.booking_partner_offers(booking_id,offer_status);
alter table public.booking_partner_offers enable row level security;
drop policy if exists "Partners read own booking offers" on public.booking_partner_offers;
create policy "Partners read own booking offers" on public.booking_partner_offers for select to authenticated
using(partner_user_id=(select auth.uid()) and (select public.taskbuddy_app_role())='partner');
drop policy if exists "Partners respond to own pending booking offers" on public.booking_partner_offers;
create policy "Partners respond to own pending booking offers" on public.booking_partner_offers for update to authenticated
using(partner_user_id=(select auth.uid()) and (select public.taskbuddy_app_role())='partner' and offer_status='pending' and expires_at>now())
with check(partner_user_id=(select auth.uid()) and (select public.taskbuddy_app_role())='partner' and offer_status in ('accepted','rejected'));
drop policy if exists "Admins manage booking offers" on public.booking_partner_offers;
create policy "Admins manage booking offers" on public.booking_partner_offers for all to authenticated
using((select public.taskbuddy_app_role())='admin') with check((select public.taskbuddy_app_role())='admin');
grant select,update,insert,delete on public.booking_partner_offers to authenticated;

create or replace function private.apply_partner_offer_response()
returns trigger language plpgsql security definer set search_path=''
as $$
declare v_booking record;
begin
 if new.offer_status is distinct from old.offer_status and new.offer_status='accepted' then
  if auth.uid() is distinct from new.partner_user_id and (select public.taskbuddy_app_role())<>'admin' then raise exception 'OFFER_FORBIDDEN'; end if;
  select id,partner_user_id,booking_status into v_booking from public.bookings where id=new.booking_id for update;
  if not found then raise exception 'BOOKING_NOT_FOUND'; end if;
  if v_booking.partner_user_id is not null or v_booking.booking_status not in ('requested','matching') then raise exception 'BOOKING_ALREADY_ASSIGNED'; end if;
  update public.bookings set partner_user_id=new.partner_user_id,booking_status='assigned',updated_at=now() where id=new.booking_id and partner_user_id is null;
  if not found then raise exception 'BOOKING_ALREADY_ASSIGNED'; end if;
  new.responded_at=now();
  update public.booking_partner_offers set offer_status='withdrawn',responded_at=now() where booking_id=new.booking_id and id<>new.id and offer_status='pending';
  insert into public.booking_events(booking_id,actor_user_id,actor_role,event_type,details)
  values(new.booking_id,new.partner_user_id,'partner','partner_accepted',jsonb_build_object('offer_id',new.id));
 elsif new.offer_status is distinct from old.offer_status then new.responded_at=now();
 end if;
 return new;
end; $$;
revoke all on function private.apply_partner_offer_response() from public,anon,authenticated;
drop trigger if exists trg_apply_partner_offer_response on public.booking_partner_offers;
create trigger trg_apply_partner_offer_response before update of offer_status on public.booking_partner_offers for each row execute function private.apply_partner_offer_response();

create or replace function private.enforce_taskbuddy_feature_switches()
returns trigger language plpgsql security definer set search_path=''
as $$
begin
 if not exists(select 1 from public.taskbuddy_feature_controls where feature_key='booking_requests' and enabled) then
  raise exception using errcode='23514',message='BOOKING_REQUESTS_DISABLED: Booking requests are currently disabled by Founder Admin.';
 end if;
 return new;
end; $$;
revoke all on function private.enforce_taskbuddy_feature_switches() from public,anon,authenticated;
drop trigger if exists trg_taskbuddy_booking_feature_switch on public.bookings;
create trigger trg_taskbuddy_booking_feature_switch before insert on public.bookings for each row execute function private.enforce_taskbuddy_feature_switches();

create or replace function private.enforce_partner_offer_feature_switches()
returns trigger language plpgsql security definer set search_path=''
as $$
begin
 if tg_op='INSERT' and not exists(select 1 from public.taskbuddy_feature_controls where feature_key='partner_matching' and enabled) then raise exception 'PARTNER_MATCHING_DISABLED'; end if;
 if tg_op='UPDATE' and new.offer_status='accepted' and not exists(select 1 from public.taskbuddy_feature_controls where feature_key='partner_job_acceptance' and enabled) then raise exception 'PARTNER_ACCEPTANCE_DISABLED'; end if;
 return new;
end; $$;
revoke all on function private.enforce_partner_offer_feature_switches() from public,anon,authenticated;
drop trigger if exists trg_partner_offer_feature_switch on public.booking_partner_offers;
create trigger trg_partner_offer_feature_switch before insert or update of offer_status on public.booking_partner_offers for each row execute function private.enforce_partner_offer_feature_switches();

create or replace function private.guard_booking_participant_updates()
returns trigger language plpgsql security definer set search_path=''
as $$
declare v_role text;
begin
 v_role=(select public.taskbuddy_app_role());
 if v_role='admin' then return new; end if;
 if v_role='partner' and old.partner_user_id=(select auth.uid()) then
  if new.customer_user_id is distinct from old.customer_user_id or new.partner_user_id is distinct from old.partner_user_id
   or new.service_category_id is distinct from old.service_category_id or new.service_area_id is distinct from old.service_area_id
   or new.customer_address_id is distinct from old.customer_address_id or new.task_description is distinct from old.task_description
   or new.requested_date is distinct from old.requested_date or new.requested_time is distinct from old.requested_time
   or new.address_snapshot is distinct from old.address_snapshot or new.scope_snapshot is distinct from old.scope_snapshot
   or new.estimated_subtotal is distinct from old.estimated_subtotal or new.platform_fee is distinct from old.platform_fee
   or new.gst_amount is distinct from old.gst_amount or new.estimated_total is distinct from old.estimated_total
   or new.payment_status is distinct from old.payment_status or new.advance_percent is distinct from old.advance_percent
   or new.cancellation_reason is distinct from old.cancellation_reason then raise exception 'Partner may only update the assigned booking workflow status'; end if;
  if not exists(select 1 from public.taskbuddy_feature_controls where feature_key='booking_status_updates' and enabled) then raise exception 'BOOKING_STATUS_UPDATES_DISABLED'; end if;
  if not ((old.booking_status='assigned' and new.booking_status='partner_en_route') or (old.booking_status='partner_en_route' and new.booking_status='in_progress') or (old.booking_status='in_progress' and new.booking_status='awaiting_customer_approval')) then raise exception 'Invalid Partner booking status transition'; end if;
  return new;
 end if;
 if v_role='customer' and old.customer_user_id=(select auth.uid()) then
  if new.customer_user_id is distinct from old.customer_user_id or new.partner_user_id is distinct from old.partner_user_id
   or new.service_category_id is distinct from old.service_category_id or new.service_area_id is distinct from old.service_area_id
   or new.customer_address_id is distinct from old.customer_address_id or new.task_description is distinct from old.task_description
   or new.requested_date is distinct from old.requested_date or new.requested_time is distinct from old.requested_time
   or new.address_snapshot is distinct from old.address_snapshot or new.scope_snapshot is distinct from old.scope_snapshot
   or new.estimated_subtotal is distinct from old.estimated_subtotal or new.platform_fee is distinct from old.platform_fee
   or new.gst_amount is distinct from old.gst_amount or new.estimated_total is distinct from old.estimated_total
   or new.payment_status is distinct from old.payment_status or new.advance_percent is distinct from old.advance_percent then raise exception 'Customer may only cancel a booking'; end if;
  if old.booking_status not in ('requested','matching','assigned') or new.booking_status<>'cancelled' or length(btrim(coalesce(new.cancellation_reason,'')))<3 then raise exception 'Customer cancellation is not available at this booking stage or reason is missing'; end if;
  if not exists(select 1 from public.taskbuddy_feature_controls where feature_key='customer_cancellation' and enabled) then raise exception 'CUSTOMER_CANCELLATION_DISABLED'; end if;
  return new;
 end if;
 raise exception 'Booking update is not permitted for this account';
end; $$;
revoke all on function private.guard_booking_participant_updates() from public,anon,authenticated;
drop trigger if exists trg_guard_booking_participant_updates on public.bookings;
create trigger trg_guard_booking_participant_updates before update on public.bookings for each row execute function private.guard_booking_participant_updates();

drop policy if exists "Booking participants and admins read bookings" on public.bookings;
drop policy if exists "Booking participants admins and offered partners read bookings" on public.bookings;
create policy "Booking participants admins and offered partners read bookings" on public.bookings for select to authenticated using(
 (customer_user_id=(select auth.uid()) and (select public.taskbuddy_app_role())='customer')
 or (partner_user_id=(select auth.uid()) and (select public.taskbuddy_app_role())='partner')
 or (select public.taskbuddy_app_role())='admin'
 or ((select public.taskbuddy_app_role())='partner' and exists(select 1 from public.booking_partner_offers o where o.booking_id=bookings.id and o.partner_user_id=(select auth.uid()) and o.offer_status='pending' and o.expires_at>now()))
);
drop policy if exists "Admins manage booking records" on public.bookings;
create policy "Admins manage booking records" on public.bookings for all to authenticated using((select public.taskbuddy_app_role())='admin') with check((select public.taskbuddy_app_role())='admin');
drop policy if exists "Partners update assigned booking workflow" on public.bookings;
create policy "Partners update assigned booking workflow" on public.bookings for update to authenticated using(partner_user_id=(select auth.uid()) and (select public.taskbuddy_app_role())='partner') with check(partner_user_id=(select auth.uid()) and (select public.taskbuddy_app_role())='partner');
drop policy if exists "Customers cancel own bookings" on public.bookings;
create policy "Customers cancel own bookings" on public.bookings for update to authenticated using(customer_user_id=(select auth.uid()) and (select public.taskbuddy_app_role())='customer') with check(customer_user_id=(select auth.uid()) and (select public.taskbuddy_app_role())='customer');
grant update on public.bookings to authenticated;

create or replace function public.guard_partner_profile_activation_changes()
returns trigger language plpgsql set search_path=''
as $$
begin
 if (select public.taskbuddy_app_role())='partner' then
  if new.onboarding_status is distinct from old.onboarding_status then raise exception 'Partner cannot change onboarding activation status'; end if;
  if new.availability_status is distinct from old.availability_status then
   if old.onboarding_status<>'verified' then raise exception 'Partner activation is required before going available'; end if;
   if not exists(select 1 from public.taskbuddy_feature_controls where feature_key='partner_availability' and enabled) then raise exception 'PARTNER_AVAILABILITY_DISABLED'; end if;
   if new.availability_status not in ('available','offline') then raise exception 'Invalid Partner availability status'; end if;
  end if;
 end if;
 return new;
end; $$;
drop policy if exists "Admins manage partner profiles" on public.partner_profiles;
create policy "Admins manage partner profiles" on public.partner_profiles for all to authenticated using((select public.taskbuddy_app_role())='admin') with check((select public.taskbuddy_app_role())='admin');
drop policy if exists "Customers read assigned Partner profiles" on public.partner_profiles;
create policy "Customers read assigned Partner profiles" on public.partner_profiles for select to authenticated using((select public.taskbuddy_app_role())='customer' and exists(select 1 from public.bookings b where b.partner_user_id=partner_profiles.user_id and b.customer_user_id=(select auth.uid())));
grant update on public.partner_profiles to authenticated;

create or replace function private.enforce_taskbuddy_customer_partner_feature_flags()
returns trigger language plpgsql security definer set search_path=''
as $$
declare v_key text;
begin
 if tg_table_name='support_tickets' then v_key='customer_support'; elsif tg_table_name='app_feedback' then v_key='customer_feedback'; else return new; end if;
 if not exists(select 1 from public.taskbuddy_feature_controls where feature_key=v_key and enabled) then raise exception using errcode='23514',message='FEATURE_DISABLED: This feature is temporarily disabled by Founder Admin.'; end if;
 return new;
end; $$;
revoke all on function private.enforce_taskbuddy_customer_partner_feature_flags() from public,anon,authenticated;
drop trigger if exists trg_support_ticket_feature_flag on public.support_tickets;
create trigger trg_support_ticket_feature_flag before insert on public.support_tickets for each row execute function private.enforce_taskbuddy_customer_partner_feature_flags();
drop trigger if exists trg_app_feedback_feature_flag on public.app_feedback;
create trigger trg_app_feedback_feature_flag before insert on public.app_feedback for each row execute function private.enforce_taskbuddy_customer_partner_feature_flags();

do $$ begin
 if exists(select 1 from pg_publication where pubname='supabase_realtime') then
  alter publication supabase_realtime add table public.taskbuddy_feature_controls;
  alter publication supabase_realtime add table public.taskbuddy_feature_control_audit;
  alter publication supabase_realtime add table public.booking_partner_offers;
 end if;
exception when duplicate_object then null; end $$;

drop policy if exists "Admins create booking event audit" on public.booking_events;
create policy "Admins create booking event audit" on public.booking_events
for insert to authenticated with check((select public.taskbuddy_app_role())='admin' and actor_user_id=(select auth.uid()) and actor_role='admin');
grant insert on public.booking_events to authenticated;

-- Completion OTP is stored as a hash and is never readable by Customer/Partner clients.
insert into public.taskbuddy_feature_controls(feature_key,display_name,description,enabled,category,is_locked)
values('booking_completion_otp','Booking Completion OTP','Require a one-time Customer code before a Partner can mark a booking completed.',true,'operations',false)
on conflict(feature_key) do nothing;
create table if not exists public.booking_completion_challenges (
 id uuid primary key default gen_random_uuid(), booking_id uuid not null references public.bookings(id) on delete cascade,
 customer_user_id uuid not null references auth.users(id) on delete cascade,
 partner_user_id uuid not null references auth.users(id) on delete cascade,
 code_hash text not null, attempts integer not null default 0 check(attempts>=0 and attempts<=5),
 expires_at timestamptz not null default(now()+interval '10 minutes'), consumed_at timestamptz null, created_at timestamptz not null default now()
);
create index if not exists booking_completion_challenges_active_idx on public.booking_completion_challenges(booking_id,created_at desc) where consumed_at is null;
alter table public.booking_completion_challenges enable row level security;
revoke all on public.booking_completion_challenges from anon,authenticated;

-- Final app-switch enforcement versions.
create or replace function private.enforce_taskbuddy_feature_switches()
returns trigger language plpgsql security definer set search_path=''
as $$
begin
 if not exists(select 1 from public.taskbuddy_feature_controls where feature_key='customer_app' and enabled) then raise exception 'CUSTOMER_APP_DISABLED'; end if;
 if not exists(select 1 from public.taskbuddy_feature_controls where feature_key='booking_requests' and enabled) then raise exception using errcode='23514',message='BOOKING_REQUESTS_DISABLED: Booking requests are currently disabled by Founder Admin.'; end if;
 return new;
end; $$;
create or replace function private.enforce_partner_offer_feature_switches()
returns trigger language plpgsql security definer set search_path=''
as $$
begin
 if not exists(select 1 from public.taskbuddy_feature_controls where feature_key='partner_app' and enabled) then raise exception 'PARTNER_APP_DISABLED'; end if;
 if tg_op='INSERT' and not exists(select 1 from public.taskbuddy_feature_controls where feature_key='partner_matching' and enabled) then raise exception 'PARTNER_MATCHING_DISABLED'; end if;
 if tg_op='UPDATE' and new.offer_status='accepted' and not exists(select 1 from public.taskbuddy_feature_controls where feature_key='partner_job_acceptance' and enabled) then raise exception 'PARTNER_ACCEPTANCE_DISABLED'; end if;
 return new;
end; $$;
create or replace function private.enforce_taskbuddy_customer_partner_feature_flags()
returns trigger language plpgsql security definer set search_path=''
as $$
declare v_key text; v_app text; v_role text;
begin
 if tg_table_name='support_tickets' then v_role=new.requester_role; v_key='customer_support';
 elsif tg_table_name='app_feedback' then v_role=new.reporter_role; v_key='customer_feedback';
 else return new; end if;
 if v_role='partner' then v_app='partner_app'; else v_app='customer_app'; end if;
 if not exists(select 1 from public.taskbuddy_feature_controls where feature_key=v_app and enabled) then raise exception 'APP_DISABLED: This app is disabled by Founder Admin.'; end if;
 if not exists(select 1 from public.taskbuddy_feature_controls where feature_key=v_key and enabled) then raise exception using errcode='23514',message='FEATURE_DISABLED: This feature is temporarily disabled by Founder Admin.'; end if;
 return new;
end; $$;

create or replace function private.guard_booking_participant_updates()
returns trigger language plpgsql security definer set search_path=''
as $$
declare v_role text;
begin
 if coalesce(auth.jwt()->>'role','')='service_role' then return new; end if;
 v_role=(select public.taskbuddy_app_role());
 if v_role='admin' then return new; end if;
 if v_role='partner' and old.partner_user_id=(select auth.uid()) then
  if not exists(select 1 from public.taskbuddy_feature_controls where feature_key='partner_app' and enabled) then raise exception 'PARTNER_APP_DISABLED'; end if;
  if new.customer_user_id is distinct from old.customer_user_id or new.partner_user_id is distinct from old.partner_user_id
   or new.service_category_id is distinct from old.service_category_id or new.service_area_id is distinct from old.service_area_id
   or new.customer_address_id is distinct from old.customer_address_id or new.task_description is distinct from old.task_description
   or new.requested_date is distinct from old.requested_date or new.requested_time is distinct from old.requested_time
   or new.address_snapshot is distinct from old.address_snapshot or new.scope_snapshot is distinct from old.scope_snapshot
   or new.estimated_subtotal is distinct from old.estimated_subtotal or new.platform_fee is distinct from old.platform_fee
   or new.gst_amount is distinct from old.gst_amount or new.estimated_total is distinct from old.estimated_total
   or new.payment_status is distinct from old.payment_status or new.advance_percent is distinct from old.advance_percent
   or new.cancellation_reason is distinct from old.cancellation_reason then raise exception 'Partner may only update the assigned booking workflow status'; end if;
  if not exists(select 1 from public.taskbuddy_feature_controls where feature_key='booking_status_updates' and enabled) then raise exception 'BOOKING_STATUS_UPDATES_DISABLED'; end if;
  if not ((old.booking_status='assigned' and new.booking_status='partner_en_route') or (old.booking_status='partner_en_route' and new.booking_status='in_progress') or (old.booking_status='in_progress' and new.booking_status='awaiting_customer_approval')) then raise exception 'Invalid Partner booking status transition'; end if;
  return new;
 end if;
 if v_role='customer' and old.customer_user_id=(select auth.uid()) then
  if not exists(select 1 from public.taskbuddy_feature_controls where feature_key='customer_app' and enabled) then raise exception 'CUSTOMER_APP_DISABLED'; end if;
  if new.customer_user_id is distinct from old.customer_user_id or new.partner_user_id is distinct from old.partner_user_id
   or new.service_category_id is distinct from old.service_category_id or new.service_area_id is distinct from old.service_area_id
   or new.customer_address_id is distinct from old.customer_address_id or new.task_description is distinct from old.task_description
   or new.requested_date is distinct from old.requested_date or new.requested_time is distinct from old.requested_time
   or new.address_snapshot is distinct from old.address_snapshot or new.scope_snapshot is distinct from old.scope_snapshot
   or new.estimated_subtotal is distinct from old.estimated_subtotal or new.platform_fee is distinct from old.platform_fee
   or new.gst_amount is distinct from old.gst_amount or new.estimated_total is distinct from old.estimated_total
   or new.payment_status is distinct from old.payment_status or new.advance_percent is distinct from old.advance_percent then raise exception 'Customer may only cancel a booking'; end if;
  if old.booking_status not in ('requested','matching','assigned') or new.booking_status<>'cancelled' or length(btrim(coalesce(new.cancellation_reason,'')))<3 then raise exception 'Customer cancellation is not available at this booking stage or reason is missing'; end if;
  if not exists(select 1 from public.taskbuddy_feature_controls where feature_key='customer_cancellation' and enabled) then raise exception 'CUSTOMER_CANCELLATION_DISABLED'; end if;
  return new;
 end if;
 raise exception 'Booking update is not permitted for this account';
end; $$;
create or replace function public.guard_partner_profile_activation_changes()
returns trigger language plpgsql set search_path=''
as $$
begin
 if (select public.taskbuddy_app_role())='partner' then
  if not exists(select 1 from public.taskbuddy_feature_controls where feature_key='partner_app' and enabled) then raise exception 'PARTNER_APP_DISABLED'; end if;
  if new.onboarding_status is distinct from old.onboarding_status then raise exception 'Partner cannot change onboarding activation status'; end if;
  if new.availability_status is distinct from old.availability_status then
   if old.onboarding_status<>'verified' then raise exception 'Partner activation is required before going available'; end if;
   if not exists(select 1 from public.taskbuddy_feature_controls where feature_key='partner_availability' and enabled) then raise exception 'PARTNER_AVAILABILITY_DISABLED'; end if;
   if new.availability_status not in ('available','offline') then raise exception 'Invalid Partner availability status'; end if;
  end if;
 end if;
 return new;
end; $$;

insert into public.taskbuddy_feature_controls(feature_key,display_name,description,enabled,category,is_locked) values
('saarthi_customer_assistant','SAARTHI Customer Assistant','Customer-side booking guidance and service help.',false,'ai_controls',false),
('saarthi_partner_assistant','SAARTHI Partner Assistant','Partner onboarding, job and safety guidance.',false,'ai_controls',false),
('saarthi_admin_manager','SAARTHI Admin Business Manager','Founder-only operational analysis and admin assistance.',false,'ai_controls',false),
('saarthi_booking_guidance','SAARTHI Booking Guidance','AI may help prepare booking details; cannot submit without Customer confirmation.',false,'ai_controls',false),
('saarthi_price_suggestions','SAARTHI Price Suggestions','AI may suggest prices for Admin review; cannot publish or change quotes itself.',false,'ai_controls',false),
('saarthi_support_drafts','SAARTHI Support Drafts','AI may draft support replies; Admin approval is required to send.',false,'ai_controls',false),
('saarthi_operational_insights','SAARTHI Operational Insights','AI may summarize live platform metrics available to its role.',false,'ai_controls',false),
('saarthi_auto_actions','SAARTHI Automated Actions','Automated high-impact actions. Keep OFF; Founder approval is mandatory.',false,'ai_controls',false),
('saarthi_founder_approval_required','SAARTHI Founder Approval Required','Mandatory approval for refunds, payouts, suspensions, KYC decisions, pricing changes and production actions.',true,'ai_controls',true),
('automatic_partner_dispatch','Automatic Partner Dispatch','Dispatch new eligible bookings to matching available Partners.',true,'operations',false),
('customer_live_updates','Customer Live Booking Updates','Realtime booking status updates in Customer App.',true,'operations',false),
('partner_live_updates','Partner Live Work Updates','Realtime job offer and booking updates in Partner App.',true,'operations',false),
('razorpay_payments','Razorpay Payments','Future online payment gateway; not configured.',false,'integrations',false),
('upi_gateway','UPI Gateway','Future direct UPI gateway integration; not configured.',false,'integrations',false)
on conflict(feature_key) do update set display_name=excluded.display_name,description=excluded.description,category=excluded.category,is_locked=excluded.is_locked,updated_at=now();

create or replace function public.admin_set_taskbuddy_feature_control(p_feature_key text,p_enabled boolean,p_note text)
returns jsonb language plpgsql set search_path=''
as $$
declare v_old boolean; v_locked boolean; v_name text;
begin
 if (select public.taskbuddy_app_role())<>'admin' then raise exception 'ADMIN_REQUIRED'; end if;
 if p_note is null or length(btrim(p_note))<3 then raise exception 'ADMIN_ACTION_NOTE_REQUIRED'; end if;
 select enabled,is_locked,display_name into v_old,v_locked,v_name from public.taskbuddy_feature_controls where feature_key=p_feature_key for update;
 if not found then raise exception 'FEATURE_NOT_FOUND'; end if;
 if v_locked then raise exception 'FEATURE_CONTROL_LOCKED'; end if;
 update public.taskbuddy_feature_controls set enabled=p_enabled,updated_by=(select auth.uid()),updated_at=now() where feature_key=p_feature_key;
 insert into public.taskbuddy_feature_control_audit(feature_key,old_enabled,new_enabled,actor_user_id,note)
 values(p_feature_key,v_old,p_enabled,(select auth.uid()),btrim(p_note));
 return jsonb_build_object('success',true,'feature_key',p_feature_key,'enabled',p_enabled,'display_name',v_name);
end; $$;
revoke all on function public.admin_set_taskbuddy_feature_control(text,boolean,text) from public,anon;
grant execute on function public.admin_set_taskbuddy_feature_control(text,boolean,text) to authenticated;
