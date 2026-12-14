import test from "node:test";
import assert from "node:assert/strict";
import { validateGapRegister } from "../scripts/taskbuddy-gap-register-scan.mjs";

const record = (id = "GAP-001", status = "Open", severity = "High") => `### ${id} — Sample issue
- **Type:** Error
- **Severity:** ${severity}
- **Affected module:** Customer
- **Evidence/source:** Test evidence
- **Observed impact:** Test impact
- **Required correction:** Test fix
- **Acceptance tests:** Test passes
- **Dependencies:** None
- **Status:** ${status}
`;

test("accepts a complete, valid gap register record", () => {
  const result = validateGapRegister("# Register\n" + record());
  assert.equal(result.ok, true);
  assert.equal(result.count, 1);
});

test("rejects duplicate permanent IDs", () => {
  const result = validateGapRegister(record() + "\n" + record());
  assert.equal(result.ok, false);
  assert.ok(result.errors.some(error => error.includes("Duplicate ID")));
});

test("rejects invalid status and severity", () => {
  const result = validateGapRegister(record("GAP-002", "Maybe", "Extreme"));
  assert.equal(result.ok, false);
  assert.ok(result.errors.some(error => error.includes("invalid status")));
  assert.ok(result.errors.some(error => error.includes("invalid severity")));
});

test("rejects missing required metadata", () => {
  const result = validateGapRegister("### GAP-003 — Missing data\n- **Status:** Open\n");
  assert.equal(result.ok, false);
  assert.ok(result.errors.some(error => error.includes("missing required field")));
});

test("accepts trailing punctuation in status and severity labels", () => {
  const result = validateGapRegister(record("GAP-004", "Pending verification.", "Medium."));
  assert.equal(result.ok, true);
});
