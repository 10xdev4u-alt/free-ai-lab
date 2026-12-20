#!/usr/bin/env node
// data/results.jsonl (the record) -> data/results.csv (the flat matrix anyone can sort).
// Deterministic: same jsonl in, byte-identical csv out.

import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../..");

export const COLUMNS = [
  "model",
  "task",
  "suite",
  "attempt",
  "pass",
  "status",
  "latency_ms",
  "tokens_in",
  "tokens_out",
  "reasoning_tokens",
  "cost_usd",
  "finish",
  "substituted",
  "run_at",
  "raw",
  "body",
  "detail",
];

const cell = (v) => {
  if (v === null || v === undefined) return "";
  const s = String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

export function toCsv(rows) {
  const sorted = [...rows].sort(
    (a, b) =>
      a.model.localeCompare(b.model) ||
      a.task.localeCompare(b.task) ||
      (a.attempt ?? 0) - (b.attempt ?? 0),
  );
  return [COLUMNS.join(","), ...sorted.map((r) => COLUMNS.map((c) => cell(r[c])).join(","))].join("\n") + "\n";
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const rows = readFileSync(join(ROOT, "data/results.jsonl"), "utf8")
    .split("\n")
    .filter(Boolean)
    .map((l) => JSON.parse(l));
  writeFileSync(join(ROOT, "data/results.csv"), toCsv(rows));
  console.log(`wrote data/results.csv (${rows.length} rows, ${new Set(rows.map((r) => r.slug)).size} models)`);
}
