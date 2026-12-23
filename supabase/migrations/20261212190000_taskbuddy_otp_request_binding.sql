alter table public.taskbuddy_phone_otp_challenges
  add column if not exists request_id text,
  add column if not exists app_name text,
  add column if not exists status text not null default 'active',
  add column if not exists consumed_at timestamptz,
  add column if not exists invalidated_at timestamptz;

update public.taskbuddy_phone_otp_challenges
set status = case when verified_at is not null then 'consumed'
                  when expires_at <= now() then 'expired' else 'active' end
where status = 'active';

alter table public.taskbuddy_phone_otp_challenges
  drop constraint if exists taskbuddy_phone_otp_challenges_status_check;
alter table public.taskbuddy_phone_otp_challenges
  add constraint taskbuddy_phone_otp_challenges_status_check
  check (status in ('pending','active','consumed','invalidated','expired','failed'));

create unique index if not exists taskbuddy_phone_otp_request_id_uidx
  on public.taskbuddy_phone_otp_challenges(request_id) where request_id is not null;
create index if not exists taskbuddy_phone_otp_latest_idx
  on public.taskbuddy_phone_otp_challenges(phone_e164,purpose,created_at desc);

create or replace function public.create_taskbuddy_phone_otp_challenge(
  p_phone text, p_purpose text, p_request_id text, p_app_name text,
  p_otp_hash text, p_expires_at timestamptz
) returns uuid language plpgsql security definer set search_path = public, pg_temp
as $$
declare v_id uuid;
begin
  if p_phone !~ ('^' || chr(92) || '+91[6-9][0-9]{9}$')
     or p_purpose not in ('customer_signup','partner_signup','customer_login','partner_login')
     or p_app_name not in ('customer','partner')
     or (p_app_name='customer' and p_purpose not in ('customer_signup','customer_login'))
     or (p_app_name='partner' and p_purpose not in ('partner_signup','partner_login'))
     or p_request_id !~ '^TB-(CUST|PART)-[a-zA-Z0-9-]{8,80}$'
     or (p_app_name='customer' and p_request_id not like 'TB-CUST-%')
     or (p_app_name='partner' and p_request_id not like 'TB-PART-%')
     or p_otp_hash !~ '^[0-9a-f]{64}$'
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
  values (p_phone,p_purpose,p_otp_hash,p_expires_at,p_request_id,p_app_name,'pending',0,'pending')
  returning id into v_id;
  return v_id;
end;
$$;

create or replace function public.set_taskbuddy_phone_otp_delivery(
  p_challenge_id uuid, p_delivered boolean, p_provider_request_id text default null
) returns boolean language plpgsql security definer set search_path = public, pg_temp
as $$
declare v_count integer;
begin
  update public.taskbuddy_phone_otp_challenges
  set status=case when p_delivered and expires_at>clock_timestamp() then 'active' else 'failed' end,
      provider_status=case when p_delivered then 'submitted' else 'failed' end,
      provider_request_id=nullif(left(coalesce(p_provider_request_id,''),120),'')
  where id=p_challenge_id and status='pending';
  get diagnostics v_count = row_count;
  return v_count=1;
end;
$$;

create or replace function public.verify_taskbuddy_phone_otp_challenge(
  p_challenge_id uuid, p_phone text, p_purpose text, p_request_id text, p_app_name text, p_candidate_hash text
) returns text language plpgsql security definer set search_path = public, pg_temp
as $$
declare c public.taskbuddy_phone_otp_challenges%rowtype;
begin
  select * into c from public.taskbuddy_phone_otp_challenges
  where id=p_challenge_id and phone_e164=p_phone and purpose=p_purpose
    and request_id=p_request_id and app_name=p_app_name for update;
  if not found then return 'not_found'; end if;
  if c.status='consumed' or c.verified_at is not null then return 'already_used'; end if;
  if c.status<>'active' then return 'not_active'; end if;
  if c.expires_at<=clock_timestamp() then
    update public.taskbuddy_phone_otp_challenges set status='expired' where id=c.id;
    return 'expired';
  end if;
  if c.attempts>=5 then return 'locked'; end if;
  if c.otp_hash<>p_candidate_hash then
    update public.taskbuddy_phone_otp_challenges
    set attempts=attempts+1, status=case when attempts+1>=5 then 'failed' else status end
    where id=c.id;
    return 'wrong_code';
  end if;
  update public.taskbuddy_phone_otp_challenges
  set status='consumed', consumed_at=clock_timestamp(), verified_at=clock_timestamp()
  where id=c.id and status='active' and verified_at is null;
  if not found then return 'already_used'; end if;
  return 'verified';
end;
$$;

revoke all on function public.create_taskbuddy_phone_otp_challenge(text,text,text,text,text,timestamptz) from public, anon, authenticated;
revoke all on function public.set_taskbuddy_phone_otp_delivery(uuid,boolean,text) from public, anon, authenticated;
revoke all on function public.verify_taskbuddy_phone_otp_challenge(uuid,text,text,text,text,text) from public, anon, authenticated;
grant execute on function public.create_taskbuddy_phone_otp_challenge(text,text,text,text,text,timestamptz) to service_role;
grant execute on function public.set_taskbuddy_phone_otp_delivery(uuid,boolean,text) to service_role;
grant execute on function public.verify_taskbuddy_phone_otp_challenge(uuid,text,text,text,text,text) to service_role;


create or replace function public.taskbuddy_lookup_auth_user_by_phone(p_phone text)
returns table(user_id uuid, phone_confirmed_at timestamptz, app_metadata jsonb)
language sql security definer set search_path = auth, public, pg_temp
as $$
  select u.id, u.phone_confirmed_at, coalesce(u.raw_app_meta_data, '{}'::jsonb)
  from auth.users u where regexp_replace(coalesce(u.phone, ''), '[^0-9]', '', 'g') = regexp_replace(coalesce(p_phone, ''), '[^0-9]', '', 'g') limit 1;
$$;
revoke all on function public.taskbuddy_lookup_auth_user_by_phone(text) from public, anon, authenticated;
grant execute on function public.taskbuddy_lookup_auth_user_by_phone(text) to service_role;
