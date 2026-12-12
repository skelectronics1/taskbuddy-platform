-- Personal identity KYC and PAN/RC must no longer accept Partner manual uploads.
-- Existing records are preserved and remain readable by their Partner and Admin.
drop policy if exists "Partners submit own personal KYC" on public.partner_kyc_submissions;
drop policy if exists "Partners resubmit rejected KYC or Admin review" on public.partner_kyc_submissions;
create policy "Admins review legacy personal KYC only"
on public.partner_kyc_submissions for update
using (taskbuddy_app_role() = 'admin')
with check (
  taskbuddy_app_role() = 'admin'
  and status in ('under_review','approved','rejected')
  and (
    status not in ('approved','rejected')
    or (reviewed_by = auth.uid() and reviewed_at is not null)
  )
);

drop policy if exists "Partners upload own compliance docs" on public.partner_compliance_documents;
drop policy if exists "Partners resubmit rejected compliance docs or Admin review" on public.partner_compliance_documents;
create policy "Admins review legacy compliance records only"
on public.partner_compliance_documents for update
using (taskbuddy_app_role() = 'admin')
with check (
  taskbuddy_app_role() = 'admin'
  and status in ('under_review','verified','rejected')
  and (
    status not in ('verified','rejected')
    or (reviewed_by = auth.uid() and reviewed_at is not null)
  )
);

drop policy if exists "Partners upload own personal KYC documents" on storage.objects;
