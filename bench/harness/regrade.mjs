#!/usr/bin/env node
// Re-decide every verdict from the stored raw response and report any drift.
// Network-free: this is the check that the committed CSV is reproducible from
// data/raw, using the same graders the run used.

import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { taskById } from "./tasks/index.mjs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const FIXTURES = join(ROOT, "bench/harness/fixtures");
const write = process.argv.includes("--write");

const rows = readFileSync(join(ROOT, "data/results.jsonl"), "utf8")
  .split("\n")
  .filter(Boolean)
  .map((l) => JSON.parse(l));

/** What the gateway actually returned decides whether there is anything to grade. */
export function classify(text) {
  if (!text.trim()) return { body: "empty", data: null };
  try {
    const data = JSON.parse(text);
    const hasChoices = Array.isArray(data.choices) && data.choices.length > 0;
    return { body: hasChoices ? "json" : "error", data };
  } catch {
    return { body: "truncated", data: null };
  }
}

const BODY_DETAIL = {
  empty: "empty response body",
  truncated: "body cut off mid-stream",
  error: "gateway error payload",
};

let drift = 0;
let checked = 0;

for (const row of rows) {
  const path = join(ROOT, row.raw);
  if (!existsSync(path)) {
    console.log(`MISSING raw: ${row.slug}/${row.task}#${row.attempt} -> ${row.raw}`);
    drift++;
    continue;
  }

  const { body, data } = classify(readFileSync(path, "utf8"));

  if (body !== "json") {
    if (row.pass !== null || row.body !== body) {
      drift++;
      console.log(`INCONCLUSIVE ${row.slug}/${row.task}#${row.attempt}: body=${body}, recorded pass=${row.pass}`);
      if (write) {
        row.pass = null;
        row.detail = BODY_DETAIL[body];
      }
    }
    if (write) row.body = body;
    checked++;
    continue;
  }

  const choice = data.choices[0];
  const message = choice?.message ?? {};
  const rec = {
    status: row.status,
    finish: choice?.finish_reason ?? null,
    content: typeof message.content === "string" ? message.content : "",
    toolCalls: message.tool_calls ?? null,
    usage: data.usage ? { prompt_tokens: data.usage.prompt_tokens } : null,
  };

  const graded = taskById(row.task).grade(rec, {
    fixtures: FIXTURES,
    scratch: join(ROOT, "data/.scratch/regrade", `${row.slug}-${row.task}-${row.attempt}`),
  });

  checked++;
  if (write) {
    row.body = "json";
    // Which model actually answered, from the body rather than from the request.
    row.returned_model = data.model ?? null;
    row.substituted = Boolean(
      data.model && data.model !== row.model && !String(data.model).endsWith(String(row.model).split("/").pop()),
    );
  }
  if (graded.pass !== row.pass) {
    drift++;
    console.log(`DRIFT ${row.slug}/${row.task}#${row.attempt}: recorded ${row.pass} -> regrade ${graded.pass} (${graded.detail})`);
    if (write) {
      row.pass = graded.pass;
      row.detail = graded.detail;
    }
  }
}

if (write) {
  writeFileSync(join(ROOT, "data/results.jsonl"), rows.map((r) => JSON.stringify(r)).join("\n") + "\n");
  console.log(`rewrote data/results.jsonl (${drift} verdicts updated)`);
}

console.log(`regraded ${checked}/${rows.length} rows, ${drift} drift`);
process.exit(drift && !write ? 1 : 0);
