-- Allow the existing app-bound OTP challenge RPC to create login challenges.
-- Keep signup/login purposes strictly bound to their corresponding app.
CREATE OR REPLACE FUNCTION public.create_taskbuddy_phone_otp_challenge(
  p_phone text,
  p_purpose text,
  p_request_id text,
  p_app_name text,
  p_otp_hash text,
  p_expires_at timestamp with time zone
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_id uuid;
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
  values
    (p_phone,p_purpose,p_otp_hash,p_expires_at,p_request_id,p_app_name,'pending',0,'pending')
  returning id into v_id;

  return v_id;
end;
$function$;

REVOKE ALL ON FUNCTION public.create_taskbuddy_phone_otp_challenge(text,text,text,text,text,timestamp with time zone) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.create_taskbuddy_phone_otp_challenge(text,text,text,text,text,timestamp with time zone) TO service_role;
