import { fenced } from "../lib/grade.mjs";

export const complyOk = {
  id: "comply-ok",
  suite: "a",
  attempts: 1,
  maxTokens: 2000,
  messages: () => [{ role: "user", content: "Reply with exactly OK and nothing else." }],
  grade: (rec) => {
    const got = fenced(rec.content).replace(/[.\s]+$/, "");
    return { pass: got === "OK", detail: `got=${JSON.stringify(got.slice(0, 40))}` };
  },
};

export const complyCode = {
  id: "comply-code",
  suite: "a",
  attempts: 1,
  maxTokens: 2000,
  messages: () => [
    { role: "user", content: "Output only this Python line, no prose and no fences:\nprint(40+2)" },
  ],
  grade: (rec) => {
    // A fence is forgiven here but nothing else is: no prose, no commentary.
    const got = String(rec.content ?? "").replace(/```[a-z]*/g, "").trim();
    return { pass: got === "print(40+2)", detail: `got=${JSON.stringify(got.slice(0, 40))}` };
  },
};
