-- TaskBuddy SAARTHI foundation: role-scoped conversations, alerts, and KYC review records.
-- This migration is intentionally submitted for review; do not apply until role provisioning/RLS tests pass.

create or replace function public.taskbuddy_app_role()
returns text
language sql
stable
security invoker
set search_path = ''
as $$
  select coalesce(auth.jwt() -> 'app_metadata' ->> 'taskbuddy_role', '');
$$;

create table if not exists public.saarthi_conversations (
  id uuid primary key default gen_random_uuid(),
  owner_user_id uuid not null references auth.users(id) on delete cascade,
  owner_role text not null check (owner_role in ('customer','partner','admin')),
  title text not null default 'SAARTHI conversation',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists saarthi_conversations_owner_updated_idx
  on public.saarthi_conversations(owner_user_id, updated_at desc);

create table if not exists public.saarthi_messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.saarthi_conversations(id) on delete cascade,
  owner_user_id uuid not null references auth.users(id) on delete cascade,
  sender text not null check (sender in ('user','assistant')),
  content text not null check (char_length(content) between 1 and 12000),
  model text,
  created_at timestamptz not null default now()
);

create index if not exists saarthi_messages_conversation_created_idx
  on public.saarthi_messages(conversation_id, created_at);

create table if not exists public.saarthi_alerts (
  id uuid primary key default gen_random_uuid(),
  admin_user_id uuid not null references auth.users(id) on delete cascade,
  category text not null check (category in ('customer','partner','booking','payment','refund','kyc','safety','technical','operations')),
  severity text not null check (severity in ('critical','high','medium','low')),
  title text not null,
  summary text not null,
  evidence jsonb not null default '{}'::jsonb,
  status text not null default 'open' check (status in ('open','acknowledged','in_progress','resolved','dismissed')),
  created_at timestamptz not null default now(),
  acknowledged_at timestamptz,
  resolved_at timestamptz
);

create index if not exists saarthi_alerts_admin_status_created_idx
  on public.saarthi_alerts(admin_user_id, status, created_at desc);

create table if not exists public.partner_kyc_review_cases (
  id uuid primary key default gen_random_uuid(),
  partner_user_id uuid not null references auth.users(id) on delete cascade,
  document_type text not null,
  review_status text not null default 'pending' check (review_status in ('pending','ai_reviewed','manual_review','verified','rejected')),
  extracted_fields jsonb not null default '{}'::jsonb,
  mismatch_flags jsonb not null default '[]'::jsonb,
  tamper_flags jsonb not null default '[]'::jsonb,
  issuer_verification jsonb not null default '{}'::jsonb,
  reviewed_at timestamptz,
  reviewed_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists partner_kyc_review_partner_created_idx
  on public.partner_kyc_review_cases(partner_user_id, created_at desc);

alter table public.saarthi_conversations enable row level security;
alter table public.saarthi_messages enable row level security;
alter table public.saarthi_alerts enable row level security;
alter table public.partner_kyc_review_cases enable row level security;

revoke all on public.saarthi_conversations from anon, authenticated;
revoke all on public.saarthi_messages from anon, authenticated;
revoke all on public.saarthi_alerts from anon, authenticated;
revoke all on public.partner_kyc_review_cases from anon, authenticated;

grant select, insert on public.saarthi_conversations to authenticated;
grant update (title, updated_at) on public.saarthi_conversations to authenticated;
grant select, insert on public.saarthi_messages to authenticated;
grant select, update on public.saarthi_alerts to authenticated;
grant select on public.partner_kyc_review_cases to authenticated;
grant all on public.saarthi_conversations, public.saarthi_messages, public.saarthi_alerts, public.partner_kyc_review_cases to service_role;

create policy "users read own SAARTHI conversations"
on public.saarthi_conversations for select to authenticated
using (owner_user_id = (select auth.uid()));

create policy "users create own role-scoped SAARTHI conversations"
on public.saarthi_conversations for insert to authenticated
with check (
  owner_user_id = (select auth.uid())
  and owner_role = (select public.taskbuddy_app_role())
);

create policy "users update own SAARTHI conversations"
on public.saarthi_conversations for update to authenticated
using (owner_user_id = (select auth.uid()))
with check (owner_user_id = (select auth.uid()));

create policy "users read own SAARTHI messages"
on public.saarthi_messages for select to authenticated
using (owner_user_id = (select auth.uid()));

create policy "users add own SAARTHI messages"
on public.saarthi_messages for insert to authenticated
with check (
  owner_user_id = (select auth.uid())
  and sender = 'user'
  and exists (
    select 1 from public.saarthi_conversations c
    where c.id = conversation_id
      and c.owner_user_id = (select auth.uid())
  )
);

create policy "Admin reads assigned SAARTHI alerts"
on public.saarthi_alerts for select to authenticated
using (
  admin_user_id = (select auth.uid())
  and (select public.taskbuddy_app_role()) = 'admin'
);

create policy "Admin updates assigned SAARTHI alerts"
on public.saarthi_alerts for update to authenticated
using (
  admin_user_id = (select auth.uid())
  and (select public.taskbuddy_app_role()) = 'admin'
)
with check (
  admin_user_id = (select auth.uid())
  and (select public.taskbuddy_app_role()) = 'admin'
);

create policy "Partners read own KYC review outcome"
on public.partner_kyc_review_cases for select to authenticated
using (
  partner_user_id = (select auth.uid())
  and (select public.taskbuddy_app_role()) = 'partner'
);

create policy "Admin reads KYC review cases"
on public.partner_kyc_review_cases for select to authenticated
using ((select public.taskbuddy_app_role()) = 'admin');

comment on table public.saarthi_conversations is
  'Role-scoped SAARTHI conversations. RLS restricts each conversation to its owner.';
comment on table public.saarthi_messages is
  'SAARTHI message history. Client access is owner-scoped; model/API secrets remain server-side.';
comment on table public.saarthi_alerts is
  'Evidence-backed operational alerts visible only to the assigned authorized Admin.';
comment on table public.partner_kyc_review_cases is
  'KYC review metadata only; do not store raw Aadhaar/PAN/document images or full document numbers here.';
