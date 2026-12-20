#!/usr/bin/env node
// The CI contract. No network, no dependencies, exits non-zero on the first violation.
//
//   node bench/harness/validate.mjs
//
// Checks: schema shape of every record, CSV/JSONL agreement, every record's raw
// file present and parseable, every raw file accounted for, the matrix complete,
// and no credential shape anywhere under data/.

import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { COLUMNS } from "./to-csv.mjs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const schema = JSON.parse(readFileSync(join(ROOT, "data/schema.json"), "utf8"));
const models = JSON.parse(readFileSync(join(ROOT, "bench/harness/models.json"), "utf8")).models;

const problems = [];
const fail = (msg) => problems.push(msg);

// --- a deliberately small JSON Schema subset: enough for schema.json, no more ------

function check(value, spec, path, defs) {
  if (spec.$ref) {
    const name = spec.$ref.replace(/^#\/\$defs\//, "");
    return check(value, defs[name], path, defs);
  }
  if (spec.anyOf) {
    const ok = spec.anyOf.some((s) => {
      const before = problems.length;
      check(value, s, path, defs);
      const passed = problems.length === before;
      problems.length = before;
      return passed;
    });
    if (!ok) fail(`${path}: matches none of anyOf`);
  }
  if (spec.const !== undefined && value !== spec.const) fail(`${path}: expected const ${spec.const}`);
  if (spec.enum && !spec.enum.includes(value)) fail(`${path}: ${JSON.stringify(value)} not in enum`);

  if (spec.type) {
    const types = Array.isArray(spec.type) ? spec.type : [spec.type];
    const actual = value === null ? "null" : Array.isArray(value) ? "array" : typeof value;
    const ok = types.some((t) => t === actual || (t === "integer" && Number.isInteger(value)));
    if (!ok) {
      fail(`${path}: expected ${types.join("|")}, got ${actual}`);
      return;
    }
  }
  if (typeof value === "string" && spec.pattern && !new RegExp(spec.pattern).test(value)) {
    fail(`${path}: ${JSON.stringify(value)} does not match ${spec.pattern}`);
  }
  if (typeof value === "number") {
    if (spec.minimum !== undefined && value < spec.minimum) fail(`${path}: ${value} < minimum ${spec.minimum}`);
    if (spec.maximum !== undefined && value > spec.maximum) fail(`${path}: ${value} > maximum ${spec.maximum}`);
  }
  if (value && typeof value === "object" && !Array.isArray(value)) {
    for (const key of spec.required ?? []) if (!(key in value)) fail(`${path}: missing required "${key}"`);
    for (const [key, sub] of Object.entries(spec.properties ?? {})) {
      if (key in value && value[key] !== undefined) check(value[key], sub, `${path}.${key}`, defs);
    }
    if (spec.additionalProperties === false) {
      for (const key of Object.keys(value)) {
        if (!(spec.properties ?? {})[key]) fail(`${path}: unexpected property "${key}"`);
      }
    }
  }
  if (Array.isArray(value) && spec.items) value.forEach((v, i) => check(v, spec.items, `${path}[${i}]`, defs));
}

// --- records ----------------------------------------------------------------------

const records = readFileSync(join(ROOT, "data/results.jsonl"), "utf8")
  .split("\n")
  .filter(Boolean)
  .map((line) => JSON.parse(line));

records.forEach((rec, i) => check(rec, schema, `record[${i}]`, schema.$defs ?? {}));

const seen = new Set();
for (const rec of records) {
  const key = `${rec.slug}/${rec.task}#${rec.attempt}`;
  if (seen.has(key)) fail(`duplicate cell: ${key}`);
  seen.add(key);
  if (!models.some((m) => m.slug === rec.slug)) fail(`${key}: slug is not in models.json`);
  if (!existsSync(join(ROOT, rec.raw))) fail(`${key}: raw file missing (${rec.raw})`);
}

for (const rec of records) {
  const path = join(ROOT, rec.raw);
  if (!existsSync(path)) continue;
  const text = readFileSync(path, "utf8");
  let body = null;
  try {
    body = JSON.parse(text);
  } catch {
    body = null;
  }

  // An ungradeable body is a state in the record, not a hole in the matrix.
  const actual = !text.trim()
    ? "empty"
    : body === null
      ? "truncated"
      : Array.isArray(body.choices) && body.choices.length
        ? "json"
        : "error";

  if (rec.body !== actual) fail(`${rec.raw}: recorded body=${rec.body}, file is ${actual}`);
  if (actual !== "json" && rec.pass !== null) fail(`${rec.raw}: body=${actual} cannot carry a verdict, pass=${rec.pass}`);
  if (actual === "truncated" && !text.trimStart().startsWith("{")) {
    fail(`${rec.raw}: unparseable body that does not even look like JSON`);
  }
  if (actual === "json") check(body, { $ref: "#/$defs/rawResponse" }, rec.raw, schema.$defs ?? {});
}

// --- every raw file belongs to a record --------------------------------------------

const referenced = new Set(records.map((r) => r.raw));
for (const slug of readdirSync(join(ROOT, "data/raw"))) {
  for (const file of readdirSync(join(ROOT, "data/raw", slug))) {
    const rel = `data/raw/${slug}/${file}`;
    if (!referenced.has(rel)) fail(`${rel}: raw file has no record in results.jsonl`);
  }
}

// --- the flat matrix agrees with the record ---------------------------------------

const csvPath = join(ROOT, "data/results.csv");
if (!existsSync(csvPath)) {
  fail("data/results.csv is missing (run: node bench/harness/to-csv.mjs)");
} else {
  const lines = readFileSync(csvPath, "utf8").trim().split("\n");
  if (lines[0].split(",").join(",") !== COLUMNS.join(",")) fail("results.csv header differs from to-csv COLUMNS");
  if (lines.length - 1 !== records.length) fail(`results.csv has ${lines.length - 1} rows, results.jsonl has ${records.length}`);
  for (const [i, line] of lines.slice(1).entries()) {
    if (line.split(",").length < COLUMNS.length) fail(`results.csv row ${i + 2}: too few columns`);
    if (/\bNaN\b|Infinity/.test(line)) fail(`results.csv row ${i + 2}: non-finite number`);
  }
}

// --- the matrix is complete -------------------------------------------------------

const REQUIRED = {
  "latency-short": 3,
  "latency-long": 3,
  "comply-ok": 1,
  "comply-code": 1,
  "tool-call": 1,
  "code-merge": 1,
  "code-bash": 1,
  "code-bugfix": 1,
  needle: 1,
};
for (const model of models) {
  for (const [task, count] of Object.entries(REQUIRED)) {
    for (let attempt = 1; attempt <= count; attempt++) {
      if (!seen.has(`${model.slug}/${task}#${attempt}`)) fail(`matrix hole: ${model.slug}/${task}#${attempt}`);
    }
  }
}

// --- no credential shapes in the data tree ----------------------------------------

const SECRETS = [/\bfai_[A-Za-z0-9_-]{8,}/, /\bak_[A-Za-z0-9_-]{8,}/, /\bghp_[A-Za-z0-9]{8,}/, /\bsk-[A-Za-z0-9_-]{12,}/, /Bearer\s+[A-Za-z0-9._~+/=-]{12,}/];
function walk(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) walk(path);
    else if (/\.(json|jsonl|csv)$/.test(entry.name)) {
      const text = readFileSync(path, "utf8");
      for (const re of SECRETS) if (re.test(text)) fail(`${relative(ROOT, path)}: matches credential pattern ${re}`);
    }
  }
}
walk(join(ROOT, "data"));

if (problems.length) {
  console.error(`validate: ${problems.length} problem(s)`);
  for (const p of problems) console.error(`  - ${p}`);
  process.exit(1);
}

console.log(
  `validate: ok — ${records.length} records, ${new Set(records.map((r) => r.slug)).size} models, ${records.filter((r) => r.pass === true).length} pass, ${records.filter((r) => r.pass === false).length} fail, ${records.filter((r) => r.pass === null).length} inconclusive`,
);
