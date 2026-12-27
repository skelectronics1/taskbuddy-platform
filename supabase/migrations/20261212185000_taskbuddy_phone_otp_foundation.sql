create table if not exists public.taskbuddy_phone_otp_challenges (
  id uuid primary key default gen_random_uuid(),
  phone_e164 text not null,
  purpose text not null check (purpose in ('customer_signup','partner_signup','customer_login','partner_login')),
  otp_hash text not null check (otp_hash ~ '^[0-9a-f]{64}$'),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  attempts integer not null default 0 check (attempts between 0 and 5),
  verified_at timestamptz,
  provider_request_id text,
  provider_status text,
  constraint taskbuddy_phone_otp_challenges_expiry check (expires_at > created_at),
  constraint taskbuddy_phone_otp_challenges_phone_e164_check
    check (length(phone_e164)=13 and left(phone_e164,3)='+91'
      and substring(phone_e164 from 4 for 1) between '6' and '9'
      and phone_e164 !~ '[^+0-9]')
);

alter table public.taskbuddy_phone_otp_challenges enable row level security;
revoke all on public.taskbuddy_phone_otp_challenges from anon, authenticated;
grant all on public.taskbuddy_phone_otp_challenges to service_role;

create index if not exists taskbuddy_phone_otp_phone_purpose_created_idx
  on public.taskbuddy_phone_otp_challenges(phone_e164,purpose,created_at desc);
