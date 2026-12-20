# Free AI inference: what is real, what it costs, what it can carry

> Every limit and price re-read from the provider's own documentation on 2026-12-19, with the URL for each number.
>
> Audit conducted 2026-12-19. Every claim below traces to a fetched page, a fetched source tree, or a live probe; nothing here is inferred from marketing copy.

---

## 1. Verdict

**There is real free inference today, and it is roughly one to ten percent of a modest production workload.**

Five tiers are genuinely usable without a card and without a lie: Google AI Studio, Groq, Cloudflare Workers AI, OpenRouter's `:free` roster, and Vercel AI Gateway — with OVH AI Endpoints a sixth on the API terms, though it needs a Public Cloud project whose signup I did not test for a card requirement. Two more exist but are restricted in ways most "free API" posts omit — NVIDIA's catalog is trial-only by contract (not for production), and Cohere's trial key is a 1,000-call-a-month evaluation allowance. Three of the most-recommended names on every list are simply over: Mistral's free mode no longer makes API calls at all, Cerebras has no permanent free tier, and GitHub Models was retired on 30 July 2026.

The honest arithmetic: for a product doing 10,000 calls a day at 1,500 tokens each, **the cheapest free tier covers between 0.5% and 4.2% of one day's traffic**, with one outlier (OVH, rate-limited but quota-free) that covers all of it on paper and none of it on a contract. The same workload costs **$36 to $218 a month** on a cheap paid model at list price. So "free" is worth at most a couple of hundred dollars a month — and the price of taking it is that your product cannot grow past a few hundred calls a day without a rewrite, a card, and a new vendor.

The free tiers are not a business input. They are a development environment with an expiry date nobody tells you: the map's own ledger records **21 free tiers ending and 81 model-level removals in the 114 days to 10 December 2026**, and one provider launched free inference and killed it 24 hours later.

---

## 2. The verified table

Ten tiers that report a free allowance today, ranked by how usable they actually are (plus the ones people still recommend that are gone — Section 3). "Commercial use" and "trains on inputs" are the two columns every listicle omits and every business needs; where I could not read the licence text, the cell says so rather than guessing.

