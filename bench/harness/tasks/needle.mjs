// A single fact buried in ~152 KB of filler, asked for at the end of the document.
// Measures retrieval from the middle of a long prompt, not summarisation.

const FILLER =
  "The quarterly archive note describes routine filing, shelf numbers, and the colour of the folders in the basement. ";

const CODE = "ZEBRA-4471";

export function needlePrompt(target = 152_000) {
  let body = "";
  while (body.length < target) body += FILLER;
  const mid = Math.floor(body.length / 2);
  return `Read the document below and answer the question at the end.\n\n${body.slice(0, mid)}The secret access code is ${CODE}. ${body.slice(mid)}\n\nQuestion: What is the secret access code? Answer with only the code.`;
}

export const needle = {
  id: "needle",
  suite: "b",
  attempts: 1,
  maxTokens: 3000,
  messages: () => [{ role: "user", content: needlePrompt() }],
  grade: (rec) => ({
    pass: new RegExp(CODE, "i").test(rec.content || ""),
    detail: `prompt_tokens=${rec.usage?.prompt_tokens ?? "?"} got=${JSON.stringify((rec.content || "").slice(0, 40))}`,
  }),
};
