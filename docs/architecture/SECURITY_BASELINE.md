# TaskBuddy Security Baseline

## Non-negotiable controls

1. No secrets in Git. Commit only safe examples in `.env.example`; real values belong in deployment/Supabase secret stores.
2. Never expose Supabase service-role keys, signing keys, webhook secrets, provider credentials or private tokens in browser code.
3. Enable RLS on all exposed tables and write least-privilege policies.
4. Test both positive and negative access paths for Customer, Partner, Founder/Admin and unauthenticated users.
5. Never trust client-supplied role, price, payout, verification status, booking owner or payment status.
6. Validate state transitions server-side; reject illegal transitions and duplicate/replayed requests.
7. Keep private documents in private buckets; use authorized short-lived signed URLs.
8. Minimize personal data in logs, analytics, notification payloads and support tools.
9. Record privileged actions and consequential business decisions in append-only or tamper-resistant audit records.
10. Apply rate limits, upload validation, abuse prevention and secure session handling.
11. Use explicit consent and provider compliance review before enabling outbound communication channels.
12. AI suggestions must not bypass human approval for high-impact actions.

## Public repository precautions

The repository is currently public. Until the owner changes visibility, assume every committed source file is publicly readable. Do not commit private product data, customer/partner data, credentials, private architecture secrets or operational runbooks containing sensitive values.

## Pre-production security gates

- [ ] Supabase project ownership and region confirmed
- [ ] Auth providers and redirect URLs restricted
- [ ] RLS enabled and tested on every exposed table
- [ ] Storage policies tested
- [ ] Edge Function authorization tested
- [ ] Service-role key absent from frontend bundles
- [ ] Secrets configured outside Git
- [ ] Rate limits and abuse controls enabled
- [ ] Audit events verified
- [ ] Backup and restore tested
- [ ] Dependency and vulnerability review completed
