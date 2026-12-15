\set ON_ERROR_STOP on

do $$
declare v_old_id uuid; v_new_id uuid; v_partner_id uuid;
begin
  v_old_id := public.create_taskbuddy_phone_otp_challenge(
    '+919876543210','customer_mobile_change_old','TB-CUST-test-mobile-change-001',
    'customer',repeat('a',64),clock_timestamp()+interval '5 minutes'
  );
  v_new_id := public.create_taskbuddy_phone_otp_challenge(
    '+919123456789','customer_mobile_change_new','TB-CUST-test-mobile-change-001',
    'customer',repeat('b',64),clock_timestamp()+interval '5 minutes'
  );
  v_partner_id := public.create_taskbuddy_phone_otp_challenge(
    '+918765432109','partner_login','TB-PART-test-partner-login-001',
    'partner',repeat('c',64),clock_timestamp()+interval '5 minutes'
  );
  if v_old_id is null or v_new_id is null or v_partner_id is null then
    raise exception 'Customer mobile-change and existing Partner OTP challenges must be created';
  end if;
  if not exists (
    select 1 from public.taskbuddy_phone_otp_challenges
    where id=v_old_id and purpose='customer_mobile_change_old' and app_name='customer'
  ) then raise exception 'Customer old-number OTP challenge binding is incorrect'; end if;
  if not exists (
    select 1 from public.taskbuddy_phone_otp_challenges
    where id=v_new_id and purpose='customer_mobile_change_new' and app_name='customer'
  ) then raise exception 'Customer new-number OTP challenge binding is incorrect'; end if;
  if not exists (
    select 1 from public.taskbuddy_phone_otp_challenges
    where id=v_partner_id and purpose='partner_login' and app_name='partner'
  ) then raise exception 'Partner login OTP challenge compatibility was broken'; end if;
end $$;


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
  if not exists (
    select 1 from pg_constraint
    where conrelid='public.taskbuddy_phone_otp_challenges'::regclass
      and conname='taskbuddy_phone_otp_challenges_purpose_check'
      and pg_get_constraintdef(oid) like '%customer_mobile_change_old%'
      and pg_get_constraintdef(oid) like '%customer_mobile_change_new%'
  ) then raise exception 'OTP purpose constraint does not allow both Customer mobile-change stages'; end if;
  if not exists (
    select 1 from pg_policies
    where schemaname='public' and tablename='customer_profiles'
      and policyname='Verified phone required to create customer profile'
      and permissive='RESTRICTIVE'
  ) then raise exception 'Customer profile INSERT verified-phone guard must be RESTRICTIVE'; end if;
  if not exists (
    select 1 from pg_policies
    where schemaname='public' and tablename='customer_profiles'
      and policyname='Verified phone required to update customer profile'
      and permissive='RESTRICTIVE'
  ) then raise exception 'Customer profile UPDATE verified-phone guard must be RESTRICTIVE'; end if;

  if not exists (
    select 1 from pg_policies
    where schemaname='public' and tablename='customer_profiles'
      and policyname='Customers can create their own profile' and permissive='PERMISSIVE'
  ) then raise exception 'Customer own-profile INSERT policy was not preserved'; end if;
  if not exists (
    select 1 from pg_policies
    where schemaname='public' and tablename='customer_profiles'
      and policyname='Customers can update their own profile' and permissive='PERMISSIVE'
  ) then raise exception 'Customer own-profile UPDATE policy was not preserved'; end if;
  if not has_column_privilege('authenticated','public.customer_profiles','gender','UPDATE') then raise exception 'authenticated cannot update customer gender'; end if;
  if not has_column_privilege('authenticated','public.customer_addresses','apartment_building','UPDATE') then raise exception 'authenticated cannot update structured addresses'; end if;
  if not exists (select 1 from pg_indexes where schemaname='public' and indexname='bookings_customer_created_idx') then raise exception 'Customer booking history index missing'; end if;

  if not exists (select 1 from information_schema.columns where table_schema='public' and table_name='customer_profiles' and column_name='preferred_language') then raise exception 'Customer preferred language column missing'; end if;
  if not (select relrowsecurity from pg_class where oid='public.customer_account_deletion_requests'::regclass) then raise exception 'Customer deletion requests RLS is disabled'; end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='customer_account_deletion_requests' and policyname='Customers request own account deletion' and cmd='INSERT') then raise exception 'Customer deletion request INSERT policy missing'; end if;
  if has_table_privilege('authenticated','public.customer_account_deletion_requests','UPDATE') then raise exception 'Customers must not update or approve their own deletion requests'; end if;
  if not has_table_privilege('authenticated','public.customer_account_deletion_requests','INSERT') then raise exception 'Customers cannot submit deletion requests'; end if;
  if not has_column_privilege('authenticated','public.taskbuddy_notifications','read_at','UPDATE') then raise exception 'Customers cannot mark notifications read'; end if;
  if has_column_privilege('authenticated','public.taskbuddy_notifications','title','UPDATE') then raise exception 'Customers must not edit notification content'; end if;
  if has_table_privilege('anon','public.taskbuddy_notifications','SELECT') then raise exception 'Anonymous users must not read notifications'; end if;
  if has_table_privilege('anon','public.customer_account_deletion_requests','INSERT') then raise exception 'Anonymous users must not submit deletion requests'; end if;
  if not exists (select 1 from pg_trigger where tgname='taskbuddy_customer_booking_notifications' and not tgisinternal) then raise exception 'Customer booking notification trigger missing'; end if;
  if not exists (select 1 from pg_trigger where tgname='taskbuddy_customer_payment_notifications' and not tgisinternal) then raise exception 'Customer payment notification trigger missing'; end if;
  if not exists (select 1 from pg_trigger where tgname='taskbuddy_customer_support_reply_notifications' and not tgisinternal) then raise exception 'Customer support reply notification trigger missing'; end if;
  if has_function_privilege('anon','public.taskbuddy_notify_customer_booking_event()','EXECUTE') then raise exception 'Anonymous RPC execution must be revoked from booking notification trigger'; end if;
  if has_function_privilege('authenticated','public.taskbuddy_notify_customer_booking_event()','EXECUTE') then raise exception 'Authenticated RPC execution must be revoked from booking notification trigger'; end if;
  if has_function_privilege('anon','public.taskbuddy_notify_customer_payment_event()','EXECUTE') then raise exception 'Anonymous RPC execution must be revoked from payment notification trigger'; end if;
  if has_function_privilege('authenticated','public.taskbuddy_notify_customer_payment_event()','EXECUTE') then raise exception 'Authenticated RPC execution must be revoked from payment notification trigger'; end if;
  if has_function_privilege('anon','public.taskbuddy_notify_customer_support_reply()','EXECUTE') then raise exception 'Anonymous RPC execution must be revoked from support notification trigger'; end if;
  if has_function_privilege('authenticated','public.taskbuddy_notify_customer_support_reply()','EXECUTE') then raise exception 'Authenticated RPC execution must be revoked from support notification trigger'; end if;
  if has_column_privilege('authenticated','public.taskbuddy_notifications','title','UPDATE') then raise exception 'Customers must not edit notification content'; end if;
