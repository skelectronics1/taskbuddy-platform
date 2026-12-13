do $$
declare
  item record;
  pol record;
begin
  for item in
    select * from (values
      ('admin_audit_log','Admins read audit log','security.read'),
      ('app_feedback','Users read own feedback or admins read all','support.read'),
      ('booking_events','Booking participants and admins read booking events','bookings.read'),
      ('bookings','Booking participants and admins read bookings','bookings.read'),
      ('customer_addresses','Customers read own addresses or admins read all','customers.read'),
      ('customer_profiles','Customers and admins read permitted customer profiles','customers.read'),
      ('partner_basic_skill_declarations','Partners and admins read basic skill declarations','partners.read'),
      ('partner_compliance_documents','Partners read own compliance docs and admins review all','kyc.read'),
      ('partner_identity_verifications','Partners read own identity verification status and admins revie','kyc.read'),
      ('partner_kyc_access_audit','Admins read and append KYC access audit','kyc.read'),
      ('partner_kyc_review_cases','Partners read own KYC outcome and admins read all','kyc.read'),
      ('partner_kyc_submissions','Partners read own personal KYC and admins review all','kyc.read'),
      ('partner_profiles','Partners read own profile and admins read all profiles','partners.read'),
      ('partner_service_areas','Partners read own service areas and admins read all','partners.read'),
      ('partner_service_categories','Partners read own service categories and admins read all','partners.read'),
      ('partner_skill_documents','Partners read own skill documents and admins review all','kyc.read'),
      ('saarthi_alerts','Admin reads assigned SAARTHI alerts','diagnostics.read'),
      ('service_areas','Read active service areas or all as admin','services.read'),
      ('service_categories','Read active service categories or all as admin','services.read'),
      ('support_tickets','Users read own support tickets or admins read all','support.read'),
      ('taskbuddy_error_events','TaskBuddy Admin can read diagnostics','diagnostics.read')
    ) as x(table_name, policy_name, permission_key)
  loop
    select * into pol from pg_policies
    where schemaname='public' and tablename=item.table_name
      and policyname=item.policy_name and cmd='SELECT'
    limit 1;
    if not found then
      raise exception 'Expected SELECT policy missing: %.%', item.table_name, item.policy_name;
    end if;
    execute format('drop policy %I on public.%I', pol.policyname, pol.tablename);
    execute format(
      'create policy %I on public.%I as %s for select to %s using ((%s) or (select public.taskbuddy_admin_has_permission(%L)))',
      pol.policyname, pol.tablename, pol.permissive,
      array_to_string(pol.roles, ', '), pol.qual, item.permission_key
    );
    execute format('drop policy if exists %I on public.%I',
      'Department read '||item.permission_key, item.table_name);
  end loop;

  -- Finance details are delivered only through the service-role Edge Function.
  -- No direct authenticated table grants are added for either table.
  drop policy if exists "Department read finance.read" on public.taskbuddy_finance_ledger;
  drop policy if exists "Department read finance.read" on public.taskbuddy_payment_orders;
end $$;