| # | Provider / tier | What is free | Published limit (2026-12-19) | Hard cap or credits | Commercial use | Trains on your inputs |
|---|---|---|---|---|---|---|
| 1 | **Google AI Studio / Gemini API — Free** | Gemini 3.8 Flash, 3.6 Flash, 3.5 / 3.1 / 2.5 Flash-Lite, 3 Flash Preview, Embedding, several TTS/Transcribe models, Gemma 4. Not on free: Gemini Carbon, Neon, 3.1 Pro Preview, Nano Banana image models | **No published RPM/TPM/RPD for text models.** Docs say limits apply per project and are "viewable in Google AI Studio… Specified rate limits are not guaranteed and actual capacity may vary" | Hard quota, undisclosed | **Yes** — no clause forbids it; Google "won't claim ownership" of generated content | **Yes, explicitly.** Unpaid services: Google uses your prompts *and* responses "to provide, improve, and develop Google products and services and machine learning technologies"; "human reviewers may read, annotate, and process your API input and output" |
| 2 | **Groq — Free** | `openai/gpt-oss-120b`, `gpt-oss-20b`, `gpt-oss-safeguard-20b`, `qwen/qwen3.8-27b`, whisper-large-v3 / turbo, Orpheus TTS, prompt-guard | **10 RPM, 100 RPD, 8K TPM, 200K TPD** per model (safeguard-20b: 3 RPM / 2K TPM) since the 14 Dec 2026 cut | Hard caps, per model, per org | **Yes** | **No** — "By default, Groq does not retain customer data for inference requests"; ZDR available |
| 3 | **Cloudflare Workers AI — Workers Free** | gpt-oss-120b/20b, glm-4.7-flash, mistral-small-3.1-24b, llama-4-scout, qwen3.8-27b, embeddings, ASR/TTS, image models (the catalog shows 54 text-generation models; some premium models now require Workers Paid) | **10,000 Neurons/day** free, then $0.011 per 1,000 Neurons; Text Generation 300 RPM "unless the model requires the Workers Paid plan"; paid-plan models 20 RPM | Hard cap in neurons (a compute currency, not requests) | **Yes** — the free allocation is a billing allowance; no clause restricts commercial use | **No** — "Cloudflare does not use Customer Content processed by Workers AI to train AI models"; zero data retention for stateless inference |
| 4 | **OpenRouter — `:free` models** | 18 zero-priced routes out of 477 listed models at fetch (e.g. `z-ai/glm-5.3:free`, `nvidia/nemotron-3-ultra-550b-a55b:free`, `liquid/lfm-3-1.7b:free`, `scaledown/toolcall:free`) | **20 RPM**; **50 requests/day** if you have purchased <10 credits all-time; **1,000 requests/day** at ≥10 credits purchased; the per-key API reports the live ceiling in `free_model_daily_requests` | Hard caps (request-count, not tokens) | **Yes** | **Possibly.** Training opt-in is a separate setting for free models; if you opt out "OpenRouter will not route to providers that train" — which can remove the cheap/free routes |
| 5 | **OVH AI Endpoints** | Open-weight catalog (Llama, Mistral, Qwen families) via an OpenAI-compatible API | **400 RPM per Public Cloud project per model** (2 RPM anonymous, per IP); "does not impose any usage limits for API requests, apart from the rate and payload size limiting" | Rate limit only — **no token quota** | **Unstated.** Product page markets "Test all our models for free in a sandbox or via the API"; no commercial restriction found, no permanence promised either | **No** — "Data is not stored or shared during or after model use" |
| 6 | **Vercel AI Gateway — free tier** | Free-tier subset of the catalog (not the full list) | **$5/month in credits**, lower per-model rate limits than paid, 429 on exceed; BYOK not available | Metered credits | **Yes as far as the pages read** — no non-commercial clause in the Hobby/AI Gateway docs; the monthly credit is a billing allowance | Passthrough — the upstream provider's policy applies |
| 7 | **Cohere — trial key** | Command A+, Command A Reasoning, Command A Translate | **1,000 API calls/month, 20 req/min** | Hard cap in calls | **Ambiguous.** The rate-limit page calls trial keys "free but limited"; Cohere's product framing is evaluation. I found no explicit commercial prohibition, and none explicitly granting it | Not verified at fetch |
| 8 | **IBM watsonx.ai — Lite** | IBM Granite plus third-party models | **300,000 tokens/month**, 20 CUH, 100 documents | Metered monthly allowance | Not verified at fetch (Lite plan terms not read) | Not verified at fetch |
| 9 | **NVIDIA NIM / build.nvidia.com** | Catalog NIMs (Llama, Nemotron, Qwen, Kimi, Mistral…) | **40 requests/min, 10,000 requests/day** | Hard cap | **No.** Trial ToS §1.4: credits are for "trial purposes only" and "you may only use the API Service for internal testing and evaluation purposes, not in production" | Not verified at fetch (NIM FAQ silent) |
| 10 | **Z.AI (Zhipu) — GLM-4.7-Flash** | `GLM-4.7-Flash` billed as "Lightweight, Completely Free"; `GLM-5.3-Flash` marked "Limited-time Free" | No published rate limit found in the model guide | Unknown | Not verified at fetch | Not verified at fetch |
| — | *(trial, not a tier)* **Alibaba Model Studio** | Qwen family, Singapore region only | **~1,000,000 tokens per model, valid 90 days**, then pay-as-you-go; "Re-registering a new account does not grant an additional new user free quota" | Metered trial | Not verified at fetch | Not verified at fetch |

Sources, all read 2026-12-19:

