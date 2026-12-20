#!/usr/bin/env node
// Derive the tables in the README from data/results.jsonl, so nothing in the
// prose is typed by hand and the numbers can be re-checked in one command.
//
//   node bench/harness/summarize.mjs                 # markdown tables
//   node bench/harness/summarize.mjs --update-readme # rewrite README's blocks
//   node bench/harness/summarize.mjs --json          # machine-readable

import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const rows = readFileSync(join(ROOT, "data/results.jsonl"), "utf8")
  .split("\n")
  .filter(Boolean)
  .map((l) => JSON.parse(l));

const models = JSON.parse(readFileSync(join(ROOT, "bench/harness/models.json"), "utf8")).models;
const ORDER = ["latency-short", "latency-long", "comply-ok", "comply-code", "tool-call", "code-merge", "code-bash", "code-bugfix", "needle"];
const SHORT = {
  "latency-short": "short",
  "latency-long": "long",
  "comply-ok": "ok",
  "comply-code": "line",
  "tool-call": "tool",
  "code-merge": "merge",
  "code-bash": "bash",
  "code-bugfix": "bugfix",
  needle: "needle",
};

const median = (xs) => {
  const a = [...xs].sort((x, y) => x - y);
  if (!a.length) return null;
  const m = Math.floor(a.length / 2);
  return a.length % 2 ? a[m] : Math.round((a[m - 1] + a[m]) / 2);
};
const fmt = (v, unit = "") => (v === null || v === undefined ? "—" : `${v}${unit}`);

const perModel = [];
for (const model of models) {
  const mine = rows.filter((r) => r.slug === model.slug);
  const cells = {};
  for (const task of ORDER) {
    const cellRows = mine.filter((r) => r.task === task);
    const graded = cellRows.filter((r) => r.pass !== null);
    const passed = graded.filter((r) => r.pass).length;
    cells[task] = { passed, graded: graded.length, total: cellRows.length, rate: graded.length ? passed / graded.length : null };
  }
  const short = mine.filter((r) => r.task === "latency-short" && r.pass && r.latency_ms);
  const long = mine.filter((r) => r.task === "latency-long" && r.pass && r.latency_ms);
  const tps = (list) =>
    median(list.filter((r) => r.tokens_out && r.tokens_out >= 50).map((r) => Math.round((r.tokens_out / r.latency_ms) * 1000)));
  perModel.push({
    slug: model.slug,
    label: model.label,
    family: model.family,
    cells,
    short_p50_s: short.length ? +(median(short.map((r) => r.latency_ms)) / 1000).toFixed(1) : null,
    long_p50_s: long.length ? +(median(long.map((r) => r.latency_ms)) / 1000).toFixed(1) : null,
    tps_short: tps(short),
    tps_long: tps(long),
    total_cost_usd: +mine.reduce((s, r) => s + (r.cost_usd ?? 0), 0).toFixed(6),
    empty_replies: mine.filter((r) => r.status >= 400 || r.status === 0).length,
  });
}

const icon = (c) => {
  if (!c.graded) return "·";
  if (c.rate === 1) return `**${c.passed}/${c.graded}**`;
  if (c.rate === 0) return `0/${c.graded}`;
  return `${c.passed}/${c.graded}`;
};

const matrix = [
  `| model | ${ORDER.map((t) => SHORT[t]).join(" | ")} | short p50 | long p50 | tok/s | cost |`,
  `|---|${ORDER.map(() => "---").join("|")}|---|---|---|---|`,
  ...perModel.map(
    (m) =>
      `| \`${m.slug}\` | ${ORDER.map((t) => icon(m.cells[t])).join(" | ")} | ${fmt(m.short_p50_s, " s")} | ${fmt(m.long_p50_s, " s")} | ${m.tps_short ?? "—"}/${m.tps_long ?? "—"} | ${m.total_cost_usd ? `$${m.total_cost_usd}` : "0"} |`,
  ),
];

const taskTotals = ORDER.map((task) => {
  const cellRows = rows.filter((r) => r.task === task);
  const graded = cellRows.filter((r) => r.pass !== null);
  return {
    task,
    passed: graded.filter((r) => r.pass).length,
    graded: graded.length,
    inconclusive: cellRows.length - graded.length,
    median_s: median(cellRows.filter((r) => r.latency_ms > 0).map((r) => r.latency_ms)) / 1000,
  };
});

const byTask = [
  "| task | passed | inconclusive | median wall |",
  "|---|---|---|---|",
  ...taskTotals.map((t) => `| ${SHORT[t.task]} | ${t.passed}/${t.graded} | ${t.inconclusive} | ${t.median_s.toFixed(1)} s |`),
  "",
  `${rows.length} requests: ${rows.filter((r) => r.pass === true).length} passed, ${rows.filter((r) => r.pass === false).length} failed, ${rows.filter((r) => r.pass === null).length} inconclusive (a transport or upstream error left nothing to grade).`,
  "",
].join("\n");

if (process.argv.includes("--update-readme")) {
  const readmePath = join(ROOT, "README.md");
  const readme = readFileSync(readmePath, "utf8");
  const next = readme
    .replace(/(<!-- matrix:start -->\n)[\s\S]*?(<!-- matrix:end -->)/, `$1${matrix.join("\n")}\n\n$2`)
    .replace(/(<!-- tasks:start -->\n)[\s\S]*?(<!-- tasks:end -->)/, `$1${byTask}\n$2`);
  writeFileSync(readmePath, next);
  console.log(next === readme ? "README.md already matches data/results.jsonl" : "README.md tables regenerated from data/results.jsonl");
  process.exit(0);
}

if (process.argv.includes("--json")) {
  console.log(JSON.stringify({ perModel, taskTotals, rows: rows.length }, null, 2));
} else {
  console.log("### Matrix (passed / graded)\n");
  console.log(matrix.join("\n"));
  console.log("\n### By task\n");
  console.log(byTask);
}
