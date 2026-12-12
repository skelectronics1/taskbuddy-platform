# TaskBuddy website OAuth and automatic updates

## Browser auto-update

The three Pages sites use a build-time version marker and a browser updater. Native Capacitor apps continue to use the existing Capgo OTA updater.

Set these Cloudflare Pages build settings for each project:

| Project | Build command | Build output directory |
|---|---|---|
| taskbuddy-customer | `node scripts/write-web-version.mjs customer` | `apps/customer/www` |
| taskbuddy-partner | `node scripts/write-web-version.mjs partner` | `apps/partner/www` |
| taskbuddy-founder-private | `node scripts/write-web-version.mjs founder` | `apps/founder/www` |

Keep Root directory blank. The script uses Cloudflare's `CF_PAGES_COMMIT_SHA` to create `version.json` and stamp the deployed HTML. The browser updater checks for a newer commit every 90 seconds and when the page regains focus/online. It refreshes automatically when no form edits are pending; if the user has edited a form, it waits and offers an Update now control. The page and version manifest use no-store cache headers.

After configuring a project, verify `https://PROJECT.pages.dev/version.json` returns JSON containing the deployed `commitSha` and expected `appId`.

## Customer Google OAuth

For the Customer site, configure Supabase Auth URL settings:

- Add `https://taskbuddy-customer.pages.dev/` to Redirect URLs (and the exact preview URLs only if preview login is intentionally needed).
- Keep the Supabase project callback URL as the Google OAuth client's Authorized redirect URI: `https://pmfsdxdtaeoahibvcqnx.supabase.co/auth/v1/callback`.
- Add `https://taskbuddy-customer.pages.dev` as an Authorized JavaScript origin in the Google OAuth client.
- Ensure Google is enabled as a Supabase Auth provider and manual identity linking is enabled, because signup uses `linkIdentity()` after the mobile OTP has created and verified the Customer session.

Do not set the Google OAuth redirect URI to the Pages URL. The browser returns to the Pages URL via Supabase's configured Redirect URLs; Google's redirect target remains the Supabase callback.

Customer dashboard access requires the server-issued `app_metadata.taskbuddy_role === "customer"` claim and a matching Customer profile. A Google-only account must not bypass mobile verification or role provisioning.

## Deployment note

GitHub-to-Cloudflare automatic deployment remains enabled. The build command is required so each deployment gets a unique version marker; an empty build command will deploy the static files but will not activate browser version detection.
