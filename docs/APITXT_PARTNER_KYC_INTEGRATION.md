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

## Vehicle RC — implemented server-side
- Supabase Edge Function: `taskbuddy-kyc-rc-verify` (JWT required).
- APITxT endpoint documented publicly: `GET https://apitxt.com/api/vehicleRcVerify` with `authkey` and `vehicle_number`.
- The function requires explicit Partner consent, validates Partner role and two-wheeler profile, applies per-minute/per-day limits, and stores only a masked plate, provider reference/status and timestamps.
- Successful provider response is saved as `needs_admin_review`; Founder/Admin must approve it before it becomes `verified`. The Pickup & Drop insert policy now requires that Admin-approved provider RC result. Cycle is exempt.
- APITxT secret name required in Supabase Edge Function secrets: `APITXT_AUTHKEY`. It must never be placed in app code or chat. The function fails closed until this secret is configured.
- The provider response includes insurance and PUCC fields, but TaskBuddy does not store or use them.
- The Partner UI no longer exposes manual Aadhaar, PAN or RC uploads. Supabase RLS also blocks Partner INSERT/UPDATE on legacy personal KYC and compliance tables, and blocks uploads to the personal-KYC storage bucket. Existing records are preserved for Admin-only legacy review.

## DigiLocker contract inspected
APITxT's public DigiLocker product page documents this sequence:
1. `POST /api/digilockerStart` with the requested document set; the returned consent URL is valid for 20 minutes.
2. Partner follows the consent link and signs in to DigiLocker with OTP, then approves sharing.
3. Poll `/digilockerStatus?authkey=...&verification_id=...` until `data.stage` is `AUTHENTICATED`; handle `EXPIRED` and `CONSENT_DENIED`.
4. Fetch `/api/digilockerDocument/AADHAAR`, `/PAN`, and `/DRIVING_LICENSE` for structured data. APITxT describes one credit per start session and no extra charge for polling/document fetches.

The public page does not expose the exact start request JSON, response field carrying the consent URL, or the full document-fetch parameter/authentication contract. The advertised developer subpage currently returns 404 publicly. Therefore the DigiLocker Edge Function is not yet wired to guessed payloads. Confirm these exact fields from the authenticated APITxT API docs/Verification Hub before deploying that flow.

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
