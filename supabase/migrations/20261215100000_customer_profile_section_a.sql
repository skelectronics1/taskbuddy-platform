-- Section A: Customer profile and address completion.
-- Additive only: preserves existing customer, address and booking records.
begin;

alter table public.customer_profiles
  add column if not exists gender text;

alter table public.customer_profiles
  drop constraint if exists customer_profiles_gender_allowed_check;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.customer_profiles'::regclass
      and contype='c'
      and pg_get_constraintdef(oid) ilike '%gender%'
  ) then
    alter table public.customer_profiles
      add constraint customer_profiles_gender_allowed_check
      check (gender is null or gender in ('male','female','other','prefer_not_to_say')) not valid;
  end if;
end $$;

alter table public.customer_addresses
  add column if not exists apartment_building text not null default '',
  add column if not exists flat_house_number text not null default '',
  add column if not exists floor text not null default '',
  add column if not exists block_tower text not null default '',
  add column if not exists street_road text not null default '',
  add column if not exists landmark text not null default '',
  add column if not exists additional_instructions text not null default '';

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.customer_addresses'::regclass
      and conname = 'customer_addresses_label_allowed_check'
  ) then
    alter table public.customer_addresses
      add constraint customer_addresses_label_allowed_check
      check (lower(btrim(label)) in ('home','work','other')) not valid;
  end if;
end $$;



alter table public.customer_addresses
  drop constraint if exists customer_addresses_coordinates_pair_check;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.customer_addresses'::regclass
      and contype='c'
      and pg_get_constraintdef(oid) ilike '%latitude%'
      and pg_get_constraintdef(oid) ilike '%longitude%'
  ) then
    alter table public.customer_addresses
      add constraint customer_addresses_coordinates_pair_check
      check ((latitude is null and longitude is null) or
             (latitude between -90 and 90 and longitude between -180 and 180)) not valid;
  end if;
end $$;

create index if not exists bookings_customer_created_idx
  on public.bookings(customer_user_id, created_at desc);

alter table public.customer_profiles enable row level security;
alter table public.customer_addresses enable row level security;

grant select, insert, update on public.customer_profiles to authenticated;
grant select, insert, update, delete on public.customer_addresses to authenticated;

comment on column public.customer_profiles.gender is
  'Customer-selected gender; nullable for legacy profiles, required by new Customer signup flow.';
comment on table public.customer_addresses is
  'Optional saved Customer service addresses. Booking-time address snapshots remain authoritative for each booking.';


alter table public.taskbuddy_phone_otp_challenges
  drop constraint if exists taskbuddy_phone_otp_challenges_purpose_check;
alter table public.taskbuddy_phone_otp_challenges
  add constraint taskbuddy_phone_otp_challenges_purpose_check
  check (purpose in (
    'customer_signup','partner_signup','customer_login','partner_login',
    'customer_mobile_change_old','customer_mobile_change_new'
  ));

create or replace function public.create_taskbuddy_phone_otp_challenge(
  p_phone text,
  p_purpose text,
  p_request_id text,
  p_app_name text,
  p_otp_hash text,
  p_expires_at timestamptz
) returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $function$
declare
  v_id uuid;
begin
  if length(p_phone) <> 13
     or left(p_phone, 3) <> '+91'
     or substring(p_phone, 4, 1) not between '6' and '9'
     or translate(substring(p_phone, 5), '0123456789', '') <> ''
     or p_purpose not in (
       'customer_signup','partner_signup','customer_login','partner_login',
       'customer_mobile_change_old','customer_mobile_change_new'
     )
     or p_app_name not in ('customer','partner')
     or (p_app_name='customer' and p_purpose not in (
       'customer_signup','customer_login','customer_mobile_change_old','customer_mobile_change_new'
     ))
     or (p_app_name='partner' and p_purpose not in ('partner_signup','partner_login'))
     or length(p_request_id) not between 16 and 100
     or position(' ' in p_request_id) > 0
     or (p_app_name='customer' and left(p_request_id, 8) <> 'TB-CUST-')
     or (p_app_name='partner' and left(p_request_id, 8) <> 'TB-PART-')
     or length(p_otp_hash) <> 64
     or translate(lower(p_otp_hash), '0123456789abcdef', '') <> ''
     or p_expires_at <= clock_timestamp()
     or p_expires_at > clock_timestamp() + interval '6 minutes' then
    raise exception 'Invalid OTP challenge parameters';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(p_phone || ':' || p_purpose, 0));

  update public.taskbuddy_phone_otp_challenges
  set status='invalidated', invalidated_at=clock_timestamp()
  where phone_e164=p_phone and purpose=p_purpose and status in ('pending','active');

  insert into public.taskbuddy_phone_otp_challenges
    (phone_e164,purpose,otp_hash,expires_at,request_id,app_name,status,attempts,provider_status)
  values
    (p_phone,p_purpose,p_otp_hash,p_expires_at,p_request_id,p_app_name,'pending',0,'pending')
  returning id into v_id;

  return v_id;
end;
$function$;


-- PostgreSQL combines permissive policies with OR. The phone-verification
-- requirements must be restrictive so they AND with the own-profile policies.
drop policy if exists "Verified phone required to create customer profile" on public.customer_profiles;
create policy "Verified phone required to create customer profile"
  on public.customer_profiles as restrictive
  for insert to authenticated
  with check (private.customer_has_verified_phone());

drop policy if exists "Verified phone required to update customer profile" on public.customer_profiles;
create policy "Verified phone required to update customer profile"
  on public.customer_profiles as restrictive
  for update to authenticated
  using (private.customer_has_verified_phone())
  with check (private.customer_has_verified_phone());

commit;
