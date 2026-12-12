import { cp, mkdir, rm, writeFile } from "node:fs/promises";
import { resolve } from "node:path";

const root = process.cwd();
const source = resolve(root, "apps/admin-web");
const output = resolve(root, "dist");
const adminOutput = resolve(output, "admin");

await rm(output, { recursive: true, force: true });
await mkdir(adminOutput, { recursive: true });
await cp(source, adminOutput, { recursive: true });

await writeFile(
  resolve(output, "index.html"),
  `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <meta http-equiv="refresh" content="0;url=/admin/">
  <title>TaskBuddy Admin</title>
</head>
<body>
  <p>Opening the private TaskBuddy Admin workspace…</p>
</body>
</html>
`,
  "utf8"
);

await writeFile(
  resolve(output, "404.html"),
  `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Not found · TaskBuddy</title></head>
<body style="font-family:system-ui,sans-serif;padding:2rem;color:#102b46">
  <h1>Page not found</h1>
  <p>The requested TaskBuddy page does not exist.</p>
  <p><a href="/admin/">Open Admin sign-in</a></p>
</body>
</html>
`,
  "utf8"
);

await writeFile(
  resolve(output, "_headers"),
  `/*
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
  X-Frame-Options: DENY
  Strict-Transport-Security: max-age=63072000; includeSubDomains
  Cross-Origin-Opener-Policy: same-origin
  Cross-Origin-Resource-Policy: same-origin
  Permissions-Policy: camera=(), microphone=(self), geolocation=()
  Content-Security-Policy: default-src 'self'; base-uri 'self'; object-src 'none'; frame-ancestors 'none'; form-action 'self'; script-src 'self' https://cdn.jsdelivr.net; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https:; font-src 'self' data: https://cdn.jsdelivr.net; connect-src 'self' https://pmfsdxdtaeoahibvcqnx.supabase.co wss://pmfsdxdtaeoahibvcqnx.supabase.co; upgrade-insecure-requests
`,
  "utf8"
);

console.log("Built private Admin website assets at dist/admin.");
