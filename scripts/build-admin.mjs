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
  <script>window.location.replace("/admin/");</script>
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

console.log("Built private Admin website assets at dist/admin.");
