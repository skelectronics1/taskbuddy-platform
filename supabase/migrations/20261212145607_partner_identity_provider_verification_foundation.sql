-- Provider-backed Partner identity verification foundation.
-- No Aadhaar/PAN/DL/RC images, OTPs, raw identifiers, or raw provider payloads are stored.
create table if not exists public.partner_identity_verifications (
  id uuid primary key default gen_random_uuid(),
  partner_user_id uuid not null references auth.users(id) on delete cascade,
  identity_type text not null check (identity_type in ('aadhaar','pan','driving_license','vehicle_rc')),
  provider text not null default 'apitxt' check (provider in ('apitxt')),
  verification_method text not null check (verification_method in ('digilocker_consent','provider_otp','vehicle_rc_lookup')),
  status text not null default 'not_started' check (status in ('not_started','consent_pending','otp_pending','provider_processing','verified','failed','expired','needs_admin_review')),
  provider_reference text,
  provider_session_id text,
  masked_identifier text,
  verified_name text,
  verified_date_of_birth date,
  verified_address jsonb,
  provider_status_code text,
  provider_message text,
  consent_text_version text,
  consent_at timestamptz,
  verified_at timestamptz,
  expires_at timestamptz,
  admin_note text,
  reviewed_by uuid references auth.users(id),
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (partner_user_id, identity_type, provider_reference)
);
create index if not exists partner_identity_verifications_partner_idx
  on public.partner_identity_verifications(partner_user_id, identity_type, created_at desc);
create index if not exists partner_identity_verifications_status_idx
  on public.partner_identity_verifications(status, created_at desc);
alter table public.partner_identity_verifications enable row level security;
drop policy if exists "Partners read own identity verification status and admins review all" on public.partner_identity_verifications;
create policy "Partners read own identity verification status and admins review all"
on public.partner_identity_verifications for select
using (
  (partner_user_id = auth.uid() and taskbuddy_app_role() = 'partner')
  or taskbuddy_app_role() = 'admin'
);
drop policy if exists "Admins update identity verification review" on public.partner_identity_verifications;
create policy "Admins update identity verification review"
on public.partner_identity_verifications for update
using (taskbuddy_app_role() = 'admin')
with check (taskbuddy_app_role() = 'admin');
revoke all on public.partner_identity_verifications from anon, authenticated;
grant select on public.partner_identity_verifications to authenticated;
grant update (admin_note, reviewed_by, reviewed_at, status) on public.partner_identity_verifications to authenticated;