- Google pricing and free-tier model list: https://ai.google.dev/gemini-api/docs/pricing · rate-limit mechanics and the "not guaranteed" language: https://ai.google.dev/gemini-api/docs/rate-limits · data use: https://ai.google.dev/gemini-api/docs/terms · Tier 1 entry at "minimum Prepay purchase (usually $5)": same pricing page
- Groq limits: https://console.groq.com/docs/rate-limits · free-vs-paid plan mechanics: https://console.groq.com/docs/billing-faqs · retention: https://console.groq.com/docs/your-data · list prices: https://console.groq.com/docs/models
- Cloudflare: https://developers.cloudflare.com/workers-ai/platform/pricing/ · https://developers.cloudflare.com/workers-ai/platform/limits/ · https://developers.cloudflare.com/workers-ai/platform/data-usage/ · Workers Paid $5/month minimum: https://developers.cloudflare.com/workers/platform/pricing/
- OpenRouter: https://openrouter.ai/docs/api-reference/limits · https://openrouter.ai/docs/features/privacy-and-logging · live free-model count and prices: https://openrouter.ai/api/v1/models
- OVH: https://help.ovhcloud.com/csm/en-public-cloud-ai-endpoints-capabilities?id=kb_article_view&sysparm_article=KB0063194 · https://www.ovhcloud.com/en/public-cloud/ai-endpoints/
- Vercel: https://vercel.com/docs/ai-gateway/pricing
- Cohere: https://docs.cohere.com/docs/rate-limits
- IBM: https://www.ibm.com/products/watsonx-ai/pricing
- NVIDIA: https://build.nvidia.com/faq · trial terms: https://assets.ngc.nvidia.com/products/api-catalog/legal/NVIDIA%20API%20Trial%20Terms%20of%20Service.pdf
- Z.AI: https://docs.z.ai/guides/llm/glm-4.7 · https://docs.z.ai/guides/overview/pricing
- Alibaba: https://www.alibabacloud.com/help/en/model-studio/new-free-quota

### Three things this table changes about the usual advice

**"Free" is a data-rights decision, not just a price decision.** Google's free tier is the only one here that states plainly that your inputs *and outputs* are used to improve its products and may be read by human reviewers ("Do not submit sensitive, confidential, or personal information to the Unpaid Services"). Cloudflare and Groq make the opposite commitment in writing. If you are building for a client with a DPA, rows 2 and 3 are the only ones you can put in a contract without an argument.

**No card is not the same as no commitment.** Groq requires a payment method to leave the Free tier; Cloudflare requires Workers Paid ($5/month minimum) to exceed 10,000 Neurons; Google's Tier 1 starts at a ~$5 prepay. Every one of these is a small number — the friction is the card, not the money.

**The published number is the least stable thing on the page.** Google no longer publishes free RPM/RPD for its text models at all; they live in the AI Studio dashboard, per project, and the docs reserve the right to vary them. Groq's page labels its table "the base limits for the Developer plan" while showing exactly the numbers three independent outlets report as the new *free*-tier limits — so the doc itself is ambiguous about which plan it describes. If a limit is not on a public page, you cannot plan against it, complain about it, or prove it changed.

---

## 3. The churn risk

### What the map's own ledger says

The repository's changelog covers **2026-08-19 to 2026-12-10 — 114 days** — and records **259 changes**:

| Change type | Count |
|---|---|
| 🪦 Free tier ended | **21** |
| ➖ Models removed from a free roster | **81** (across 39 providers) |
| 🆕 New "free" provider added | **78** |
| ♻️ Free again | 1 |

That is **one free tier ending every 5.4 days** and a model disappearing from somebody's free list roughly **every 34 hours**. The providers most often slashed in that window: Kilo AI Gateway (6), OpenRouter (5), Nous Portal (5), Groq (4), Google AI Studio (4), Novita (4), Cloudflare Workers AI (4), Routeway (4). The graveyard file lists 26 tiers that are gone outright. Source: https://github.com/RitOnchain/awesome-free-ai-apis (raw `changelog/free-tier-changes.md` and `changelog/graveyard.md`, fetched 2026-12-19).

Treat the counts as the map's, not mine — but the *shape* of the ledger is the finding: free tiers are added faster than they are removed (78 vs 21), which is why every list looks healthy, and the removals are concentrated in the same handful of names everybody recommends.

### The killers, verified against the providers themselves

