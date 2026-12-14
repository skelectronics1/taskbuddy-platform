# TaskBuddy Supabase email templates

The Customer and Partner Android apps now handle Supabase email links using `token_hash` and `supabase.auth.verifyOtp`. This avoids relying on a PKCE verifier stored in a different browser or Android WebView.

In Supabase Dashboard, open **Authentication → Email Templates**.

## Confirm signup

Set the Confirm signup email body to:

```html
<h2>Verify your TaskBuddy email</h2>
<p>Your TaskBuddy account has been created. Verify your email address using the secure one-time link below.</p>
<p><a href="{{ .RedirectTo }}?token_hash={{ .TokenHash }}&type=email">Verify email address</a></p>
<p>If you did not create this account, you can ignore this email.</p>
```

## Reset password

Set the Reset password email body to:

```html
<h2>Reset your TaskBuddy password</h2>
<p>Use the secure one-time link below to choose a new password.</p>
<p><a href="{{ .RedirectTo }}?token_hash={{ .TokenHash }}&type=recovery">Reset password</a></p>
<p>If you did not request this, you can ignore this email.</p>
```

## Allowed redirect URLs

In **Authentication → URL Configuration → Redirect URLs**, allow these exact app callbacks:

- `taskbuddy://auth/callback`
- `taskbuddypartner://auth/callback`

Also keep the deployed Customer and Partner HTTPS origins that are intentionally used for web-based verification. Do not replace the Site URL with a custom app scheme.

The app passes its own `emailRedirectTo` when sending or resending an email. The template uses `{{ .RedirectTo }}` so the same confirmation template returns Customer links to Customer and Partner links to Partner.

## Important

- Keep email confirmation enabled.
- Do not disable PKCE globally; only the email-confirmation link uses the token-hash verification path.
- Do not use `{{ .ConfirmationURL }}` in these two templates after applying this change, because that link performs the server redirect flow that expects the original PKCE verifier.
- A verification link is single-use and expires according to the Supabase Auth email OTP expiry setting.
