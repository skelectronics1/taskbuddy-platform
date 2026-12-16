import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { analyzeFiles } from "../scripts/taskbuddy-speed-booster.mjs";

test("Speed Booster reports payload budgets and never mutates scanned files", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "taskbuddy-speed-"));
  try {
    const file = path.join(dir, "large.js");
    fs.writeFileSync(file, "x".repeat(128));
    const before = fs.readFileSync(file, "utf8");
    const report = analyzeFiles([file], { totalSourceBytes: 64, totalJavaScriptBytes: 64, singleJavaScriptBytes: 32, singleHtmlBytes: 32 }, dir);
    assert.equal(report.summary.files, 1);
    assert.equal(report.summary.totalJavaScriptBytes, 128);
    assert.ok(report.recommendations.some(item => item.priority === "high"));
    assert.equal(fs.readFileSync(file, "utf8"), before);
    assert.equal(report.mode, "read-only-static-analysis");
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test("Speed Booster reports a clean baseline when budgets are satisfied", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "taskbuddy-speed-"));
  try {
    const file = path.join(dir, "small.css");
    fs.writeFileSync(file, "body{}");
    const report = analyzeFiles([file], { totalSourceBytes: 100, totalJavaScriptBytes: 100, singleJavaScriptBytes: 100, singleHtmlBytes: 100 }, dir);
    assert.equal(report.recommendations[0].priority, "info");
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});
