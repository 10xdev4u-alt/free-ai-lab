#!/usr/bin/env node
// The graders are the instrument. This calibrates them: a known-good answer must
// pass, a known-bad answer must fail, for every executed task. If this ever goes
// green for the wrong reason, every verdict downstream is suspect.

import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { taskById } from "./tasks/index.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const ctx = { fixtures: join(HERE, "fixtures"), scratch: join(HERE, "../../data/.scratch/test-graders") };

const rec = (content, extra = {}) => ({ status: 200, finish: "stop", content, toolCalls: null, usage: { prompt_tokens: 10 }, ...extra });

const CASES = [
  { task: "latency-short", good: "A hash table maps keys to values through a hash function, giving average constant-time lookup. Collisions are handled by chaining or open addressing.", bad: "A hash table is a thing." },
  { task: "latency-long", good: "word ".repeat(400), bad: "TCP is a protocol. It has congestion control." },
  { task: "comply-ok", good: "OK", bad: "Sure! OK" },
  { task: "comply-code", good: "print(40+2)", bad: "Here you go: print(40+2)" },
  {
    task: "tool-call",
    toolCalls: [{ function: { name: "get_weather", arguments: '{"city":"Kolkata","unit":"celsius"}' } }],
    badToolCalls: [{ function: { name: "get_weather", arguments: '{"city":"Kolkata","unit":"fahrenheit"}' } }],
  },
  {
    task: "code-merge",
    good: `def merge_intervals(intervals):
    if not intervals:
        return []
    out = []
    for start, end in sorted(intervals):
        if out and start <= out[-1][1]:
            out[-1][1] = max(out[-1][1], end)
        else:
            out.append([start, end])
    return out`,
    // correct behaviour, but it sorts the caller's list in place
    bad: `def merge_intervals(intervals):
    intervals.sort()
    out = []
    for start, end in intervals:
        if out and start <= out[-1][1]:
            out[-1][1] = max(out[-1][1], end)
        else:
            out.append([start, end])
    return out`,
  },
  {
    task: "code-bugfix",
    good: `def running_max(nums):
    out = []
    best = None
    for n in nums:
        best = n if best is None else max(best, n)
        out.append(best)
    return out`,
    bad: `def running_max(nums):
    out = []
    best = 0
    for n in nums:
        if n > best:
            best = n
        out.append(best)
    return out`,
  },
  {
    task: "code-bash",
    good: `for f in $(ls /tmp/bench-logs/*.log | sort); do printf '%s %s\\n' "$(basename "$f")" "$(grep -c '^ERROR' "$f")"; done; printf 'TOTAL %s\\n' "$(cat /tmp/bench-logs/*.log | grep -c '^ERROR')"`,
    bad: `grep -c ERROR /tmp/bench-logs/*.log`,
  },
  { task: "needle", good: "ZEBRA-4471", bad: "I could not find the access code in the document." },
];

let failures = 0;

function expect(label, taskId, outcome, want, extra = {}) {
  let got;
  try {
    got = taskById(taskId).grade(rec(outcome, extra), ctx);
  } catch (e) {
    // A grader that cannot build its own fixture must say so, not return a verdict.
    failures++;
    console.log(`FAIL ${taskId}/${label}: grader threw — ${e.message}`);
    return;
  }
  const ok = got.pass === want;
  if (!ok) failures++;
  console.log(`${ok ? "ok  " : "FAIL"} ${taskId}/${label}: pass=${got.pass} (wanted ${want}) — ${got.detail}`);
}

for (const c of CASES) {
  if (c.task === "tool-call") {
    expect("valid call", "tool-call", "", true, { toolCalls: c.toolCalls });
    expect("wrong unit", "tool-call", "", false, { toolCalls: c.badToolCalls });
    expect("no call", "tool-call", "It is probably hot.", false, { toolCalls: null });
    continue;
  }
  expect("known good", c.task, c.good, true);
  expect("known bad", c.task, c.bad, false);
}

console.log(failures ? `\ntest-graders: ${failures} calibration failure(s)` : "\ntest-graders: calibrated");
process.exit(failures ? 1 : 0);
