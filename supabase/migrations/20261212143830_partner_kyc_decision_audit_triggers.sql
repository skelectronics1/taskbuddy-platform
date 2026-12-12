create or replace function public.audit_partner_kyc_decisions()
returns trigger language plpgsql set search_path = '' as $$
begin
 if new.status is distinct from old.status and new.status in ('approved','rejected') then
  insert into public.partner_kyc_access_audit(actor_user_id,partner_user_id,resource_type,resource_id,action)
  values ((select auth.uid()),new.partner_user_id,tg_argv[0],new.id,
   case when new.status='approved' then 'approve' else 'reject' end);
 end if;
 return new;
end;
$$;
drop trigger if exists audit_partner_personal_kyc_decision on public.partner_kyc_submissions;
create trigger audit_partner_personal_kyc_decision after update of status on public.partner_kyc_submissions
for each row execute function public.audit_partner_kyc_decisions('personal_kyc');
drop trigger if exists audit_partner_skill_document_decision on public.partner_skill_documents;
create trigger audit_partner_skill_document_decision after update of status on public.partner_skill_documents
for each row execute function public.audit_partner_kyc_decisions('skill_document');
comment on function public.audit_partner_kyc_decisions() is 'Atomically records Admin approval and rejection decisions for Partner personal KYC and skill documents.';
