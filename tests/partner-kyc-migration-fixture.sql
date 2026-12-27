\set ON_ERROR_STOP on
create extension if not exists pgcrypto;
do $$ begin create role authenticated nologin; exception when duplicate_object then null; end $$;
do $$ begin create role anon nologin; exception when duplicate_object then null; end $$;
create schema if not exists auth;
create table auth.users(id uuid primary key);
create or replace function auth.uid() returns uuid language sql stable as $$
  select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
$$;
create or replace function auth.jwt() returns jsonb language sql stable as $$
  select coalesce(nullif(current_setting('request.jwt.claims', true), '')::jsonb, '{}'::jsonb)
$$;
create or replace function public.taskbuddy_app_role() returns text language sql stable as $$
  select coalesce(auth.jwt()->'app_metadata'->>'taskbuddy_role','')
$$;
create or replace function public.taskbuddy_admin_has_permission(text) returns boolean language sql stable as $$
  select public.taskbuddy_app_role()='admin'
$$;
create table public.taskbuddy_feature_controls(
 feature_key text primary key,
 display_name text not null,
 description text not null default '',
 enabled boolean not null default false,
 category text not null default 'platform',
 is_locked boolean not null default false,
 updated_by uuid references auth.users(id),
 updated_at timestamptz not null default now()
);
insert into public.taskbuddy_feature_controls(feature_key,display_name,enabled) values
 ('partner_app','Partner App',true),
 ('partner_skills','Partner Skills',true),
 ('partner_skill_documents','Partner Skill Documents',true),
 ('partner_profile_setup','Partner Profile Setup',true),
 ('partner_kyc_provider','Partner KYC Provider',true);
create table public.partner_profiles(
 user_id uuid primary key references auth.users(id), display_name text not null default '',
 city text not null default '', state text not null default '',
 onboarding_status text not null default 'draft',
 availability_status text not null default 'offline',
 pet_care_opt_in boolean not null default false,
 vehicle_type text not null default 'none',
 date_of_birth date,
 updated_at timestamptz not null default now()
);
create table public.partner_kyc_review_cases(
 id uuid primary key default gen_random_uuid(),
 partner_user_id uuid not null references auth.users(id),
 document_type text not null,
 review_status text not null default 'pending',
 extracted_fields jsonb not null default '{}'::jsonb,
 mismatch_flags jsonb not null default '[]'::jsonb,
 tamper_flags jsonb not null default '[]'::jsonb,
 issuer_verification jsonb not null default '{}'::jsonb,
 reviewed_at timestamptz,
 reviewed_by uuid references auth.users(id),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
alter table public.partner_kyc_review_cases enable row level security;
create table public.partner_kyc_access_audit(
 id uuid primary key default gen_random_uuid(),
 actor_user_id uuid not null references auth.users(id),
 partner_user_id uuid not null references auth.users(id) on delete cascade,
 resource_type text not null check (resource_type in ('personal_kyc','skill_document','live_photo')),
 resource_id text not null,
 action text not null check (action in ('view_metadata','open_document','approve','reject')),
 created_at timestamptz not null default now()
);
create table public.partner_skill_documents(
 id uuid primary key default gen_random_uuid(),
 partner_user_id uuid not null references auth.users(id),
 service_category_id uuid,
 skill_name text not null,
 document_type text not null,
 object_path text not null,
 status text not null default 'pending',
 ai_analysis jsonb not null default '{}'::jsonb,
 admin_note text,
 submitted_at timestamptz not null default now(),
 reviewed_at timestamptz,
 reviewed_by uuid references auth.users(id),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
alter table public.partner_skill_documents enable row level security;
create policy "Partners submit own skill documents" on public.partner_skill_documents
 for insert to authenticated with check (partner_user_id=auth.uid());
grant select,insert,update on public.partner_skill_documents to authenticated;
grant usage on schema auth, public to authenticated;
grant execute on function auth.uid(),auth.jwt(),public.taskbuddy_app_role(),public.taskbuddy_admin_has_permission(text) to authenticated;

grant select on public.partner_profiles, public.taskbuddy_feature_controls to authenticated;
create schema if not exists storage;
create table storage.objects(bucket_id text not null, name text not null, primary key(bucket_id,name));
create or replace function storage.foldername(p_name text) returns text[] language sql immutable as 'select array(select part from unnest(string_to_array(p_name,''/'')) with ordinality as f(part,ord) where ord < cardinality(string_to_array(p_name,''/'')) order by ord)';
alter table storage.objects enable row level security;
grant usage on schema storage to authenticated;
grant execute on function storage.foldername(text) to authenticated;
grant insert,select on storage.objects to authenticated;

create table public.partner_basic_skill_declarations(
 partner_user_id uuid not null references auth.users(id), skill_key text not null, can_perform boolean not null default false
);
create table public.partner_live_photos(
 id uuid primary key default gen_random_uuid(), partner_user_id uuid not null references auth.users(id), status text not null
);
create or replace function public.guard_partner_profile_activation_changes()
returns trigger language plpgsql as $$ begin return new; end $$;
create trigger guard_partner_profile_activation_changes
before update on public.partner_profiles
for each row execute function public.guard_partner_profile_activation_changes();
',''''),''/'') else array[]::text[] end';
alter table storage.objects enable row level security;
grant usage on schema storage to authenticated;
grant execute on function storage.foldername(text) to authenticated;
grant insert,select on storage.objects to authenticated;

create table public.partner_basic_skill_declarations(
 partner_user_id uuid not null references auth.users(id), skill_key text not null, can_perform boolean not null default false
);
create table public.partner_live_photos(
 id uuid primary key default gen_random_uuid(), partner_user_id uuid not null references auth.users(id), status text not null
);
create or replace function public.guard_partner_profile_activation_changes()
returns trigger language plpgsql as $$ begin return new; end $$;
create trigger guard_partner_profile_activation_changes
before update on public.partner_profiles
for each row execute function public.guard_partner_profile_activation_changes();
