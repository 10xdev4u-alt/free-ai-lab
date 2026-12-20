#!/usr/bin/env node
// Benchmark runner.
//
//   node run.mjs                          # every model, both suites
//   node run.mjs --suite a                # cheap probes only
//   node run.mjs --models beam-contributor,auto-chat
//   node run.mjs --resume                 # fill holes, leave recorded cells alone
//   node run.mjs --retry-failed           # redo the cells that errored
//
// One request at a time, on purpose: these numbers are latency measurements, and
// concurrency would make them a measurement of our own scheduling.

import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { chat } from "./lib/gateway.mjs";
import { tasksFor } from "./tasks/index.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, "../..");
const MODELS = JSON.parse(readFileSync(join(HERE, "models.json"), "utf8")).models;

function parseArgs(argv) {
  const opts = { suite: "all", models: "all", tasks: null, attempt: null, resume: false, retryFailed: false, pause: 0 };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--resume") opts.resume = true;
    else if (a === "--retry-failed") { opts.resume = true; opts.retryFailed = true; }
    else if (a.startsWith("--suite")) opts.suite = argv[++i];
    else if (a.startsWith("--models")) opts.models = argv[++i];
    else if (a.startsWith("--tasks")) opts.tasks = argv[++i].split(",");
    else if (a.startsWith("--attempt")) opts.attempt = Number(argv[++i]);
    else if (a.startsWith("--pause")) opts.pause = Number(argv[++i]);
    else throw new Error(`unknown argument: ${a}`);
  }
  return opts;
}

const opts = parseArgs(process.argv.slice(2));
const RESULTS = join(ROOT, "data/results.jsonl");
const RAW = join(ROOT, "data/raw");
const SCRATCH = join(ROOT, "data/.scratch");
const FIXTURES = join(HERE, "fixtures");

const wanted = opts.models === "all" ? MODELS : MODELS.filter((m) => opts.models.split(",").includes(m.slug));
if (!wanted.length) throw new Error(`no model matched --models ${opts.models}`);

let tasks = tasksFor(opts.suite);
if (opts.tasks) tasks = tasks.filter((t) => opts.tasks.includes(t.id));

// --resume fills holes: any recorded cell stands, including one that timed out,
// because a timeout is a measurement too. --retry-failed redoes the non-200 cells.
function alreadyRecorded(slug, task, attempt) {
  if (!opts.resume || !existsSync(RESULTS)) return false;
  return readFileSync(RESULTS, "utf8")
    .split("\n")
    .filter(Boolean)
    .some((line) => {
      try {
        const row = JSON.parse(line);
        if (row.slug !== slug || row.task !== task || row.attempt !== attempt) return false;
        return opts.retryFailed ? row.status === 200 : true;
      } catch {
        return false;
      }
    });
}

mkdirSync(RAW, { recursive: true });
mkdirSync(SCRATCH, { recursive: true });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let ran = 0;
let skipped = 0;
const failures = [];

for (const model of wanted) {
  const modelRaw = join(RAW, model.slug);
  mkdirSync(modelRaw, { recursive: true });
  console.log(`\n=== ${model.slug}`);

  for (const task of tasks) {
    const attempts = opts.attempt ? [opts.attempt] : Array.from({ length: task.attempts ?? 1 }, (_, i) => i + 1);

    for (const attempt of attempts) {
      if (alreadyRecorded(model.slug, task.id, attempt)) {
        skipped++;
        console.log(`  ${task.id}#${attempt} skip (already recorded)`);
        continue;
      }

      const rec = await chat({
        model: model.id,
        messages: task.messages(),
        maxTokens: task.maxTokens,
        tools: task.tools,
      });

      const rawRel = `data/raw/${model.slug}/${task.id}-${attempt}.json`;
      const rawText = rec.raw ?? JSON.stringify({ error: rec.error });
      writeFileSync(join(ROOT, rawRel), rawText);

      // What came back decides whether there is anything to grade at all.
      let body = "json";
      let parsed = null;
      try {
        parsed = JSON.parse(rawText);
      } catch {
        parsed = null;
      }
      if (!rawText.trim()) body = "empty";
      else if (!parsed) body = "truncated";
      else if (!Array.isArray(parsed.choices) || !parsed.choices.length) body = "error";

      let graded = { pass: null, detail: rec.error ?? "no verdict" };
      if (body !== "json") {
        graded = { pass: null, detail: body === "empty" ? "empty response body" : body === "truncated" ? "body cut off mid-stream" : "gateway error payload" };
      } else if (rec.status === 200 && !rec.error) {
        try {
          graded = task.grade(rec, { fixtures: FIXTURES, scratch: join(SCRATCH, `${model.slug}-${task.id}-${attempt}`) });
        } catch (e) {
          graded = { pass: false, detail: `grader error: ${e.message}` };
        }
      }

      const row = {
        model: model.id,
        slug: model.slug,
        task: task.id,
        suite: task.suite,
        attempt,
        pass: graded.pass,
        body,
        status: rec.status,
        latency_ms: rec.latencyMs,
        tokens_in: rec.usage?.prompt_tokens ?? null,
        tokens_out: rec.usage?.completion_tokens ?? null,
        reasoning_tokens: rec.usage?.reasoning_tokens ?? null,
        cost_usd: rec.usage?.cost_usd ?? null,
        finish: rec.finish ?? null,
        returned_model: rec.returnedModel ?? null,
        substituted: rec.substituted ?? null,
        detail: graded.detail ?? null,
        error: rec.error ?? null,
        run_at: rec.runAt,
        raw: rawRel,
      };
      appendFileSync(RESULTS, JSON.stringify(row) + "\n");
      ran++;

      const verdict = graded.pass === true ? "PASS" : graded.pass === false ? "FAIL" : "n/a ";
      console.log(`  ${task.id}#${attempt} ${verdict} ${rec.status} ${(row.latency_ms / 1000).toFixed(1)}s ${graded.detail ?? ""}`);
      if (graded.pass === false) failures.push(`${model.slug}/${task.id}#${attempt}`);

      if (opts.pause) await sleep(opts.pause);
    }
  }
}

console.log(`\ndone: ${ran} cells run, ${skipped} skipped, ${failures.length} graded failures`);
if (failures.length) console.log(`failures:\n  ${failures.join("\n  ")}`);
