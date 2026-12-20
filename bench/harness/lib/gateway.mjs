// Minimal OpenAI-compatible chat client with timing, capture, and cost accounting.
// Everything the grader sees about a request comes back through here.

export const GATEWAY =
  process.env.BENCH_GATEWAY ?? "http://127.0.0.1:3425/v1/chat/completions";

const CAP_MS = Number(process.env.BENCH_TIMEOUT_MS ?? 180_000);

const SECRET = [
  /\bfai_[A-Za-z0-9_-]{8,}/g,
  /\bak_[A-Za-z0-9_-]{8,}/g,
  /\bghp_[A-Za-z0-9]{8,}/g,
  /\bsk-[A-Za-z0-9_-]{8,}/g,
  /Bearer\s+[A-Za-z0-9._~+/=-]{8,}/gi,
];

/** Belt and braces: no credential shape survives into anything we persist. */
export function redact(s) {
  let out = String(s ?? "");
  for (const re of SECRET) out = out.replace(re, (m) => m.slice(0, 4) + "[REDACTED]");
  return out;
}

export async function chat({ model, messages, maxTokens = 512, tools, toolChoice }) {
  const body = { model, messages, max_tokens: maxTokens, stream: false };
  if (tools) {
    body.tools = tools;
    body.tool_choice = toolChoice ?? "auto";
  }

  const startedAt = Date.now();
  const rec = { runAt: new Date(startedAt).toISOString(), status: 0, latencyMs: 0 };

  try {
    const res = await fetch(GATEWAY, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(CAP_MS),
    });
    rec.latencyMs = Date.now() - startedAt;
    rec.status = res.status;
    const text = await res.text();
    rec.raw = text;

    let data = null;
    try {
      data = JSON.parse(text);
    } catch {
      rec.parseError = redact(text.slice(0, 300));
    }

    if (data) {
      const choice = data.choices?.[0];
      const msg = choice?.message ?? {};
      const promptTokens = data.usage?.prompt_tokens ?? null;
      const completionTokens = data.usage?.completion_tokens ?? null;
      rec.returnedModel = data.model ?? null;
      rec.substituted = Boolean(
        data.model && data.model !== model && !data.model.endsWith(String(model).split("/").pop()),
      );
      rec.finish = choice?.finish_reason ?? null;
      rec.content = typeof msg.content === "string" ? msg.content : "";
      rec.reasoningChars = (msg.reasoning_content ?? msg.reasoning ?? "").length;
      rec.toolCalls = msg.tool_calls ?? null;
      rec.usage = data.usage
        ? {
            prompt_tokens: promptTokens,
            completion_tokens: completionTokens,
            total_tokens: data.usage.total_tokens ?? null,
            reasoning_tokens: data.usage.completion_tokens_details?.reasoning_tokens ?? null,
            cost_usd: typeof data.usage.cost === "number" ? data.usage.cost : null,
          }
        : null;
      rec.error = data.error ? redact(JSON.stringify(data.error).slice(0, 300)) : null;
      if (completionTokens && rec.latencyMs > 0) {
        rec.tokensPerSec = +(completionTokens / (rec.latencyMs / 1000)).toFixed(1);
      }
    }
  } catch (e) {
    rec.latencyMs = Date.now() - startedAt;
    rec.error =
      e?.name === "TimeoutError"
        ? `TIMEOUT_${Math.round(CAP_MS / 1000)}s`
        : redact(String(e?.message ?? e)).slice(0, 200);
  }

  return rec;
}
