import { complyCode, complyOk } from "./comply.mjs";
import { codeTasks } from "./code.mjs";
import { latencyLong, latencyShort } from "./latency.mjs";
import { needle } from "./needle.mjs";
import { toolCall } from "./tool.mjs";

/** Suite a: cheap probes of responsiveness, format compliance and tool use. */
export const SUITE_A = [latencyShort, latencyLong, complyOk, complyCode, toolCall];

/** Suite b: tasks whose verdict comes from running the model's output. */
export const SUITE_B = [...codeTasks, needle];

export const ALL_TASKS = [...SUITE_A, ...SUITE_B];

export function tasksFor(suite) {
  if (suite === "a") return SUITE_A;
  if (suite === "b") return SUITE_B;
  return ALL_TASKS;
}

export function taskById(id) {
  const task = ALL_TASKS.find((t) => t.id === id);
  if (!task) throw new Error(`unknown task: ${id}`);
  return task;
}