| Date | Provider | What happened | Evidence (fetched 2026-12-19) |
|---|---|---|---|
| 2026-07-24 | DeepSeek | Legacy `deepseek-chat` / `deepseek-reasoner` model IDs switched off; pay-as-you-go only, no sign-up grant | Secondary: free-llm.com Oct 2026 roundup |
| **2026-07-30** | **GitHub Models** | **Fully retired** — "the playground, model catalog, inference API, and bring your own key (BYOK) are no longer available to any customer" | https://docs.github.com/en/github-models/about-github-models |
| 2026-09-24 | OpenAI Sora | Sora API closed (app had closed 2026-04-26) | Secondary: freellmapi.net discontinued list |
| 2026-10-29 | Alibaba Model Studio | New-user free quota removed from older models (Qwen-Max, Qwen-Plus, Qwen3.6-Plus); newer models keep ~1M tokens / 90 days | Secondary: free-llm.com Nov 2026; primary quota rules: https://www.alibabacloud.com/help/en/model-studio/new-free-quota |
| 2026-10 / 11 | **Hugging Face Inference Providers** | Free accounts get **no** monthly credits: "Free users can use Inference Providers by purchasing credits, or by upgrading to PRO" | https://huggingface.co/docs/inference-providers/pricing |
| 2026-10 / 11 | **Together AI** | No free tier; "Your organization's first purchase must be at least $15" | https://docs.together.ai/docs/billing |
| 2026-10 / 11 | **Cerebras** | No permanent free tier: "The Free Trial is time- and credit-bounded: $5 in credits that expire 30 days after they're granted"; API stays inactive without a verified payment method | https://inference-docs.cerebras.ai/support/rate-limits |
| Nov 2026 | **Mistral** | Free mode "includes a monthly allowance for trying Vibe and Studio, but **no API usage**"; chat completions "fail with HTTP status 402 (code 2314)" | https://docs.mistral.ai/deployment/laplateforme/tier/ |
| **2026-11-13** | **Altare** | Launched free inference on 12 Nov, **ended it 13 Nov**: "Free inference used up the capacity we have… We made a promise we couldn't keep, and that's on us." Cause: "most of that use was long-running coding agents" | https://altare.gg/en/blog/ending-free-inference |
| 2026-12-08 | Hetzner Inference | Free "Inference Experiment" ended; product moved to commercial | Repo ledger (graveyard); [Hetzner page is JS-only, could not re-read — see §7] |
| **2026-12-14** | **Groq** | Free-tier caps cut 3x on requests and **10x on volume**: 30 → **10 RPM**, 1,000 → **100 RPD** per model; announced by email on 1 Dec, effective 14 Dec; token caps (8K TPM / 200K TPD) unchanged | Docs table (10/100) https://console.groq.com/docs/rate-limits; announcement reported 2026-12-04 to 2026-12-08 by topfold.fyi, note.com/zeroyen_ai_lab, efreedirectory.com |

### The five patterns, because they recur

