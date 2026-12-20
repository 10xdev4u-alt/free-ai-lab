// Graders. Every code task is decided by executing it, never by reading it.

import { execFileSync } from "node:child_process";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const EXEC_TIMEOUT_MS = 20_000;

/** Drop a fenced block if the model wrapped its answer. */
export function fenced(s) {
  const text = String(s ?? "").trim();
  const block = text.match(/```[a-zA-Z]*\n([\s\S]*?)```/);
  return block ? block[1].trim() : text;
}

/** The code a model meant to send: fenced block if present, else bare text. */
export function codeOf(s) {
  return fenced(s);
}

/** Last non-empty line — a one-liner pipeline, or the tail of an explanation. */
export function lastLine(s) {
  const lines = fenced(s).split("\n").filter((l) => l.trim());
  return lines.length ? lines[lines.length - 1].trim() : "";
}

/** Write `files` into a scratch dir and run `python3 <testFile>` there. */
export function runPython({ files, testFile, test, scratchDir }) {
  rmSync(scratchDir, { recursive: true, force: true });
  mkdirSync(scratchDir, { recursive: true });
  for (const [name, body] of Object.entries(files)) {
    writeFileSync(join(scratchDir, name), body + "\n");
  }
  writeFileSync(join(scratchDir, testFile), test);
  try {
    const out = execFileSync("python3", [testFile], {
      cwd: scratchDir,
      timeout: EXEC_TIMEOUT_MS,
      encoding: "utf8",
    });
    return { ran: true, output: out.trim().replace(/\n/g, " | ") };
  } catch (e) {
    const detail = (e.stderr || e.message || "").toString().trim().replace(/\n/g, " | ");
    return { ran: false, output: detail.slice(0, 400) };
  }
}

/** Run a shell command and compare stdout to the expected block byte for byte. */
export function runBash({ command, cwd, expected }) {
  const candidates = [command.trim()];
  const lines = command
    .trim()
    .split("\n")
    .filter((l) => l.trim() && !l.trim().startsWith("#"));
  if (lines.length > 1) candidates.push(lines[lines.length - 1]);

  let last = "";
  for (const candidate of candidates) {
    try {
      const out = execFileSync("bash", ["-c", candidate], {
        cwd,
        timeout: EXEC_TIMEOUT_MS,
        encoding: "utf8",
      }).trim();
      last = out;
      if (out === expected) return { pass: true, output: out.slice(0, 400), command: candidate };
    } catch (e) {
      last = `EXIT_ERR: ${(e.stderr || e.message || "").toString().slice(0, 300)}`;
    }
  }
  return { pass: false, output: last.slice(0, 400), command: candidates[0] };
}

/** Pull "PASSCOUNT n / m" out of a test runner's stdout. */
export function passCount(output) {
  const m = String(output).match(/PASSCOUNT (\d+) \/ (\d+)/);
  return m ? { passed: Number(m[1]), total: Number(m[2]) } : null;
}