end $$;

insert into auth.users(id) values ('10000000-0000-4000-8000-000000000001'),('10000000-0000-4000-8000-000000000002');
insert into public.customer_profiles(user_id,first_name,last_name,date_of_birth,gender)
values ('10000000-0000-4000-8000-000000000001','Test','Customer','1990-01-01','prefer_not_to_say');

do $$
declare
  v_booking uuid;
  v_ticket uuid;
  v_count integer;
begin
  insert into public.bookings(customer_user_id,booking_status)
  values ('10000000-0000-4000-8000-000000000001','requested')
  returning id into v_booking;

  insert into public.taskbuddy_payment_orders(booking_id,customer_user_id,amount,currency,status)
  values (v_booking,'10000000-0000-4000-8000-000000000001',50,'INR','paid');

  insert into public.support_tickets(requester_user_id,requester_role,subject,description,status,priority)
  values ('10000000-0000-4000-8000-000000000001','customer','Notification test','Test customer support notification','open','normal')
  returning id into v_ticket;

  insert into public.support_ticket_messages(ticket_id,sender_user_id,sender_role,message)
  values (v_ticket,'10000000-0000-4000-8000-000000000002','admin','TaskBuddy Support replied.');

  select count(*) into v_count from public.taskbuddy_notifications
  where recipient_user_id='10000000-0000-4000-8000-000000000001'
    and recipient_role='customer' and category='booking';
  if v_count<>1 then raise exception 'Booking creation did not enqueue a Customer in-app notification'; end if;

  select count(*) into v_count from public.taskbuddy_notifications
  where recipient_user_id='10000000-0000-4000-8000-000000000001'
    and recipient_role='customer' and category='payment';
  if v_count<>1 then raise exception 'Payment status did not enqueue a Customer in-app notification'; end if;

  select count(*) into v_count from public.taskbuddy_notifications
  where recipient_user_id='10000000-0000-4000-8000-000000000001'
    and recipient_role='customer' and category='support';
  if v_count<>1 then raise exception 'Admin support reply did not enqueue a Customer in-app notification'; end if;
end $$;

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
    values ('10000000-0000-4000-8000-000000000002','Bad','Gender','1990-01-01','invalid');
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
