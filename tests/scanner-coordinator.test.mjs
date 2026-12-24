import test from "node:test";
import assert from "node:assert/strict";
import { validateRegistry, createExecutionPlan } from "../scripts/taskbuddy-scanner-coordinator.mjs";

const scanner = (id, extra = {}) => ({ id, name: id, status: "implemented", entrypoint: "scripts/" + id + ".mjs", command: "node", args: ["scripts/" + id + ".mjs"], run: true, defaultRun: true, ...extra });

test("registry rejects duplicate IDs and unsafe entrypoints", () => {
  const errors = validateRegistry({ version: 1, scanners: [scanner("alpha"), scanner("alpha", { entrypoint: "../bad" })] });
  assert.ok(errors.some((e) => e.includes("Duplicate scanner id")));
  assert.ok(errors.some((e) => e.includes("unsafe repository path")));
});

test("execution plan orders dependencies before consumers", () => {
  const registry = { version: 1, scanners: [scanner("consumer", { dependsOn: ["base"] }), scanner("base")] };
  const plan = createExecutionPlan(registry);
  assert.deepEqual(plan.ordered.map((s) => s.id), ["base", "consumer"]);
});

test("execution plan detects dependency cycles", () => {
  const registry = { version: 1, scanners: [scanner("alpha", { dependsOn: ["beta"] }), scanner("beta", { dependsOn: ["alpha"] })] };
  assert.throws(() => createExecutionPlan(registry), /Dependency cycle/);
});

test("planned scanners are reported unavailable, not executed", () => {
  const registry = { version: 1, scanners: [scanner("alpha"), { id: "future-ui", name: "Future UI", status: "planned", note: "Needs Android device." }] };
  const plan = createExecutionPlan(registry, { runAll: true });
  assert.equal(plan.ordered.length, 1);
  assert.equal(plan.unavailable[0].status, "not_available");
});

test("external scanners are visible but not falsely counted as local runs", () => {
  const registry = { version: 1, scanners: [{ id: "ci-scan", name: "CI", status: "implemented", entrypoint: ".github/workflows/security.yml", run: false }] };
  const plan = createExecutionPlan(registry, { runAll: true });
  assert.equal(plan.ordered.length, 0);
  assert.equal(plan.external[0].status, "external");
});
