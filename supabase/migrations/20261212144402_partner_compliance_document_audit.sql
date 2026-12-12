alter table public.partner_kyc_access_audit drop constraint if exists partner_kyc_access_audit_resource_type_check;
alter table public.partner_kyc_access_audit add constraint partner_kyc_access_audit_resource_type_check check (resource_type in ('personal_kyc','skill_document','compliance_document'));
create or replace function public.audit_partner_compliance_decisions()
returns trigger language plpgsql set search_path = '' as $$
begin
 if new.status is distinct from old.status and new.status in ('verified','rejected') then
  insert into public.partner_kyc_access_audit(actor_user_id,partner_user_id,resource_type,resource_id,action)
  values ((select auth.uid()),new.partner_user_id,'compliance_document',new.id,case when new.status='verified' then 'approve' else 'reject' end);
 end if;
 return new;
end; $$;
drop trigger if exists audit_partner_compliance_document_decision on public.partner_compliance_documents;
create trigger audit_partner_compliance_document_decision after update of status on public.partner_compliance_documents for each row execute function public.audit_partner_compliance_decisions();
