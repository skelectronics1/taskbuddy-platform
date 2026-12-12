# APITxT Partner KYC integration

## Approved product flow
- Personal identity: Aadhaar, PAN and Driving Licence through a user-consented DigiLocker flow where APITxT's production contract supports it.
- Vehicle compliance: Vehicle RC lookup only. Insurance and PUC are out of scope.
- Manual uploads: only optional/skilled-service certificates in the private `partner-skills-private` bucket.
- Partner dashboard remains available during verification. Jobs stay locked until provider checks, Founder/Admin review and activation are complete.

## Security boundary
- APITxT credentials belong only in Supabase Edge Function secrets.
- Never put provider keys in APK/web JavaScript.
- Never persist full Aadhaar, OTPs, raw identity documents or raw provider response bodies.
- Persist only provider references, masked identifiers, status, consent timestamp/version and minimum verified claims.
- DigiLocker consent is initiated by the Partner; no silent document access.
- Test/mock provider responses must never be treated as production verification.

## Database foundation
Migration `20261212165000_partner_identity_provider_verification_foundation.sql` creates `partner_identity_verifications`.
Partner can read only their own status; Admin can review; writes from provider flow must be server-side using the Supabase service role. No client insert policy exists.

## Provider contract gate — do not guess
APITxT's public product pages describe the capabilities but do not expose the complete authenticated request/response contract for the account-specific DigiLocker session, document retrieval, PAN/DL verification or RC lookup. Before implementing outbound calls, confirm from the authenticated APITxT developer portal:
1. Base URL and production vs test host.
2. Authentication header and key format.
3. Exact DigiLocker start request body, consent URL response fields, status polling response and terminal statuses.
4. Exact document retrieval paths and response signature/integrity validation.
5. PAN and Driving Licence verification coverage/response schema (or confirm they are included in the DigiLocker bundle).
6. RC lookup request parameters, owner/vehicle fields returned, and production access/credit requirements.
7. Webhook signature scheme if provider webhooks are supported.

Until this contract is verified and the production account is enabled, the app must fail closed: no document may be marked verified from a guessed endpoint or mock response.
