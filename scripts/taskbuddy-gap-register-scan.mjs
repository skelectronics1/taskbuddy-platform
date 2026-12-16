import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const VALID_STATUS = new Set(["Open", "In progress", "Blocked", "Pending verification", "Resolved"]);
const VALID_SEVERITY = new Set(["Critical", "High", "Medium", "Low"]);
const REQUIRED_FIELDS = [
  "Type:", "Severity:", "Affected module:", "Evidence/source:",
  "Observed impact:", "Required correction:", "Acceptance tests:", "Dependencies:", "Status:"
];

export function validateGapRegister(markdown) {
  const errors = [];
  const headings = [...markdown.matchAll(/^### (GAP-\d{3,}) — (.+)$/gm)];
  if (headings.length === 0) errors.push("No GAP records found.");
  const seen = new Set();
  for (let i = 0; i < headings.length; i++) {
    const [full, id, title] = headings[i];
    const start = headings[i].index + full.length;
    const end = i + 1 < headings.length ? headings[i + 1].index : markdown.length;
    const section = markdown.slice(start, end);
    if (seen.has(id)) errors.push("Duplicate ID: " + id);
    seen.add(id);
    for (const field of REQUIRED_FIELDS) {
      if (!section.split("\n").some(line => line.startsWith("- **" + field))) {
        errors.push(id + " missing required field " + field);
      }
    }
    const severity = section.match(/^- \*\*Severity:\*\* (.+)$/m)?.[1]?.trim().replace(/[.]+$/, "");
    if (severity && !VALID_SEVERITY.has(severity.split(" ")[0])) errors.push(id + " has invalid severity: " + severity);
    const status = section.match(/^- \*\*Status:\*\* (.+)$/m)?.[1]?.trim().replace(/[.]+$/, "");
    if (status && ![...VALID_STATUS].some(value => status === value || status.startsWith(value + " —") || status.startsWith(value + " -"))) {
      errors.push(id + " has invalid status: " + status);
    }
    if (!title.trim()) errors.push(id + " has empty title");
  }
  return { ok: errors.length === 0, count: headings.length, ids: headings.map(x => x[1]), errors };
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const file = path.resolve("docs/ERROR_GAP_REGISTER.md");
  if (!fs.existsSync(file)) {
    console.error("ERROR: docs/ERROR_GAP_REGISTER.md is missing.");
    process.exit(1);
  }
  const result = validateGapRegister(fs.readFileSync(file, "utf8"));
  console.log(JSON.stringify(result, null, 2));
  if (!result.ok) process.exit(1);
}
