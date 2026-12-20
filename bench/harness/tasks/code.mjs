import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { codeOf, lastLine, passCount, runBash, runPython } from "../lib/grade.mjs";

const TEST_MERGE = `
import copy as _copy
from sol import merge_intervals

cases = [
    ([[1,3],[2,6],[8,10],[15,18]], [[1,6],[8,10],[15,18]]),
    ([[1,4],[4,5]], [[1,5]]),
    ([[5,7]], [[5,7]]),
    ([], []),
    ([[6,8],[1,3],[2,4]], [[1,4],[6,8]]),
    ([[1,10],[2,3],[4,5]], [[1,10]]),
]
ok = 0
mutated = False
for a, want in cases:
    before = _copy.deepcopy(a)
    try:
        got = merge_intervals(a)
    except Exception as e:
        print("EXC", a, repr(e)); continue
    if a != before:
        mutated = True
    if got == want: ok += 1
    else: print("FAIL", a, "got", got, "want", want)
print("PASSCOUNT", ok, "/", len(cases))
print("MUTATED" if mutated else "NOMUTATE")
`;

const TEST_BUGFIX = `
from sol import running_max

cases = [([-5,-2,-9], [-5,-2,-2]), ([], []), ([1,3,2], [1,3,3]), ([-1], [-1]), ([0,-1], [0,0])]
ok = 0
for a, want in cases:
    try:
        got = running_max(a)
    except Exception as e:
        print("EXC", a, repr(e)); continue
    if got == want: ok += 1
    else: print("FAIL", a, "got", got, "want", want)
print("PASSCOUNT", ok, "/", len(cases))
`;

const BASH_EXPECTED = ["app-2026-01-01.log 2", "app-2026-01-02.log 1", "app-2026-01-03.log 0", "TOTAL 3"].join("\n");

const PROMPT_MERGE = `Write a Python function merge_intervals(intervals) that takes a list of [start, end] pairs and returns a list of merged overlapping intervals, sorted by start. Do not mutate the input.
Output ONLY the function, no prose, no markdown fences, no test code.`;

const PROMPT_BASH = `A directory /tmp/bench-logs contains files named app-YYYY-MM-DD.log. Each line is either "LEVEL message" or blank.
Write a single bash command (a pipeline on one line is fine) that prints, for every .log file, the file basename and the number of lines whose LEVEL is ERROR, then prints a final line "TOTAL <n>" with the sum across all files. Sort the per-file lines by filename.
Output ONLY the command, no prose, no markdown fences, no explanation.`;

const PROMPT_BUGFIX = `This Python function is wrong:
def running_max(nums):
    out = []
    best = 0
    for n in nums:
        if n > best:
            best = n
        out.append(best)
    return out
It fails this assertion: running_max([-5, -2, -9]) should be [-5, -2, -2] but it returns [0, 0, 0].
Fix the function so it is correct for all integer inputs, including all-negative lists and the empty list.
Output ONLY the corrected function, no prose, no markdown fences.`;

// The prompt names this absolute path, so the answers reference it. The grader
// therefore builds it — from the fixture in this repository, every time — instead
// of trusting whatever happens to be on the machine.
const BASH_DIR = "/tmp/bench-logs";

function bashSandbox(ctx) {
  const fixture = join(ctx.fixtures, "bench-logs");
  if (!existsSync(fixture)) {
    throw new Error(`missing bash fixture: ${fixture} (the grader cannot fabricate the input it claims to test)`);
  }
  rmSync(BASH_DIR, { recursive: true, force: true });
  mkdirSync(BASH_DIR, { recursive: true });
  for (const name of readdirSync(fixture)) {
    copyFileSync(join(fixture, name), join(BASH_DIR, name));
  }
  // Run from a scratch directory: nothing about the verdict depends on cwd, and
  // nothing the model wrote can land in the repository.
  return mkdtempSync(join(tmpdir(), "bench-bash-"));
}

export const codeMerge = {
  id: "code-merge",
  suite: "b",
  attempts: 1,
  maxTokens: 6000,
  messages: () => [{ role: "user", content: PROMPT_MERGE }],
  grade: (rec, ctx) => {
    const code = codeOf(rec.content);
    if (!/def merge_intervals/.test(code)) return { pass: false, detail: "no merge_intervals function in the reply" };
    const run = runPython({
      files: { "sol.py": code },
      testFile: "test_merge.py",
      test: TEST_MERGE,
      scratchDir: join(ctx.scratch, "merge"),
    });
    const counts = passCount(run.output);
    const mutated = /MUTATED/.test(run.output);
    return {
      pass: Boolean(counts && counts.passed === counts.total && !mutated),
      detail: run.ran ? `${counts ? `${counts.passed}/${counts.total}` : "no count"}${mutated ? " MUTATED input" : ""}` : run.output,
      code,
    };
  },
};

export const codeBugfix = {
  id: "code-bugfix",
  suite: "b",
  attempts: 1,
  maxTokens: 6000,
  messages: () => [{ role: "user", content: PROMPT_BUGFIX }],
  grade: (rec, ctx) => {
    const code = codeOf(rec.content);
    if (!/def running_max/.test(code)) return { pass: false, detail: "no running_max function in the reply" };
    const run = runPython({
      files: { "sol.py": code },
      testFile: "test_bugfix.py",
      test: TEST_BUGFIX,
      scratchDir: join(ctx.scratch, "bugfix"),
    });
    const counts = passCount(run.output);
    return {
      pass: Boolean(counts && counts.passed === counts.total),
      detail: run.ran ? (counts ? `${counts.passed}/${counts.total}` : "no count") : run.output,
      code,
    };
  },
};

export const codeBash = {
  id: "code-bash",
  suite: "b",
  attempts: 1,
  maxTokens: 8000,
  messages: () => [{ role: "user", content: PROMPT_BASH }],
  grade: (rec, ctx) => {
    const command = lastLine(rec.content);
    const cwd = bashSandbox(ctx);
    let run;
    try {
      run = runBash({ command, cwd, expected: BASH_EXPECTED });
    } finally {
      rmSync(cwd, { recursive: true, force: true });
    }
    return {
      pass: run.pass,
      detail: run.pass ? "stdout matched" : `stdout=${JSON.stringify(run.output.slice(0, 160))}`,
      code: run.command,
    };
  },
};

export const codeTasks = [codeMerge, codeBash, codeBugfix];
