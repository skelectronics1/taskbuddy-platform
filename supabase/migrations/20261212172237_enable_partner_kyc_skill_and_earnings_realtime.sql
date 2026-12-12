do $$
declare t text;
begin
 foreach t in array array[
  'partner_skill_documents',
  'partner_kyc_submissions',
  'partner_identity_verifications',
  'partner_compliance_documents',
  'partner_kyc_access_audit',
  'taskbuddy_finance_ledger'
 ] loop
  if not exists(select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename=t) then
   execute format('alter publication supabase_realtime add table public.%I',t);
  end if;
 end loop;
end $$;
