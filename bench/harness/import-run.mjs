#!/usr/bin/env node
// One-time import: fold the completed measurement run (~/.capy/work/bench, 2026-12-20
// 02:11–03:50 UTC) into this repository's layout. Kept for provenance — it is the
// only file that knows how the run directory was shaped.
//
//   node bench/harness/import-run.mjs --from ~/.capy/work/bench

import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, "../..");
const MODELS = JSON.parse(readFileSync(join(HERE, "models.json"), "utf8")).models;

const from = process.argv[process.argv.indexOf("--from") + 1];
if (!from) throw new Error("usage: node import-run.mjs --from <run dir>");

// short ids used in that run -> slugs used here
const SHORT_OF = new Map(MODELS.map((m) => [m.slug, m.slug]));
SHORT_OF.set("nemotron-3.5-lightning-free", "nemotron");
SHORT_OF.set("beam-contributor", "beam");
SHORT_OF.set("subq-savant-1.4", "savant");
SHORT_OF.set("glyph-cluster", "glyph");
SHORT_OF.set("arrow-2.5", "arrow");
const SLUG_OF_SHORT = new Map([...SHORT_OF].map(([slug, short]) => [short, slug]));

const TASK_OF_LABEL = {
  "lat-s": { task: "latency-short", attemptFromIndex: true },
  "lat-l": { task: "latency-long", attemptFromIndex: true },
  merge: { task: "code-merge" },
  bugfix: { task: "code-bugfix" },
  bash: { task: "code-bash" },
  tool: { task: "tool-call" },
  needle: { task: "needle" },
};

const rows = readFileSync(join(from, "results.jsonl"), "utf8")
  .split("\n")
  .filter(Boolean)
  .map((l) => JSON.parse(l));

const calls = rows.filter((r) => r.key && !r.key.includes("-check"));
const checks = rows.filter((r) => r.key && r.key.includes("-check"));

// Check rows follow their call row, so pairing them per key in file order is exact.
const checkQueue = new Map();
for (const c of checks) {
  const list = checkQueue.get(c.key) ?? [];
  list.push(c);
  checkQueue.set(c.key, list);
}

// A verdict is re-derived from the raw body by the repo's own grader; the check rows
// are only used for the tasks whose evidence is a command's stdout, not a body.
const rawIndex = new Map();
for (const file of readdirSync(join(from, "raw"))) {
  const m = file.match(/^(.+?)-(lat-[sl]\d|merge|bugfix|bash|tool|needle)-(\d+)\.json$/);
  if (!m) continue;
  const key = `${m[1]}|${m[2]}`;
  const list = rawIndex.get(key) ?? [];
  list.push({ file, seq: Number(m[3]) });
  rawIndex.set(key, list);
}
for (const list of rawIndex.values()) list.sort((a, b) => a.seq - b.seq);

const byKey = new Map();
for (const c of calls) {
  const list = byKey.get(c.key) ?? [];
  list.push(c);
  byKey.set(c.key, list);
}

const out = [];
let stubs = 0;

for (const [key, list] of byKey) {
  const parts = key.split("|");
  const [short, label] = parts;
  const index = parts[2] ?? null;
  const slug = SLUG_OF_SHORT.get(short);
  const spec = TASK_OF_LABEL[label.replace(/\d+$/, "")];
  if (!slug || !spec) continue;

  const raws = rawIndex.get(`${short}|${index === null ? label : label + index}`) ?? [];
  list.sort((a, b) => String(a.t).localeCompare(String(b.t)));

  list.forEach((call, i) => {
    const attempt = spec.attemptFromIndex ? Number(index) + 1 : i + 1;
    const rawRel = `data/raw/${slug}/${spec.task}-${attempt}.json`;
    mkdirSync(dirname(join(ROOT, rawRel)), { recursive: true });

    const source = spec.attemptFromIndex ? raws[0] : raws[i];
    if (source) {
      copyFileSync(join(from, "raw", source.file), join(ROOT, rawRel));
    } else {
      writeFileSync(
        join(ROOT, rawRel),
        JSON.stringify({ error: call.err ?? "no response body captured" }, null, 2) + "\n",
      );
      stubs++;
    }

    const check = (checkQueue.get(`${short}|${label}-check`) ?? [])[i] ?? null;

    out.push({
      model: call.model,
      slug,
      task: spec.task,
      suite: spec.task.startsWith("latency") || spec.task.startsWith("comply") || spec.task === "tool-call" ? "a" : "b",
      attempt,
      pass: null, // regrade.mjs decides every verdict from the stored body
      status: call.status ?? 0,
      latency_ms: call.wall ?? 0,
      tokens_in: call.promptTokens ?? null,
      tokens_out: call.completionTokens ?? null,
      reasoning_tokens: call.reasoningTokens ?? null,
      cost_usd: typeof call.cost === "number" ? call.cost : null,
      finish: call.finish ?? null,
      returned_model: call.model ?? null,
      substituted: null,
      detail: check ? "imported verdict: " + (check.verdict ?? check.pass ?? check.ok ?? "") : null,
      error: call.err ?? null,
      run_at: call.t,
      raw: rawRel,
    });
  });
}

out.sort((a, b) => String(a.run_at).localeCompare(String(b.run_at)));
writeFileSync(join(ROOT, "data/results.jsonl"), out.map((r) => JSON.stringify(r)).join("\n") + "\n");

console.log(`imported ${out.length} cells across ${new Set(out.map((r) => r.slug)).size} models, ${stubs} without a response body`);
for (const task of [...new Set(out.map((r) => r.task))].sort()) {
  console.log(`  ${task.padEnd(15)} ${out.filter((r) => r.task === task).length}`);
}
