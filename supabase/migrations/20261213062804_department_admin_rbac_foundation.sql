create table if not exists public.taskbuddy_admin_memberships (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  display_name text,
  department text not null check (department in ('customer_care','partner_operations','booking_operations','kyc','services_areas','finance','reports','technical_operations','security_audit')),
  permissions text[] not null default '{}',
  status text not null default 'invited' check (status in ('invited','active','suspended','revoked')),
  invited_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.taskbuddy_admin_memberships enable row level security;
drop policy if exists "Super Admin manages department memberships" on public.taskbuddy_admin_memberships;
create policy "Super Admin manages department memberships"
on public.taskbuddy_admin_memberships for all to authenticated
using ((select public.taskbuddy_app_role()) = 'admin')
with check ((select public.taskbuddy_app_role()) = 'admin');

create or replace function public.taskbuddy_admin_has_permission(required_permission text)
returns boolean
language sql
stable
set search_path = ''
as $$
  select
    coalesce(auth.jwt() -> 'app_metadata' ->> 'taskbuddy_role','') = 'admin'
    or (
      coalesce(auth.jwt() -> 'app_metadata' ->> 'taskbuddy_role','') = 'department_admin'
      and coalesce(auth.jwt() -> 'app_metadata' ->> 'taskbuddy_admin_status','') = 'active'
      and coalesce(auth.jwt() -> 'app_metadata' -> 'taskbuddy_permissions','[]'::jsonb) ? required_permission
    );
$$;
revoke all on function public.taskbuddy_admin_has_permission(text) from public;
grant execute on function public.taskbuddy_admin_has_permission(text) to authenticated;

do $$
declare p record;
begin
  for p in select * from (values
    ('customer_profiles','customers.read'),
    ('customer_addresses','customers.read'),
    ('support_tickets','support.read'),
    ('app_feedback','support.read'),
    ('partner_profiles','partners.read'),
    ('partner_basic_skill_declarations','partners.read'),
    ('partner_service_areas','partners.read'),
    ('partner_service_categories','partners.read'),
    ('bookings','bookings.read'),
    ('booking_events','bookings.read'),
    ('partner_kyc_review_cases','kyc.read'),
    ('partner_kyc_submissions','kyc.read'),
    ('partner_identity_verifications','kyc.read'),
    ('partner_compliance_documents','kyc.read'),
    ('partner_skill_documents','kyc.read'),
    ('partner_kyc_access_audit','kyc.read'),
    ('service_categories','services.read'),
    ('service_areas','services.read'),
    ('taskbuddy_finance_ledger','finance.read'),
    ('taskbuddy_payment_orders','finance.read'),
    ('taskbuddy_error_events','diagnostics.read'),
    ('saarthi_alerts','diagnostics.read'),
    ('admin_audit_log','security.read')
  ) as x(table_name, permission_key)
  loop
    execute format('drop policy if exists %I on public.%I', 'Department read '||p.permission_key, p.table_name);
    execute format(
      'create policy %I on public.%I for select to authenticated using (public.taskbuddy_admin_has_permission(%L))',
      'Department read '||p.permission_key, p.table_name, p.permission_key
    );
  end loop;
end $$;

grant select, insert, update, delete on public.taskbuddy_admin_memberships to authenticated;
