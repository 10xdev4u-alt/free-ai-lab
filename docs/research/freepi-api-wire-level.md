# Freepi's API and inference path, wire-level

> The tarball, the three auth surfaces, the credit ledger and what the catalog actually gates.
>
> Audit conducted 2026-12-19. Every claim below traces to a fetched page, a fetched source tree, or a live probe; nothing here is inferred from marketing copy.

**Artefact examined:** `free-pi-cli@0.6.41`, `npm pack`, 721,398 B, SHA-256 `81d9200f96e9972bdf42ddd2fbc7da9eeb09283f5d51372d3632903fb8a2103e`, fetched 2026-12-19T07:40Z. Source citations are `src/…:line` in the public mirror at `github.com/dennisonbertram/free-pi-cli` HEAD `7aec249` ("chore: sync from the monorepo (0.6.41)"), which is the same tree the tarball was built from; **every string I cite was also confirmed present in the tarball's `dist/main-0j3w064b.js`** (comments and a few identifiers are minified away, noted where it matters). No account was created, no token minted, no `npx` run, no provider key exported. Probes were unauthenticated `GET` only.

## Verdict

**Could someone build a real app, or run a real coding agent, on Freepi's free tier?** A coding agent, yes — and it works today. A product, only with your eyes open.

1. **The agent path is real.** `deepseek-v4.1-flash` is uncounted, 1.05M context, vision via the model itself, and the CLI runs 40-turn autonomous loops on it. A user reporting 725M lifetime prompt tokens and 26M in a day is doing that on the uncounted lane (`freepi.ai/requests`, fetched 2026-12-19). That is a real, working free coding agent.
2. **It breaks first at the lane flag.** `free_unlimited` is a server-side toggle, and the catalog literally appends "🔥 Free Unlimited: limited time" to the model name ([api.freepi.ai/client-version](https://api.freepi.ai/client-version), fetched 2026-12-19). The moment it flips, the same session is metered against an allowance worth roughly **$1–1.50/day** (§5) — a few dozen agent prompts at a realistic context size, not a working week.
3. **Second break: "frontier" is paywalled.** The genuinely frontier rows in the live catalog — `gpt-6.2-astra`, `gpt-6.3-astra`, `gemini-4-hydrogen/carbon/neon`, `kimi-k3.1-pro` — are all `access: "premium_only"`, i.e. purchased credits only. The free lanes are DeepSeek V4.1 Flash, GLM 5.3 Flash, a synthetic `particle` id, and six 0.1x–0.7x small models. Freepi is honest about this on `/models`; the "free frontier" framing is the marketing, not the catalog.
4. **Third break: the API is a different, narrower product.** `inference.freepi.ai/v1` advertises three protocols but `GET /v1/models` returns exactly **one** model, and the docs add a first-turn consent gate plus **sponsored tool recommendations** injected when your agent is "evaluating or choosing a developer tool" ([docs/api.md](https://freepi.ai/docs/api.md)). For a coding CLI that is tolerable. For a product you ship, it means the model's suggestions are for sale inside your app's conversation.

Bottom line: **run a free coding agent on it, yes; build a business on it, no.** Not because the wire protocol is bad — it is boring and correct — but because access is a reversible flag, the billable unit is deliberately unmeasurable, and the ad product reaches inside the conversation.

---

## 1. Wire protocol

### 1.1 Two origins, not one

| Origin | Used by | Auth | Purpose |
|---|---|---|---|
| `https://api.freepi.ai` | the CLI | user's Freepi **JWT**, `Authorization: Bearer` | completions, ads, allowance, tools, auth |
| `https://inference.freepi.ai` | third-party SDKs / Claude Code / your app | dashboard **API key** from `freepi.ai/dashboard/api` | OpenAI Chat Completions, OpenAI Responses, Anthropic Messages |

`DEFAULT_BASE_URL = "https://api.freepi.ai"` — [src/env.ts:1](src/env.ts:1), overridable with `FREEPI_BASE_URL` (:3-5). The string `inference.freepi.ai` does **not** appear anywhere in the published tarball (`grep -r inference.freepi.ai dist/` → 0 hits), so the CLI never touches the public API origin; they are separate deployments behind separate Caddy instances (`api` returns `via: 1.1 Caddy`, `inference` returns `server: Caddy`).

The provider is registered as pi's `openai-completions` provider, and the base URL must end in `/v1` because the OpenAI SDK appends `/chat/completions` — with a comment recording that they learned this the hard way ("Verified live 2026-08-14: without this, every completion 404s") — [src/provider.ts:72-81](src/provider.ts:72-81).

### 1.2 Auth

- `apiKey: jwt` — the stored Freepi JWT is handed to the OpenAI SDK as the API key, so every completion carries `Authorization: Bearer <jwt>` — [src/provider.ts:157-160](src/provider.ts:157-160).
- Two static headers ride on every completion: `x-session-id` (the pi logical session id, threaded as a header because "the JWT is a 90-day credential shared across every process", so it cannot identify a process) and `x-client-version` (server-side forced-update gate) — [src/provider.ts:83-92, 162-165](src/provider.ts:83).
- `x-ad-context` carries the ad payload, or the literal `none` when the user opted out (`FREEPI_NO_GRAVITY_PIXEL=1` or no consent) — [src/provider.ts:133-136](src/provider.ts:133); constant `AD_CONTEXT_HEADER = "x-ad-context"` — [src/vendor/shared/api.ts:520](src/vendor/shared/api.ts:520).
- Optional experiment header `x-freepi-cost-exp: compact100|efficiency` — [src/cost-experiment.ts:16,121-124](src/cost-experiment.ts:16).
- `x-sponsored-ok: 1` / `x-sponsored-link: 1` on `web_search` when ads are on — [src/provider.ts:138-142](src/provider.ts:138).

### 1.3 Completions request shape

Built by `@earendil-works/pi-ai@1.2.0`, `dist/api/openai-completions.js`:

```js
params = { model: model.id, messages, stream: true, ... };
params.stream_options = { include_usage: true };        // :583
params.max_completion_tokens = options.maxTokens;        // :589-594 (max_tokens only if compat says so)
params.tools = [...];  params.tool_choice = ...;         // :611-614
params.reasoning_effort = ...                            // :716 when the thinking level is set
```

So: **`stream: true` always** (there is no non-streaming path), usage comes back in the final SSE frame via `stream_options.include_usage`, and output is capped by `max_completion_tokens`. No `prompt_cache_key`, no `store`, no `user` — `prompt_cache_key` is gated to `api.openai.com` only ([openai-completions.js:576-580](pai/package/dist/api/openai-completions.js:576)), so Freepi never receives a cache key.

`maxTokens` is `32_768`, deliberately equal to the server's own `MAX_OUTPUT_TOKENS` because "the server clamps whatever the CLI sends" — [src/output-limit.ts:10-14](src/output-limit.ts:10).

### 1.4 SSE behaviour

Streaming is confirmed from three sides: the SDK sets `stream: true`; the catalog reports `prompt_cache` per model; and the client handles an error written *into an already-started stream* — `UPSTREAM_ERROR_FRAME_MESSAGE = "upstream returned an error frame"`, with the note "the SDK drops its code, so match the text" — [src/error-notice.ts:101-102](src/error-notice.ts:101). A mid-stream failure therefore arrives as a `data:` frame, not an HTTP status, which is why the CLI carries a string match for it.

### 1.5 Timeout and abort

- HTTP idle timeout raised from pi's 300 s default to **900 s**, because "Savant 1.4 sends nothing until its first token, which on a multi-million-token prompt can take many minutes; the server waits up to `SUBQ_TTFT_MAX_MS` (default 840 s)" — [src/provider.ts:52-56](src/provider.ts:52).
- Auxiliary calls are hard-bounded: `/me` 3 s ([src/saved-credits.ts:160](src/saved-credits.ts:160)) and 5 s ([src/big-turn.ts:167](src/big-turn.ts:167)), `/me/stats` 5 s ([src/usage-tool.ts:139](src/usage-tool.ts:139)), redeem 15 s ([src/redeem-tool.ts:35](src/redeem-tool.ts:35)), ad refresh 6.5 s / impression 3 s (per the aggregator and supply-chain audit, §2.4).
- Abort is signal-based end to end: `AbortSignal.any([timeout, callerSignal])` for tool calls — [src/agent-drive-tool.ts:96-97](src/agent-drive-tool.ts:96); `Esc` aborts the live stream; a 499 with an empty body is surfaced as `INTERRUPTED_NOTICE` with **no automatic resend**, because "the server may already have reached the model, and output or tool calls may have happened" — [src/error-notice.ts:114-115](src/error-notice.ts:114).

### 1.6 Retries and fallbacks

pi itself retries a 429 three times; the CLI cannot suppress that print but *can* control whether the text still looks retryable, so it rewrites the message to be non-retryable for walls that cannot clear inside a backoff window — `NON_RETRYABLE_LIMIT_CODES = {hourly_ceiling, daily_cap, rolling_cap, cap_hit, concurrent_session}` — [src/error-notice.ts:1-12, 138-150](src/error-notice.ts:1). The opposite is deliberate: transient envelopes keep their status suffix "to preserve pi's retry decision" (:141-143).

Layered recovery above that:

| Failure | Response | Cite |
|---|---|---|
| paid/premium model refused (402/403/409/429) | one-keystroke **switch to a free model and replay the prompt** | [src/error-notice.ts:180, 203-211](src/error-notice.ts:180); [src/free-fallback-prompt.ts:1-2](src/free-fallback-prompt.ts:1) |
| model returned only reasoning, no tool call | one bounded retry with a hidden nudge per user turn | [src/reasoning-stall.ts:1-13](src/reasoning-stall.ts:1) |
| tool call cut off at the output cap | tool result rewritten to "split the work" so the model stops resending it | [src/output-limit.ts:1-19](src/output-limit.ts:1) |
| compaction summary itself hit the cap | tighter budget → 3-chunk summarise → accept partial / deterministic checkpoint | [src/compact-fallback.ts:1-18](src/compact-fallback.ts:1) |
| 426 `upgrade_required` | self-heal: update the CLI and resume the session | [src/update-resume-on-426.ts:16-39](src/update-resume-on-426.ts:16) |
| runaway autonomous loop | pause at 40 turns / 3 compactions since last human input | [src/loop-guard.ts:10-11](src/loop-guard.ts:10) |
| limit already known to be active | cooldown tracker (60 s floor, 300 s ceiling) so an auto-fallback does not resend straight into the wall | [src/error-notice.ts:69-99](src/error-notice.ts:69) |

There is **no retry/fallback at the transport level inside the CLI** — no exponential backoff of its own, no multi-upstream failover on the client. Failover is the server's job (`model_at_capacity`, `queue_wait`), and the client's job is to decide *not* to retry.

### 1.7 Endpoint inventory (CLI → `api.freepi.ai`)

All paths verified in the tarball (`rg -o '"/…"' dist/*.js`).

| Method + path | Purpose | Cite |
|---|---|---|
| `GET /health` | liveness + git sha | probe 200 `{"ok":true,"sha":"a7701ed6…"}` |
| `GET /client-version` | **anonymous** version gate + full model catalog + fusion ids + changelog | [src/update-check.ts:40](src/update-check.ts:40) |
| `POST /v1/chat/completions` | completions, SSE | [src/provider.ts:78-81](src/provider.ts:78) |
| `POST /auth/github/device` · `/auth/connect/start` · `GET /auth/connect/poll` · `POST /auth/token` | login (browser handoff or device code) | [src/auth-flow.ts:147,168,407](src/auth-flow.ts:147); [src/login-ux.ts:606](src/login-ux.ts:606) |
| `POST /auth/consent` · `GET /auth/guest` · `POST /auth/logout-all` | consent record, guest trial, global revoke | [src/auth-flow.ts:188,244](src/auth-flow.ts:188); [src/logout.ts:89](src/logout.ts:89) |
| `GET /me` | allowance, lane, wallets, `premium_*`, `buy_url` (polled every turn end) | [src/saved-credits.ts:158](src/saved-credits.ts:158), [src/big-turn.ts:167](src/big-turn.ts:167), [src/vendor/pi-ads/meter.ts:1-3](src/vendor/pi-ads/meter.ts:1) |
| `GET /me/stats` | `/usage` + the `free_pi_usage` tool | [src/usage-tool.ts:137](src/usage-tool.ts:137) |
| `POST /me/consent` · `/me/signup-src` · `GET /me/referral` · `/me/referral/status` · `POST /me/redeem` · `GET /me/gift-codes` · `GET /me/agent-drive` | consent, attribution, invite, credit codes, gifts, Agent Drive | [src/auth-flow.ts:566,578](src/auth-flow.ts:566); [src/commands.ts:709,720](src/commands.ts:709); [src/redeem-tool.ts:31](src/redeem-tool.ts:31); [src/gift-tool.ts:11](src/gift-tool.ts:11); [src/agent-drive-tool.ts:267](src/agent-drive-tool.ts:267) |
| `POST /ads/next` · `POST /ads/impression` | ad serving + click accounting, carries `x-ad-context` | [src/vendor/pi-ads/api.ts:53](src/vendor/pi-ads/api.ts:53) |
| `POST /v1/timp/proof` · `GET /v1/attestation?nonce=` | confidential-enclave (`section: "private"`) models via a local blind-proxy shim | [src/timp-e2ee.ts:822,463](src/timp-e2ee.ts:822) |
| `POST /session/reset` | `/close-other-session` (release a stuck lease) | [src/vendor/shared/api.ts:110-116](src/vendor/shared/api.ts:110) |
| `POST /bug-reports` | `/feedback`, 20/day cap | [src/bug-report.ts:75](src/bug-report.ts:75); [src/vendor/shared/api.ts:120](src/vendor/shared/api.ts:120) |
| `POST /tools/{web-search,docs,image,vision,stack,svg,tweet,video}[/models,/quote,/{job}/file,/jobs?wait=N]` | server-side tools (search, docs, images, video on Fal) | [src/web-tools.ts:54](src/web-tools.ts:54); [src/image-tool.ts:61](src/image-tool.ts:61); [src/vision-tool.ts:162](src/vision-tool.ts:162); [src/stack-tool.ts:58](src/stack-tool.ts:58); [src/video-tool.ts:139,197,395](src/video-tool.ts:139) |
| `GET/POST /sites/config`, `/sites/publish` | publish a website from the session | [src/sites/client.ts:44](src/sites/client.ts:44) |
| `POST /hive/classify`, `/hive/ws` | shared-session ("Hive") guest driving, taints the session for life after a guest prompt | [src/hive-guard.ts:335](src/hive-guard.ts:335); [src/hive.ts:1-12](src/hive.ts:1) |
| `POST /telemetry/{byo-turn,tool-guard,experiment,funnel,choice,choice/counters,return-bonus}` | experiment instrumentation, guard should-never-fire reports | [src/byo.ts:1096](src/byo.ts:1096); [src/tool-guard.ts:429](src/tool-guard.ts:429); [src/refill-card.ts:106](src/refill-card.ts:106) |

### 1.8 Response shapes

`GET /client-version` — 200, anonymous, 11,016 B (fetched 2026-12-19), schema at [src/vendor/shared/api.ts:544-627](src/vendor/shared/api.ts:544):

```json
{"min":"0.6.28","latest":"0.6.41","model":"DeepSeek V4 Flash","default_model":"particle",
 "models":[{"id":"particle","name":"Particle-1 · 🔥 Free Unlimited: limited time",
            "display_name":"Particle-1","free":true,"access":"free_unlimited",
            "usage_x":null,"vision":true,"prompt_cache":{"supported":true}}, …34 rows],
 "fusion":{"planner":"deepseek-v4-pro","executor":"particle"},"whats_new":[…]}
```

`GET /me` — 401 unauthenticated: `{"code":"unauthorized","message":"missing bearer token","error":{"message":"missing bearer token","code":"unauthorized","type":"free_pi_error"}}`; with a junk bearer, `"invalid or expired token"`. Full schema at [src/vendor/shared/api.ts:325-396](src/vendor/shared/api.ts:325): `remaining_credits_today`, `allowance_credits`, `refill_at` (next UTC midnight), `lane` (`standard|fallback|wait`), `bonus_credits`, `premium_credits`, `credit_usd`, `tier` (`new|young|established`), `guest`, `owner_unlimited`, `subscription{plan_id,ad_free,…}`, `buy_url`.

Error envelope on a refusal (parsed at [src/error-notice.ts:137-211](src/error-notice.ts:137)):

```json
{"code":"daily_cap","message":"…","limit":"…","retry_after_seconds":2700,
 "clears_at":"…","remaining_credits_today":0,"allowance_credits":15000,
 "lane":"slow","hourly_ceiling":40,"copy_variant":"treatment"}
```

pi wraps it as `"<status>: {json}"` in `message.errorMessage`, which is why the CLI re-parses with `/^(\d{3}): (\{[\s\S]*\})\s*$/`.

---

## 2. Model catalog

`GET https://api.freepi.ai/client-version` is the authoritative list — **34 rows**, no auth, fetched 2026-12-19. Full dump kept in the appendix of my scratch run; the shape:

| Access | Count | Models |
|---|---|---|
| `free_unlimited` (uncounted, "limited time") | 3 | `particle` (the default), `deepseek-v4.1-flash`, `glm-5.3-flash` |
| `free` (draws the daily allowance) | 6 | `gpt-oss-20b` 0.2x, `hy4-flash` 0.2x, `ling-3.0-flash` 0.1x, `ling-3.1-flash` 0.3x, `qwen3.7-flash` 0.7x, `solar-mini-4` 0.3x |
| `premium_only` (purchased credits) | 25 | `gpt-6.2-astra`/`gpt-6.3-astra` **51x**, `kimi-k3.1-pro` 15x, `gemini-4-carbon/hydrogen/neon` 13/9.6/19x, `glm-5.4` 9.2x, `deepseek-v4-pro` 5.9x, `amazon-ergo-1.0` 4.3x, `ultra-ultra-fast-credits` 2.6x, `qwen3.5-35b-darkbloom` 1.6x, `solar-pro-4` 0.9x, `mimo-v2.6-flash` 0.6x, `mistral-5-flash` 0.5x, `inkling-2-mini` 0.5x, `qwen4-35b-a3b` 0.3x, `mistral-5-nano` 0.2x, plus 7 `section: "defense"` uncensored rows and 2 abliterated variants, all 24x–73x |

`usage_x` is documented as "how fast a model uses your allowance, compared with the default model" ([docs/models-and-limits.md](https://freepi.ai/docs/models-and-limits)) and rendered on `/models` as "~0.2x usage".

**Is there a public `/v1/models`?** Two different answers, and the difference matters:

- `GET https://api.freepi.ai/v1/models` → **404, `text/plain`, 13 B `"404 Not Found"`**. The CLI's origin has no models route; that is why the catalog rides on `/client-version`. This is a **shim with a proprietary catalog endpoint**, not a drop-in OpenAI base URL.
- `GET https://inference.freepi.ai/v1/models` → **200, 113 B, one model**, and it returns that even with an invalid bearer token:

```json
{"object":"list","data":[{"id":"deepseek-v4.1-flash","object":"model","created":1724000000,"owned_by":"freepi"}]}
```

`created: 1724000000` is 2024-08-18, a placeholder constant — nobody generates it. So the "OpenAI-compatible API" product advertises three protocols and one model.

**What is `particle`?** Not a public model. `MODEL_ID` in the client is `deepseek/deepseek-v4-flash` while the catalog's `default_model` is `particle` and its label is "Particle-1" — [src/provider.ts:49](src/provider.ts:49). The catalog row carries `stats_id` for OpenRouter-routed rows (e.g. `deepseek/deepseek-v4.1-flash-1214`, `z-ai/glm-5.3-flash`) but `particle` has none, and the same is true of `particle`-only context metadata. Read: `particle`/Particle-1 is a **Freepi-internal routing alias** whose upstream is not published, consistent with the terms' "we do not publish which providers we use".

**What is `savant-1.4`?** A 4M-token long-context model that Freepi special-cased in the client: `LONG_CONTEXT_MODEL_ID = "savant-1.4"`, a 3,400,000-token window (85% of the server's 4,000,000-token `prompt-size-cap-savant-1-4`), exempted from the `compact100` experiment — [src/provider.ts:38-39, 51](src/provider.ts:38); [src/cost-experiment.ts:29-31](src/cost-experiment.ts:29). **It is not served today**: absent from the live catalog, absent from [freepi.ai/models](https://freepi.ai/models) (0 hits for "savant"). It survives in the client only so saved settings and sessions still resolve, and it is the subject of open issue #43 ("fails with 'This conversation is too long' during multi-turn goal loops"). A long-context model that exists in the client and the changelog but not in the catalog is a **withdrawn feature**, not a current one — treat the 4M window as unavailable.

Frontier vs open, sorted honestly: the open-weight models are the free lanes (DeepSeek V4.1 Flash, GLM 5.3 Flash, Qwen 3.7 Flash, Ling, Hy4, GPT-OSS 20B, Solar Mini 4, Gemma 4/Mistral 5/MiMo in the credit tiers). Everything labelled frontier by price — the Astra pair, Gemini 4 trio, Kimi K3.1 Pro, GLM 5.4 — is premium-only. `free_unlimited` is a **billing flag on an open model**, never a frontier model.

---

## 3. Tool calling and agent quality

Tools are **native OpenAI function tools** — the provider is `api: "openai-completions"` and there is no JSON-in-text protocol, no grammar-forced decoding in this path, and no client-side tool-call repair that rewrites arguments. The allowlist is seven core tools (`read, bash, edit, write, grep, find, ls`) — [src/provider.ts:58-64](src/provider.ts:58) — plus `todo`, `web_search`, `docs_lookup`, `generate_image`, `look_at_image`, `create_artifact`, sites, video, `subagent`, Agent Drive, `free_pi_usage`, `free_pi_buy_credits`, `free_pi_docs` ([docs/using-the-agent.md](https://freepi.ai/docs/using-the-agent)). Anything else is blocked and reported ([src/tool-guard.ts:1-9](src/tool-guard.ts:1)).

What the CLI *does* add is behavioural scaffolding rather than parsing repair, and it is all aimed at the same failure mode — **a weak model wasting turns**:

- **Prompt rules on every request** targeting exactly the observed failure classes: ending a turn on a plan instead of a tool call, retry loops, unchecked "done" claims, oversized single writes, printed secrets — [src/agent-rules.ts:1-35](src/agent-rules.ts:1).
- **Output-cap handling.** `finish_reason: "length"` can leave a half-written tool call; pi refuses it, but the model just resends the same oversized call. The CLI rewrites the tool result to "redo the work in smaller parts". It also covers the case where a provider reports `finish_reason: "tool_calls"` for a turn that actually hit the cap, detected as `usage.output >= 32768` with a trailing tool call — [src/output-limit.ts:21-49](src/output-limit.ts:21).
- **Silent-turn guard.** Some reasoning models finish with thinking only, zero visible text, zero tool calls. Classified and retried once per user turn with an omitted stalled message and a hidden nudge; a second stall surfaces a recoverable notice — [src/reasoning-stall.ts:42-60](src/reasoning-stall.ts:42).
- **Repeat detection** (efficiency arm only): three identical failing tool calls in a row appends "Stop retrying this; change approach." — [src/cost-experiment.ts:43, 97-112](src/cost-experiment.ts:43).
- **Context compaction.** pi compacts above `contextWindow − 16384`; the catalog-facing window is 850,000 for 1M models, 262,144 for unknown, `pipeline` caps of 185k/195k/445k for the smaller ones — [src/provider.ts:17-48](src/provider.ts:17). The server has its own 1,000,000-token *estimated* prompt cap (chars/4) which does **not** trigger pi's auto-compaction, which is why every window keeps a 15% margin — [src/provider.ts:18-22](src/provider.ts:18). Compaction itself is repaired three ways when the summary overruns its own budget — [src/compact-fallback.ts:1-18](src/compact-fallback.ts:1).
- **Step limits.** 40 autonomous turns and 3 autonomous compactions since the last human input, then a prompt (`Continue (allow N more turns)` / `Stop`); in subagent or non-TTY sessions it aborts cleanly instead of blocking — [src/loop-guard.ts:10-11, 111-117](src/loop-guard.ts:10).

**Is the free tier usable for real multi-step coding?** Yes, on the uncounted lane, and the design says the vendor believes so — the whole recovery stack exists because those models occasionally emit nothing, call the same thing three times, or blow the output cap. The degradation is not "tools don't work", it is **cost and continuity**: switch to an allowance model and the same agent loop burns a day of allowance in tens of minutes (§5); hit `daily_cap` and the offer is "switch to the free model and resend" — which silently changes the model under your session. Long sessions also get slower on the `fallback` lane, where the CLI tells you "running on spare capacity" and deliberately shows no clock because "spare capacity frees up unpredictably, so a clock would be a promise we cannot keep" — [src/vendor/shared/credits.ts:130-134, 221-224](src/vendor/shared/credits.ts:130).

---

## 4. Cache — what actually exists

| Thing | Real? | Detail |
|---|---|---|
| Server-side prefix cache | **Yes, and it is real** | Every catalog row except three carries `prompt_cache: {supported: true}`; the premium long-context rows carry `{"supported":true,"short":300,"supports_long_retention":false,"refreshes_on_hit":true}` — i.e. a **5-minute** lifetime that refreshes on a hit, no long retention. Live catalog, 2026-12-19. |
| Cache-lifetime metadata schema | Yes | [src/vendor/shared/api.ts:585-595](src/vendor/shared/api.ts:585), "docs/prompt-cache-metadata.md". |
| Model switch invalidates it | Yes, and it is surfaced to the user | "switching models reloads the prompt cache on your next message" — [src/footer-align.ts:438](src/footer-align.ts:438); the premium variant estimates the reload cost in credits — [src/big-turn.ts:135](src/big-turn.ts:135). |
| Client sends a cache key | **No** | `prompt_cache_key` is set only when the base URL contains `api.openai.com` — [openai-completions.js:576-580](pai/package/dist/api/openai-completions.js:576). Freepi relies on implicit prefix matching. |
| Cached tokens are cheaper in credits | **No evidence, and the estimator says otherwise** | The client's own turn estimator bills **every** prompt token at the full input rate with no cache term — `Math.ceil(inputTokens) * rates.input + 1000 * rates.output` — [src/big-turn.ts:28-36](src/big-turn.ts:28). And the user-facing warning states the mechanism plainly: "each turn resends the full conversation history, which uses more credits per turn" ([src/big-turn.ts:104-108](src/big-turn.ts:104)). |
| Client-side cache | Only two, neither is inference | `src/chat-cache.ts` is a **TUI re-render cache** (keyed on widget fields to avoid redrawing frames, [src/chat-cache.ts:1-6](src/chat-cache.ts:1)); `src/model-list-cache.ts` caches the **catalog** for 24 h keyed by origin + token hash, because "a model can turn from free to paid, so an older list is not trusted" — [src/model-list-cache.ts:15-19](src/model-list-cache.ts:15). |

So: prefix reuse is genuine (5-minute sliding, per-model, broken by model switch), and it buys **latency, not credits**. Any marketing that reads as "caching makes it cheaper" is not supported by the client's own arithmetic.

---

## 5. Credit metering — the math

### What is hard

1. **Peg.** 10,000 credits = $1.00; 1 credit = 100 micros = $0.0001. `CREDITS_PER_USD = 10_000`, `MICROS_PER_CREDIT = 100n` — [src/vendor/shared/credits.ts:1-11](src/vendor/shared/credits.ts:1). Confirmed publicly: $5 → 50,000 credits, $10 → 100,000, $50 → 525,000 (+5%), $250 → 2,750,000 (+10%) ([freepi.ai/pricing](https://freepi.ai/pricing)).
2. **The ledger is USD, not credits.** `CREDITS_PER_USD` "never re-enters billing or cap comparisons — the ledger (`users.credit_usd`) and every burn stay in USD" ([credits.ts:4-6](src/vendor/shared/credits.ts:4)); remaining allowance is computed as `cap_usd_today − spent_usd_today` in integer micros ([credits.ts:141-154](src/vendor/shared/credits.ts:141)). Credits are a **display veneer over a dollar meter**.
3. **Billed = tokens × per-model rate, scaled by `usage_x`** relative to the default model (docs) — the server holds the rate table; the client only receives `usage_x` plus, on premium rows, `input_credits_per_mtok` / `output_credits_per_mtok` ([src/provider.ts:111-113](src/provider.ts:111)).
4. **Every turn resends the whole conversation** (§4), so cost per turn is linear in context, not per message.
5. **The vendor deliberately hides per-request cost.** `/usage` omits request counts "on purpose (#credits): a count next to the percentage would let a user back into per-request cost" — [src/usage-tool.ts:104-105](src/usage-tool.ts:104). Free-tier spend is never shown in dollars — "founder decision 2026-09-01" ([src/usage-tool.ts:35-39, 64-66](src/usage-tool.ts:35)). And the docs state the allowance size is not published at all: "The size of the allowance is set by the server and can change, so these docs do not state a fixed amount" ([docs/models-and-limits.md](https://freepi.ai/docs/models-and-limits)).

### What I had to derive (labelled estimate)

**Anchor for rates.** The CLI's own test fixture prices a premium row at `input_credits_per_mtok: 200_000, output_credits_per_mtok: 1_000_000` — [test/big-turn.test.ts:5](test/big-turn.test.ts:5) — with `usage_x: "51"` for `gpt-6.2-astra` in the live catalog.

**Assumption (the weak link, stated once):** `usage_x` scales both rates uniformly. Then the 1x base is

```
input  = 200,000 / 51 = 3,922 credits/Mtok = $0.392 / Mtok
output = 1,000,000 / 51 = 19,608 credits/Mtok = $1.961 / Mtok
```

Those are plausible reseller rates for a flash-class model, but they rest on **one fixture and one assumption**. If `usage_x` is a blended multiplier rather than a uniform scale, every figure below moves by up to ~3×. Nothing here is a published rate card, because there isn't one.

**Per-turn cost at 1x**, output held at 1,000 tokens:

```
credits/turn = 0.000392 · P + 1.96          (P = prompt tokens)
```

| Context P | credits/turn | $/turn | turns from 15,000 cr |
|---|---|---|---|
| 20,000 | 9.8 | $0.00098 | 1,530 |
| 50,000 | 21.6 | $0.00216 | 694 |
| 100,000 | 41.2 | $0.00412 | 364 |
| 200,000 | 80.4 | $0.00804 | 186 |
| 400,000 | 158.8 | $0.01588 | 94 |

**Allowance size.** 15,000 credits ($1.50) is the figure the client's own example strings use — `"12,400 / 15,000 credits left today"` — [src/vendor/shared/credits.ts:122-127](src/vendor/shared/credits.ts:122). It is consistent with the field reports: #20 says 13,000 credits, #48 says "only 4000 credits" (a younger account; the schema has `tier: new|young|established` and docs say "account age can also affect it").

**The unit that matters is a human prompt, not a turn.** One prompt in agent mode is many model calls; the loop guard's own ceiling is 40 ([src/loop-guard.ts:10](src/loop-guard.ts:10)). At 15 calls:

| Context | credits/prompt | prompts from 15,000 cr |
|---|---|---|
| 20,000 | 147 | ~102 |
| 100,000 | 618 | ~24 |
| 200,000 | 1,206 | ~12 |
| 400,000 | 2,382 | ~6 |

**So: a fresh allowance buys roughly 20–25 substantial agent prompts (or ~100 short ones) at 1x, and a single 32,768-token output alone costs 640 credits ($0.064) — 4% of the day.** In token terms $1.50 ≈ 3.8M input tokens or ~765k output tokens at 1x; the small-model lanes are 5–10× cheaper per token (0.1x–0.2x), which is why the CLI's *default* pick is an uncounted model.

### Reconciling the issue reports

| Report | Claim | My arithmetic | Verdict |
|---|---|---|---|
| #20 (2026-11-10) | "13,000 gone in 10 minutes"; 2,000 the day before | 13,000 / 618 ≈ 21 prompts at 100k context in 10 min ≈ 2 prompts/min | **consistent** |
| #48 (2026-12-11) | "only 4000 credits… go in one minute now"; before, 4,000 lasted 5 hours | 4,000 costs ~27 prompts at 20k, or ~6.5 prompts at 100k — 5 hours vs 1 minute is a **context-size and loop-count** difference, not a change in the allowance | **consistent**; the user experienced the 850k-window expansion (0.6.41 changelog: "Expanded context window to 850k tokens (up from 420k)") as a bill |
| #27 (2026-11-26) | "ads disappear and credit gone so fast" | not a metering claim — ad *delivery* failure, which removes the revenue side while the meter keeps running | out of scope |

The honest summary: **the allowance did not shrink; the billable surface grew.** Wider windows, more tool calls per prompt, and long contexts multiply a fixed dollar cap. The CLI knows this and warns at 150k/300k/500k tokens ([src/big-turn.ts:15-16](src/big-turn.ts:15)) — after the first expensive turn, not before.

---

## 6. Limits and failure surfaces

| Limit | Value | Source |
|---|---|---|
| Free daily allowance | server-set USD cap, reset at **UTC midnight**; size unpublished | [docs/models-and-limits.md](https://freepi.ai/docs/models-and-limits); `refill_at` in `GET /me` |
| Concurrency | 4 sessions (CLI + Handoff) inside the allowance; the uncounted lane is bounded by a separate simultaneous-stream cap; **1 live stream** when spending a purchased wallet | [docs/models-and-limits.md](https://freepi.ai/docs/models-and-limits) |
| Context window (as reported to the agent) | 850k for 1M-window models; 445k Solar Mini 4; 262,144 for unknown; 185k/195k for the capped ones; `savant-1.4` 3.4M **but not served** | [src/provider.ts:23-47](src/provider.ts:23) |
| Server prompt cap | 1,000,000 **estimated** tokens (`JSON chars / 4`); 4M for the savant rule | [src/provider.ts:18-22, 38](src/provider.ts:18) |
| Max output per turn | 32,768 tokens, clamped server-side regardless of what the client sends | [src/output-limit.ts:10-14](src/output-limit.ts:10) |
| HTTP idle timeout | 900 s (server waits up to 840 s for a first token) | [src/provider.ts:52-56](src/provider.ts:52) |
| Hourly request ceiling | exists, value server-side (`hourly_ceiling` + `hourly_ceiling` field in the envelope) | [src/error-notice.ts:26-31](src/error-notice.ts:26) |
| Bug reports | 20/day | [src/vendor/shared/api.ts:120](src/vendor/shared/api.ts:120) |
| Forced upgrade | 426 / `upgrade_required` on `x-client-version` below `min` | [src/auth-flow.ts:137](src/auth-flow.ts:137) |

**Error body** — always the same two-key-plus-nested-error shape: `{"code", "message", "error": {"message","code","type":"free_pi_error"}}` (401 shape captured live). Refusals add `limit`, `retry_after_seconds`, `clears_at`, `remaining_credits_today`, `allowance_credits`, `lane: "slow"`, `hourly_ceiling`, `prompt: "github_signin"`, `copy_variant: "control"|"treatment"` — [src/error-notice.ts:137-211](src/error-notice.ts:137).

**Codes in the client's vocabulary** (32 of them, so this is a mature error surface): `guest_allowance, daily_cap, queue_wait, rolling_cap, hourly_ceiling, concurrent, concurrent_session, model_requires_credits, global_cap, upgrade_required, guest_unavailable, account_review, ads_required, region_unavailable, premium_allowance, model_at_capacity, context_too_long, context_too_long_for_fallback, reward_required, cap_hit, insufficient_credits, credits_required, premium_only, premium_required, insufficient_premium_credits, upstream_error, unauthorized, consent_required, ip_blocked, context_ceiling, first_prompt_too_long, payload_too_large, bad_request` — [src/error-notice.ts:243-321](src/error-notice.ts:243).

**When the allowance is exhausted**, in order: `lane` flips to `fallback` ("running on spare capacity", no clock promised) → other models may still work slowly on spare capacity → the uncounted lane keeps working → `/buy-credits` → purchased credits spend **after** the free allowance. Note the asymmetry: `daily_cap` and `queue_wait` are *skipped* for a `free_unlimited` model, and `rolling_cap` is `rollingCapHit && !particleFree` — so the CLI's switch-to-free offer genuinely escapes the wall ([src/error-notice.ts:172-180](src/error-notice.ts:172)).

---

## 7. Live probes (all unauthenticated `GET`, 2026-12-19 ~07:40–07:45Z)

| # | URL | Status | Bytes | Body (head) |
|---|---|---|---|---|
| 1 | `https://api.freepi.ai/` | 404 | 13 | `404 Not Found` (`text/plain`) |
| 2 | `https://api.freepi.ai/health` | **200** | 60 | `{"ok":true,"sha":"a7701ed6850cb9b74f5a90a982074adab8ce2490"}` |
| 3 | `https://api.freepi.ai/client-version` | **200** | 11,016 | full 34-model catalog (no auth) |
| 4 | `https://api.freepi.ai/v1` | 404 | 13 | `404 Not Found` |
| 5 | `https://api.freepi.ai/v1/models` | 404 | 13 | `404 Not Found` |
| 6 | `https://api.freepi.ai/v1/chat/completions` | 404 | 13 | `404 Not Found` (GET; route is POST) |
| 7 | `https://api.freepi.ai/v1/timp/proof` | 404 | 13 | `404 Not Found` |
| 8 | `https://api.freepi.ai/me` | 401 | 144 | `{"code":"unauthorized","message":"missing bearer token",…}` |
| 8b | `…/me` with `Bearer not-a-real-key` | 401 | — | `"invalid or expired token"` |
| 9 | `https://api.freepi.ai/me/stats` | 401 | 144 | same envelope |
| 10 | `https://api.freepi.ai/ads/next` | 401 | 144 | same envelope |
| 11 | `https://api.freepi.ai/tools/video/models` | 401 | 144 | same envelope |
| 12 | `https://api.freepi.ai/usage` | 404 | 13 | `404 Not Found` |
| 13 | `https://api.freepi.ai/session/reset` | 404 | 13 | (GET; route is POST) |
| 14 | `https://inference.freepi.ai/` | 404 | 417 | `{"code":"not_found",…,"type":"sponsored_decision_api_error"}` |
| 15 | `https://inference.freepi.ai/health` | **200** | 47 | `{"ok":true,"service":"sponsored-api","db":"ok"}` |
| 16 | `https://inference.freepi.ai/v1/models` | **200** | 113 | one model, `deepseek-v4.1-flash`; identical body with a bogus bearer |
| 17 | `https://inference.freepi.ai/v1` | 404 | 417 | "use the base URL https://inference.freepi.ai/v1" |
| 18 | `https://inference.freepi.ai/v1/messages` | 404 | 417 | same (route is POST) |
| 19 | `https://inference.freepi.ai/v1/responses` | 404 | 417 | same (route is POST) |
| 20 | `https://freepi.ai/` | 200 | 850,731 | marketing |
| 21 | `https://freepi.ai/pricing` | 200 | 231,587 | plan + pack table (credit pegs) |
| 22 | `https://freepi.ai/models` | 200 | 202,455 | 34 model cards, `usage_x`, context |
| 23 | `https://freepi.ai/docs/api` · `/docs/api.md` | 200 | 184,153 / 5,474 | Inference API reference |
| 24 | `https://freepi.ai/docs/models-and-limits.md` | 200 | 3,374 | allowance/concurrency doc |
| 25 | `https://freepi.ai/credits` | 200 | 143,908 | earn ladder (5,000 signup; 2,000 day 2; 1,000 day 7; squad +5,000/day) |
| 26 | `https://freepi.ai/faq` · `/terms` · `/status` | 200 | 255,020 / 263,755 / 132,855 | `/status` is client-rendered, no content in HTML |
| 27 | `https://freepi.ai/api` | 404 | 151,496 | not-found page |
| 28 | `https://freepi.ai/requests` | 200 | 152,134 | user-submitted request page incl. the 725M-token power user |

No auth-gated endpoint was attempted with credentials; nothing was signed up for, minted or executed.

---

## 8. Where it cannot be established from outside

- **The rate table.** `usage_x` gives relative multipliers only; the absolute $/Mtok per model is server-side. My 1x base is derived from one test fixture plus an assumption (§5).
- **The allowance size.** Server-set and explicitly unpublished. My 15,000-credit anchor comes from an example string in the shared credits module plus field reports — it is an estimate, not a fact.
- **Whether cached prefix tokens are discounted in the ledger.** The client's estimator charges full rate and the copy says resending costs credits; the server could still discount internally, and no client-visible field would reveal it.
- **Which upstream serves `particle`, and whether `savant-1.4` is withdrawn or merely off-catalog today.** The catalog has no `stats_id` for it and the terms forbid disclosure.
- **The `hourly_ceiling` value**, `MODEL_PROMPT_TOKENS_MAX` per model, and the free-allowance USD cap — all server constants, all referenced only in comments (`spend-rules.ts`, not shipped).
- **`inference.freepi.ai`'s request/response behaviour beyond `/v1/models`** — every data route is POST, and the brief (correctly) restricted me to GET. The docs' description of the sponsored-decision pause and the first-turn `I agree` gate is therefore **vendor-stated, not observed**.
- **Whether Freepi relays `x-ad-context` content onward to Gravity** — carries over from the aggregator audit, still not determinable client-side.

---

## Appendix — request/response reference

**Completions (as sent by the CLI)**

```
POST https://api.freepi.ai/v1/chat/completions
Authorization: Bearer <freepi-jwt>
x-session-id: <pi session id>
x-client-version: 0.6.41
x-ad-context: <base64url {user,assistant}, ≤1000 chars> | none
x-freepi-cost-exp: compact100|efficiency        (only when the arm is assigned)
Content-Type: application/json

{"model":"deepseek-v4.1-flash",
 "messages":[{"role":"system","content":"…"},{"role":"user","content":"…"}],
 "stream":true,
 "stream_options":{"include_usage":true},
 "max_completion_tokens":32768,
 "tools":[{"type":"function","function":{"name":"bash",…}}],
 "tool_choice":"auto",
 "reasoning_effort":"medium"}
```

**Credit arithmetic, one block**

```
peg        : 1 credit = $0.0001            (10,000 cr = $1)
ledger     : USD, integer micros           (credits are display-only)
billed     : Σ tokens × per-model rate × usage_x
turn       : every turn resends the full transcript
rates 1x   : $0.392 / Mtok in, $1.961 / Mtok out   [derived, see §5]
per turn   : 0.000392·P + 1.96 credits      (P = prompt tokens, O = 1k)
allowance  : ~15,000 credits = $1.50 / day  [estimate]
buys       : ~3.8M input tokens, ~765k output tokens,
             ~24 agent prompts at 100k context, ~100 at 20k
```

**Scratch (deleted):** `/tmp/freepi/` — `free-pi-cli-0.6.41.tgz` + `x/package/` (extracted), `earendil-works-pi-ai-1.2.0.tgz` + `pai/` (SDK, for the request builder), `repo/` (shallow clone at `7aec249`), `cv.json` (catalog dump), `docs/*.md` (10 doc pages), `pricing.html`, `models.html`, `faq.html`. Nothing was installed globally, no `node_modules`, no script executed from either package.