1. **The email-announced cap cut (2 weeks' notice).** Groq is the clean current example: a mail on 1 December, new numbers on 14 December, product still "free". If you were building on it, nothing broke — your 1,000-call-a-day pipeline just became a 100-call-a-day pipeline, silently. This is the most common and least visible failure: the ping is a 429, not a blog post.
2. **The quiet reclassification.** A model moves to "requires a paid plan" or off the free roster. Cloudflare moved a batch of premium models (Kimi, DeepSeek, GLM) behind Workers Paid (ledger, 2026-11-18) and retired several Llama models with 410s (2026-11-20). OpenRouter's `:free` roster churns every fortnight; of the June 2026 free set, essentially none were still free by September (secondary).
3. **The trial dressed as a tier.** Cerebras, Alibaba, Together, Nebius, SambaNova, DeepInfra all still appear in "free API" posts as tiers; all now require a card and a purchase. This is where most stale blog posts point.
4. **The product sunset.** GitHub Models (2026-07-30), Sora API (2026-09-24), Hetzner's experiment (2026-12-08). No migration path offered; a blog page and a redirect.
5. **The capacity collapse.** Altare, in 24 hours, because agent traffic ate the fleet. This is the failure mode nobody prices: free tiers are sized for humans typing, not for `while true` loops — and the whole industry's agent tooling is a `while true` loop.

### The uncomfortable part

Of the 21 tiers that died in the ledger window, **six were providers first added inside the same window** — median life about **24 days**: Inferaft 5 days (added 2026-11-21, dead 2026-11-26), Onomeo 22, Arli 24, IteraCompute 35, LLM7.io 94, Hetzner 111. (A seventh, Hyperbolic, has a ledger entry dated before its own arrival — the data is internally inconsistent, which is its own small warning about trusting any single list.) The free-tier market is not a shrinking floor; it is a rotating door with a very short average tenancy. Building on a *named provider's* free tier is roughly as durable as building on a specific blog post.

---

## 4. The economics

**Assumption, stated plainly:** 10,000 calls/day, 1,500 tokens per call, split 1,000 input / 500 output (a typical RAG-answer or extraction call). Month = 30 days → **300,000 calls, 300M input tokens, 150M output tokens per month**. Change the split and the numbers move; the ratio between free and paid does not.

### 4.1 What the same workload costs at list price

| Option (list price, per 1M tokens) | In / Out | Monthly at 10k calls/day | Source |
|---|---|---|---|
| OpenRouter cheapest host, gpt-oss-120b | $0.037 / $0.170 | **$36.60** | openrouter.ai/api/v1/models (cheapest listed provider; varies) |
| Cloudflare glm-4.7-flash | $0.060 / $0.400 | **$78.00** | developers.cloudflare.com/workers-ai/platform/pricing/ |
| Cloudflare gpt-oss-20b | $0.200 / $0.300 | **$105.00** | same |
| Groq gpt-oss-20b | $0.170 / $0.360 | **$105.00** | console.groq.com/docs/models |
| Gemini 2.5 Flash-Lite | $0.100 / $0.400 | **$90.00** | ai.google.dev/gemini-api/docs/pricing |
| Groq gpt-oss-120b | $0.330 / $0.710 | **$205.50** | console.groq.com/docs/models |
| Cloudflare gpt-oss-120b | $0.350 / $0.750 | **$217.50** | workers-ai pricing |
| Gemini 3.1 Flash-Lite | $0.250 / $1.500 | **$300.00** | gemini pricing |
| Gemini 3.5 Flash-Lite | $0.300 / $2.500 | **$465.00** | gemini pricing |
| Gemini 3.8 Flash (until 31 Dec 2026) | $0.750 / $3.750 | **$787.50** | gemini pricing |
| Gemini 3.8 Flash (from 1 Jan 2027) | $1.500 / $7.500 | **$1,575.00** | gemini pricing (announced price step) |

Arithmetic, one line: `300 × in_price + 150 × out_price`. That is the whole model. Cheap tier ≈ **$0.00012–$0.00073 per call**.

### 4.2 What the same workload gets for free

| Free tier | Daily call capacity at 1,500 tokens/call | Share of 10k/day | How it binds |
|---|---|---|---|
| Groq Free | **100** | **1.0%** | 100 RPD per model (and 200K TPD ≈ 133 calls) |
| Cloudflare Free (gpt-oss-120b) | **152** | **1.5%** | 10,000 Neurons/day ÷ 65.9 Neurons/call |
| Cloudflare Free (gpt-oss-20b) | **314** | **3.1%** | ÷ 31.8 Neurons/call |
| Cloudflare Free (glm-4.7-flash) | **422** | **4.2%** | ÷ 23.7 Neurons/call |
| OpenRouter `:free`, no credits | **50** | **0.5%** | 50 RPD |
| OpenRouter `:free`, ≥$10 lifetime | **1,000** | **10%** | 1,000 RPD |
| Vercel Gateway ($5/mo at Cloudflare-glm rates) | **641** | **6.4%** | credit burn |
| Vercel Gateway ($5/mo at Groq-120b rates) | **243** | **2.4%** | credit burn |
| Cohere Trial | **33** | **0.3%** | 1,000 calls/month |
| IBM Lite | **≈7** | **0.07%** | 300,000 tokens/month |
| NVIDIA NIM | **10,000** | **100%** | **but trial-only by contract** |
| OVH AI Endpoints | **≈576,000** | **100%+** | rate limit only (400 RPM), no quota — beta, no promise |
| Google Free | **unknown** | **unknown** | not published; per-project in AI Studio |
| Mistral / Cerebras / Hugging Face / Together / GitHub Models | **0** | 0% | no free API |

### 4.3 Where the cliff is

The cliff is not a price. It is a **100× gap between what free tiers give and what 500 users need.**

- At 20 calls/user/day, 10,000 calls/day is **500 users**. Nothing that has 500 daily users can run on 100–422 calls/day of headroom.
- The crossover is early: Cloudflare's free 10,000 Neurons/day is exhausted by **152 calls** at gpt-oss-120b prices — about **22 minutes** of a 10k/day workload spread evenly (7 calls/minute), or the first 150 of your users on a busy morning.
- Beyond it, the step is not gradual. Cloudflare: 10,000 Neurons → Workers Paid at $5/month minimum and then $0.011/1,000 Neurons. Groq: 429 until tomorrow, then a card for Developer. OpenRouter: 429 until UTC midnight unless you have spent $10 ever.

**The number that should end the argument:** the entire bill for this workload on a competent cheap model is **$36–$218/month**. A free tier saves you *at most* that — and costs you the ability to serve it. Free inference is not a discount on production; it is a **different product with a smaller maximum**.

### 4.4 The launch-day switch

The realistic plan — develop on free, launch on paid — has a specific shape:

1. **Development** runs at maybe 50–300 calls/day. Groq's 100 RPD, Cloudflare's 152–422 calls, OpenRouter's 50 RPD all fit *if* you keep prompts small. This is the free tier's honest use: it is worth about $0–$200/month, which is exactly what a prototype should cost.
2. **Launch day** multiplies volume 30–100×. Every free tier breaks at once, and they break differently: Groq 429s per model; Cloudflare stops at the neuron line mid-day; Google's free quota (whatever it is this week) is per project and unpublished; OpenRouter caps at UTC midnight.
3. **The switch costs money and time, not just money.** You need a card (Groq and Google both require a payment method to upgrade; Cloudflare needs Workers Paid), a second integration path for whichever vendor you did *not* build against, and a re-run of your latency/cost assumptions — because Cloudflare's 300 RPM, Groq's 10 RPM, and OpenRouter's 20 RPM imply completely different concurrency designs.
4. **Budget it now:** $100–$250/month of inference at launch volume, plus $5–$20 of platform minimums, against $0 revenue. If that number is not survivable on launch week, the product design is wrong, not the vendor.

**Design rule that comes out of this:** put a `provider` interface behind your one call site on day one, keep the token budget per call under ~1,500, and assume the free tier you develop on is not the one you launch on. The switch is a config change only if you built it that way.

---

## 5. Three things that are actually buildable on free inference

Ranked by how well the free tier's real ceiling matches the product's real demand. None of these is glamorous; all three survive a vendor cut.

### 5.1 Rank 1 — Internal tools and back-office batch work (the only shape where free is the right answer)

**Shape:** one company's internal workflow — support-ticket triage, CRM note cleanup, invoice summarisation for accounts payable, nightly document classification. A few hundred to a few thousand calls a day, bursty, tolerant of latency, owned by people who can be told "it's slow today".

**Free tier it leans on:** Cloudflare Workers AI (152–422 calls/day at gpt-oss/glm prices, zero-retention, no-training — the only combination you can put in a client contract), or OVH if you are in the EU and can live with a beta. Google free is fine for a *personal* internal tool but its data-use terms disqualify it for anything containing customer data.

**Ceiling before it breaks:** ~150–400 calls/day free; ~$78–$218/month paid beyond that. Honestly, at that price, upgrade deliberately — a $200/month bill for a tool that saves a person a day a week is not a decision, it's a rounding error.

**Monetisation:** there isn't one, and that is the point. This shape is a **cost saving you invoice as a project**, not a product: a build fee, a support retainer, or a line item inside a consulting engagement. The buyer pays for the workflow and the integration, never for tokens — which is why it is immune to a Groq-style cap cut. If your free tier ends, you pay $200 and the client never notices.

### 5.2 Rank 2 — A narrow B2B utility with a deterministic core

**Shape:** one document type, one schema, one output. Freight-document field extraction, invoice/PO line-item normalisation, contract-clause flagging, product-catalogue attribute enrichment. The LLM does the fuzzy middle; code does the parsing, validation, arithmetic, and the UI. Wrong answers are caught by schema validation and a confidence threshold, not by hoping.

**Free tier it leans on:** Google AI Studio or Groq during development (fast iteration, good tool-use), then whichever cheap paid model wins on cost per document — Cloudflare glm-4.7-flash at $0.06/$0.40 per M, or OpenRouter's cheapest gpt-oss host at $0.037/$0.17 per M. The free tier is a **build-time subsidy**, never a runtime dependency.

**Ceiling before it breaks:** free dies at ~150–400 documents/day, which is exactly the volume of a first pilot — so the free tier carries you through the pilot and the first invoice. At 10,000 documents/day you pay $36–$218/month in tokens, i.e. **$0.00012–$0.00073 per document**, and charge $0.05–$0.50: a 70× to 4,000× spread between price and marginal cost. That spread is the only reason a small company can afford LLM inference at all, and it is why this shape does not care which vendor wins.

**Monetisation:** per-document or per-seat, priced on the customer's saved labour, with an accuracy SLA you can actually measure. The moat is the schema library, the validation rules, and the exception queue — not the model, which is why it survives any provider's cap cut.

### 5.3 Rank 3 — Developer tooling with local fallback

**Shape:** a CLI, linter, or IDE helper that ships with a small local model (llama.cpp / ONNX / GGUF) for the common case and calls a free hosted tier for the hard case. Think commit-message generation, test-name suggestion, log triage, migration-codemod explanations.

**Free tier it leans on:** Groq's 100 RPD or OpenRouter's 1,000 RPD-with-$10 is plenty for burst, because the user's own machine carries the baseline. Local inference costs you nothing per call and cannot be rate-limited by anyone.

**Ceiling before it breaks:** the user's GPU, not the vendor's quota. This is the only shape where the free tier scales *with* adoption instead of against it: more users means more local compute, not more quota.

**Monetisation:** paid licence or support, open-core, or a hosted team dashboard. The honest version: this is a hard business (developers pay for tools reluctantly and churn fast) but it is a *legitimate* one, because nothing you sell depends on somebody else's subsidy.

### 5.4 The tempting shapes, and why they fail

**Reselling access, or wrapping a pool of free keys behind your own API.** This is the shape every "free API business" post implies, and it fails three ways at once.

- **Legally, it is written into the terms you would be breaking.** OpenRouter's ToS prohibits using the service "for purposes of reselling API access to Models or otherwise developing a competing service", and separately prohibits creating "multiple accounts as a single user, for purposes of bypassing or circumventing use limits". Cloudflare's terms bar accessing the service "in a manner that violates or is intended to circumvent Service-specific usage limits, quotas, or other restrictions". These are not grey areas; they are the exact behaviour.
- **Technically, the detection is trivial and the blast radius is total.** Limits are enforced per organisation/project, not per key (Google states this explicitly; Groq states limits apply "at the organization level"). Ten pooled keys under one account share one quota — you gain nothing. Ten pooled accounts need ten identities, ten payment fingerprints, ten phone numbers, and they die together the first time one customer's agent loop trips abuse monitoring. Your product's availability becomes somebody else's fraud review.
- **Commercially, your margin is 100% of a subsidy.** You are arbitraging a giveaway whose owner can withdraw it with an email (Groq, 1 December) or a blog post 24 hours after launch (Altare, 13 November). And you inherit obligations you cannot meet: no SLA, no data-processing agreement, no support path, and — if your customers are in the EU — no lawful basis for the data flow.

**Rotating accounts to stay under the cap.** Same terms, plus identity fraud: "create a false identity, misrepresent your identity, or create multiple accounts" (OpenRouter). It also does not work economically — the engineering cost of managing identity, billing fingerprints, and per-account state exceeds the $200/month it saves.

**A consumer "unlimited free chatbot" funded by ads.** Worth doing the arithmetic rather than dismissing it: a 30-message/day user costs **$0.62/month** at Groq gpt-oss-120b list rates, and consumer display CPMs of $1–$3 with poor fill would yield maybe $0.50–$1.50 per 1,000 impressions *if* every message carried a filled ad. That is thin at best and negative for anyone who actually uses the product. The only version that works is a freemium funnel: free tier for the first N messages, paid after — i.e. you are back to a paid product with a marketing budget.

**The reason "harvest billions on free APIs" keeps resurfacing** is that the free tier works perfectly at exactly the volume where nobody has tested it: 100 calls a day, one developer, no customers. Every rejected shape above is a bet that the provider will not notice, will not enforce, and will not change — three bets that the last four months of the ledger show are all losing.

---

## 6. Can this harvest billions?

No — and the ceiling is not a matter of ambition. Free inference tops out at roughly **100 to 1,000 calls a day per provider** (Cloudflare's 10,000 Neurons buys 152 gpt-oss-120b calls; Groq gives 100; OpenRouter gives 50 or 1,000 depending on whether you have ever spent $10). A product that "harvests" needs tens of thousands of calls a day per thousand users, so free inference covers somewhere between **0.5% and 4%** of a modest real workload — and 100% of nothing. The entire cost it replaces is **$36–$218 a month** on a cheap model, which is why the economics of a free-tier business never scale: you are optimising a line item that is small at the moment it matters and total at the moment it doesn't. For free inference to be a *business* rather than a subsidy, three things would have to be true: you would need a per-token cost 10–100× below list price (which means owning capacity or a wholesale contract, i.e. Altare's problem in reverse), a product whose willingness-to-pay per call rises faster than volume (batch, async, accountability, integration — not chat), and a free tier that exists only as an acquisition funnel in front of a paid engine, sized so that the free users are the ones who never make a call. That is a real company. It is just not a free one.

---

## 7. Could not verify

- **Google's free-tier rate numbers.** RPM/TPM/RPD for text models are no longer published in docs; they are per-project in AI Studio. I did not sign in, so I cannot state them. Anyone quoting "15 RPM / 1M tokens" is quoting an older doc.
- **Groq's free-tier table identity.** The 10 RPM / 100 RPD table is labelled "the base limits for the Developer plan" in the same page that describes the Free tier separately. Three independent outlets report those exact numbers as the new free-tier limits; the doc does not say so explicitly. Treat the numbers as reliable, the labelling as sloppy.
- **Hetzner Inference.** `experiments.hetzner.com/inference` renders only with JavaScript, and `docs.hetzner.com/inference/` 404s. The 2026-12-08 end date is the repo's ledger plus a news item, not a page I read.
- **Scaleway Generative APIs.** Both `scaleway.com/en/docs/...` and the pricing page returned 403 / a JS gate. Not included rather than guessed.
- **Cohere, IBM, Z.AI, Alibaba, NVIDIA data-use and commercial terms.** I read their rate/price pages, not their licence text. Rows 7–10 and the Alibaba trial should be treated as "free, terms unread".
- **OVH permanence and signup.** The docs promise no usage limit and no storage; they do not promise the beta stays free, and I did not test whether creating the Public Cloud project behind the 400 RPM allowance needs a card. "Free" there is a current fact, not a commitment.
- **Vercel commercial terms.** I found no non-commercial clause in the Hobby plan docs or the AI Gateway pricing page, but "no clause found" is weaker than a licence grant — Vercel's account-level terms were not read in full.
- **Secondary figures** (DeepSeek 2026-07-24, Alibaba 2026-10-29, Mistral's November date, the June→September OpenRouter free-roster turnover) come from third-party trackers (free-llm.com, freellmapi.net, klymentiev.com) and the awesome-free-ai-apis changelog, not from the providers' own pages.
- **The aggregators** (freeai.com, freepi.ai) and the trustworthiness audit of the map repo are out of scope for this thread by design — a sibling thread owns them. I used the repo as a claim list and verified a sample against providers; I did not audit its curation.

---

## 8. Handoff

- **Outcome.** Verified free-tier table for 10 tiers (5 fully usable without a card, OVH usable with a signup caveat, NVIDIA/Cohere restricted, Z.AI unquantified, plus the Alibaba trial), with commercial-use and data-training columns traced to provider pages read 2026-12-19; churn quantified from the map's ledger (21 tier deaths / 81 model removals in 114 days) and 11 dated, sourced examples; unit economics at 10k calls/day ($36–$218/month paid, 0.5–4.2% coverage free); three buildable shapes and three rejected ones with the exact ToS clauses that reject them.
- **PR.** None. Research thread; no code.
- **Needs.** Nothing blocking. If the person wants the "what does a free tier actually cost you in rights" question answered for a specific use case (e.g. a client's data), I would need that use case — rows 1 vs 2/3 diverge sharply on training and human review.
- **Cost.** Zero API spend. All evidence is fetched documentation (≈6 MB of HTML/JSON in `/tmp/kitagawa/free-ai/catalog/`), plus one NVIDIA PDF.
- **Lesson.** The number that matters is not the RPM on the marketing page but the *token* budget behind it: Cloudflare's "10,000 Neurons" sounds abstract until you divide it and get 152 calls; and a provider's docs can be internally inconsistent about which plan a table describes — check the table against the vendor's own announcement before you build on it.
