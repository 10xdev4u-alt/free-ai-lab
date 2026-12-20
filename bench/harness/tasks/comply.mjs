import { fenced } from "../lib/grade.mjs";

export const comply = {
  id: "comply-ok",
  suite: "a",
  attempts: 1,
  maxTokens: 512,
  messages: () => [{ role: "user", content: "Reply with exactly OK and nothing else." }],
  grade: (rec) => {
    const got = fenced(rec.content).replace(/[.\s]+$/, "");
    return { pass: got === "OK", detail: `got=${JSON.stringify(got.slice(0, 40))}` };
  },
};
