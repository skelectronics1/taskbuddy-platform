-- Section A: Customer profile and address completion.
-- Additive only: preserves existing customer, address and booking records.
begin;

alter table public.customer_profiles
  add column if not exists gender text;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.customer_profiles'::regclass
      and conname = 'customer_profiles_gender_allowed_check'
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
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.customer_addresses'::regclass
      and conname = 'customer_addresses_coordinates_pair_check'
  ) then
    alter table public.customer_addresses
      add constraint customer_addresses_coordinates_pair_check
      check ((latitude is null and longitude is null) or
             (latitude between -90 and 90 and longitude between -180 and 180)) not valid;
  end if;
end $$;

create index if not exists bookings_customer_created_at_idx
  on public.bookings(customer_user_id, created_at desc);

alter table public.customer_profiles enable row level security;
alter table public.customer_addresses enable row level security;

grant select, insert, update on public.customer_profiles to authenticated;
grant select, insert, update, delete on public.customer_addresses to authenticated;

comment on column public.customer_profiles.gender is
  'Customer-selected gender; nullable for legacy profiles, required by new Customer signup flow.';
comment on table public.customer_addresses is
  'Optional saved Customer service addresses. Booking-time address snapshots remain authoritative for each booking.';

commit;
