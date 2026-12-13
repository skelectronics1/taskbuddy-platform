-- Keep sensitive tables unavailable to browser roles while allowing trusted Edge Functions
-- using the service_role key to perform their authenticated server-side workflows.
grant select, insert, update, delete on table
  public.booking_area_controls,
  public.booking_area_service_controls,
  public.booking_completion_challenges,
  public.booking_control_settings,
  public.booking_partner_offers,
  public.customer_profiles,
  public.partner_basic_skill_declarations,
  public.partner_compliance_documents,
  public.partner_identity_verifications,
  public.partner_kyc_access_audit,
  public.partner_kyc_submissions,
  public.partner_skill_documents,
  public.support_ticket_messages,
  public.taskbuddy_admin_memberships,
  public.taskbuddy_feature_control_audit,
  public.taskbuddy_feature_controls,
  public.taskbuddy_finance_ledger,
  public.taskbuddy_founder_approvals,
  public.taskbuddy_payment_orders
to service_role;
