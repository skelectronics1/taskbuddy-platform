\set ON_ERROR_STOP on
do $$
declare
  required_columns text[] := array[
    'apartment_building','flat_house_number','floor','block_tower',
    'street_road','landmark','additional_instructions','latitude','longitude'
  ];
  missing text[];
  c text;
begin
  select array_agg(x) into missing
  from unnest(required_columns) x
  where not exists (
    select 1 from information_schema.columns
    where table_schema='public' and table_name='customer_addresses' and column_name=x
  );
  if missing is not null then raise exception 'Missing customer address columns: %', missing; end if;
  if not exists (select 1 from information_schema.columns where table_schema='public' and table_name='customer_profiles' and column_name='gender') then
    raise exception 'customer_profiles.gender is missing';
  end if;
  if not (select relrowsecurity from pg_class where oid='public.customer_profiles'::regclass) then raise exception 'customer_profiles RLS is disabled'; end if;
  if not (select relrowsecurity from pg_class where oid='public.customer_addresses'::regclass) then raise exception 'customer_addresses RLS is disabled'; end if;
  if not has_column_privilege('authenticated','public.customer_profiles','gender','UPDATE') then raise exception 'authenticated cannot update customer gender'; end if;
  if not has_column_privilege('authenticated','public.customer_addresses','apartment_building','UPDATE') then raise exception 'authenticated cannot update structured addresses'; end if;
  if not exists (select 1 from pg_indexes where schemaname='public' and indexname='bookings_customer_created_idx') then raise exception 'Customer booking history index missing'; end if;
end $$;

insert into auth.users(id) values ('10000000-0000-4000-8000-000000000001'),('10000000-0000-4000-8000-000000000002');
insert into public.customer_profiles(user_id,first_name,last_name,date_of_birth,gender)
values ('10000000-0000-4000-8000-000000000001','Test','Customer','1990-01-01','prefer_not_to_say');

insert into public.customer_addresses(
 customer_user_id,label,address_text,locality,city,state,postal_code,
 apartment_building,flat_house_number,floor,block_tower,street_road,landmark,
 additional_instructions,latitude,longitude
) values (
 '10000000-0000-4000-8000-000000000001','Home','Flat 4, Test Road','Test Area','Patna','Bihar','800001',
 'Test Apartments','Flat 4','2','B','Test Road','Near Test Market','Call on arrival',25.5941,85.1376
);

do $$
begin
  begin
    insert into public.customer_profiles(user_id,first_name,last_name,date_of_birth,gender)
    values ('10000000-0000-4000-8000-000000000001','Bad','Gender','1990-01-01','invalid');
    raise exception 'Invalid gender unexpectedly accepted';
  exception when check_violation then null;
  end;
  begin
    insert into public.customer_addresses(customer_user_id,label,address_text,city,state)
    values ('10000000-0000-4000-8000-000000000001','Office','Test','Patna','Bihar');
    raise exception 'Invalid address label unexpectedly accepted';
  exception when check_violation then null;
  end;
end $$;
