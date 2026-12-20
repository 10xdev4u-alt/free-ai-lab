# Free-AI aggregators and the `free-pi-cli` supply chain: a cold read

> Three services, one aggregator list and the CLI tarball they hand out — read from the wire and the source, not from the marketing.
>
> Audit conducted 2026-12-19. Every claim below traces to a fetched page, a fetched source tree, or a live probe; nothing here is inferred from marketing copy.

Every URL below was fetched on 2026-12-19 unless a different date is shown. No account was created on any of the three services. No dollar was spent.

## Verdict, in five lines

1. **FreeAI is a proxy, not a directory.** You authenticate only to `https://www.freeai.com/api/v1` with a FreeAI token, and *they* hold the upstream accounts for 63 providers — including reseller aggregators that serve closed models. Your prompt reaches at least one upstream you cannot see, chosen per request.
2. **FreeAI's operator is identifiable and the product is weeks old**: Keak AI, Inc., Middletown, Delaware, US (trading as Cheaper Inference), run by Fabrice Mayrand; catalog curated 2026-10-30, legal pages effective 2026-11-17 and 2026-12-07, site still "in preview".
3. **`free-pi-cli` is not spyware.** 81 files, 152 pinned dependency entries, no install hooks, no telemetry SDK, no embedded provider keys, no writes outside `~/.free-pi/`, credentials stored `0600` with `O_NOFOLLOW` and inode checks. The published tarball builds byte-identically from the public repo at tag `v0.6.41` for the chunks I could compare.
4. **But its business model is your code, and it says so.** Freepi routes to undisclosed upstreams ("including providers we have not vetted"), and its terms grant Freepi the right to *"license, share, sell, or otherwise commercially exploit and profit from your Content, resulting session traces, and derived datasets or environments"* — to third-party "AI model developers and data buyers". Source shows the last user + assistant message also going to an ad network, redacted, on every ad-refresh turn.
5. **The GitHub list is the honest one of the three** — it explicitly refuses resellers of closed models and warns about prompt logging — but it is a 9-day-old single-commit repo whose "259 logged changes over 4 months" cannot be verified from git, whose graveyard dates are audit dates rather than end dates, and whose badges promote the author's own paid products.

---

## 1. What each of the three actually is

### 1.1 `freeai.com` — a key-holding proxy with an ad-sponsor business model

| Question | Answer | Evidence |
|---|---|---|
| Router, directory or key-holding proxy? | **Key-holding proxy.** OpenAI-compatible Chat Completions at their own origin; you present a FreeAI token, never a provider key | [API reference](https://www.freeai.com/docs): base URL `https://www.freeai.com/api/v1`, `Authorization: Bearer <your FreeAI token>`; [openapi.json](https://www.freeai.com/openapi.json) lists exactly two paths, `/models` and `/chat/completions`, server `https://www.freeai.com/api/v1` |
| How does routing work? | Per-request, availability-driven, and it may silently swap models | docs: "Even a named model can fall back to another model. Check `model` on the response"; home page: "If a model runs out of capacity, FreeAI tries another free one" |
| Who pays | One ad slot above the chat box, plus a sponsoring partner | home page "How FreeAI stays free" (single sponsor, dismissible ad, "advertisers never see your chats") |
| Catalog | 388 listings / 63 providers claimed; I parsed 46 fully-rendered provider blocks before the "Show all 63 providers" toggle | [models](https://www.freeai.com/models), fetched 2026-12-19 |
| Limits | 100 chat requests/minute per account, **no daily cap** | docs "Usage and privacy"; [free-ai-api](https://www.freeai.com/free-ai-api) |
| Card required? | No — "No credit card ever required" | home page hero; sign-in is via a Cheaper Inference account (GitHub/Google/email) |

**What the catalog badges actually mean.** The page is more careful than a scraper: it states *"Curated October 30, 2026. 6 providers offer access without a key. Providers may train on prompts for 22 listings. **We excluded 71 listings whose terms rule out this use.**"* Badge tallies from the rendered HTML: **"Terms: caution" 81**, "Terms unclear" 12, "Terms allow it" 31, "May train on prompts" 22, "Not flagged" 59, "No key needed" 13, "Starter credit" 41, "Resets daily" 26. So FreeAI is openly flagging that most of what it fronts is legally shaky — that is honest labelling, and it is also an admission about the supply.

**Where the supply comes from matters.** The largest blocks are `xKiro` (39 models), `BazaarLink` (32), `BluesMinds` (22 — GPT-4o, Claude Sonnet/Haiku, Gemini, "Claude Opus 4.5 (VIP)"), `Kilo Gateway`, `AgentRouter`, `TokenHarbor`, `Pollinations` (24, keyless). Several of these are reseller-style aggregators fronting closed models on someone else's accounts. That is precisely the category the third source (the GitHub list) refuses to list: *"No resellers of closed models. Nothing here hands out 'free GPT/Claude' from a stolen or shared key."* FreeAI's own "Terms: caution" badge on 81 listings is the same admission in their own words. I am not alleging theft — I am saying the chain of custody for those specific routes is not knowable from outside, and the vendor says so too.

**Prompt data.** Privacy policy ([freeai.com/privacy](https://www.freeai.com/privacy), last updated 2026-12-13):

- Chats, projects, files, artifacts, memories and cloud-sandbox sessions are **stored**; export and delete are offered.
- "To answer you, FreeAI sends your messages to a free model provider. **Some free providers may train on what they receive**, and the models page says which."
- Usage records are per-request metadata — "the model that answered, the number of tokens, whether it worked and how long it took. **Not what you wrote.**"
- Advertisers get impressions and clicks only; GitHub/connector tokens stored encrypted; hosting on Vercel, database Supabase (US); X conversion tag + Google Tag Manager on their own pages, consent-gated in EU/EEA/UK.
- Not disclosed: which upstream serves a given request, and what that upstream retains. There is no zero-retention option.

**Commercial use / ToS.** There is **no terms page on freeai.com** — `/terms`, `/legal`, `/legal/terms` all return 404 (checked 2026-12-19). The contractual umbrella is the parent product's: [Cheaper Inference Terms and Conditions](https://www.cheaperinference.com/legal/terms), **effective 2026-12-07**, between Keak AI, Inc. and the customer. Those terms are written for business use (18+, "intended for business and professional use"), do not forbid commercial use of outputs, and contain no explicit commercial-use *grant* for the free tier either. You own your content ("Customer retains its rights in Customer Content") and grant Keak a licence to process it to run and improve the services. The upstream free tiers' terms bind Keak, not you — so you inherit no rights from them and cannot see whether the route you used is one they are entitled to resell.

**Operator, country, contact.** Keak AI, Inc., **651 North Broad Street, Middletown, Delaware 19709, United States** — from both the privacy policy and the terms. The founder is identifiable: Fabrice Mayrand, X bio *"Building @Cheaperinfer + Omniroute.online + FreeAI.com + Keak.com"*, Canada ([arrfounder.com profile mirror](https://arrfounder.com/@fabrice_mayrand), fetched 2026-12-19). Contact route published is support/legal through the parent site; there is no Impressum-style page on freeai.com.

**How long has it existed.** Short. Domain `freeai.com` was registered **2011-12-29** (RDAP, Verisign, GoDaddy, privacy-shielded) so the domain says nothing about the product; the product's earliest dated artefact is the catalog note "Curated October 30, 2026". The parent's privacy policy is effective 2026-11-17 and its terms 2026-12-07. FreeAI's own privacy page still describes the service as **in preview** with a site password. Best estimate: **live since roughly late October 2026, i.e. ~7 weeks old at audit time.** I could not corroborate with an archive snapshot because the Internet Archive was offline during the audit (see §5).

### 1.2 `freepi.ai` / `free-pi-cli` — a hosted proxy in front of an agent, monetised by ads and data

Not a router you bring own keys to by default. `src/env.ts` sets `DEFAULT_BASE_URL = "https://api.freepi.ai"`, and `src/provider.ts` registers Freepi as an `openai-completions` provider whose `apiKey` is **your Freepi JWT**. The upstream provider credentials are theirs, server-side. There is **no key pool in the client** — I grepped the whole bundle for `sk-`, `AKIA`, `ghp_`, `xox*` and found zero embedded secrets, and no provider credential files are read.

Bring-your-own-key exists and is well guarded: `src/byo.ts` supports `openai`, `anthropic`, `opencode`, `opencode-go`, `openrouter`, and `guardModelRuntime` refuses two dangerous shapes — a BYO key pointed at Freepi's base URL, and a "Freepi" model reconfigured to send somewhere other than the Freepi base URL. That is a real anti-phishing control, and it is the single most reassuring thing in the codebase.

The free "frontier" models are **Freepi's own upstream accounts and routing**, not a provider free tier you attached and not something scraped into your machine. Their own terms say what the mix is and refuse to name it: *"we may route your requests … to any third-party model provider, inference marketplace, or reseller, **including providers we have not vetted** and whose data practices we do not control … We do not publish which providers we use, because our provider mix and routing are confidential business information."* ([freepi.ai/terms](https://freepi.ai/terms), fetched 2026-12-19).

Claims check: **55,000+ npm downloads** — true, 55,845 total between 2026-08-14 and 2026-12-19, of which 6,578 in the last week (registry.npmjs.org, npm downloads API). **MIT** — true, LICENSE reads "MIT License / Copyright (c) 2026 DappHero Corp / Dennison Bertram". **4.8 trillion tokens processed** — unverifiable, no source given, and not derivable from public data. **"Open source"** — true but qualified: CONTRIBUTING.md calls the repo a *one-way mirror of a private monorepo*.

---

## 2. The supply-chain read

### 2.1 Provenance of the package

| Fact | Value |
|---|---|
| Name / latest | `free-pi-cli` 0.6.41, published **2026-12-19T00:12Z** |
| First publish | 2026-08-14T18:05Z; 79 versions in 4 months (shipping cadence ~5/week) |
| Tarball | 721,398 B, SHA-256 `81d9200f96e9972bdf42ddd2fbc7da9eeb09283f5d51372d3632903fb8a2103e` |
| Maintainer | `dennisonbertram` <dennison+github@dennisonbertram.com>, sole maintainer |
| Repository | github.com/dennisonbertram/free-pi-cli — created 2026-08-17, 151 stars, 31 forks, 33 open issues, MIT |
| Contents | 81 files: 8 bundled JS chunks (2.33 MB), 27 skills, 5 gated skills, `npm-shrinkwrap.json` with **152 pinned entries** |
| Install-time code | **None.** No `preinstall`/`postinstall`/`install` in the package. Only two transitive `hasInstallScript` entries: `@google/genai` and `protobufjs` — both standard |
| Direct deps | `@earendil-works/pi-ai`, `pi-coding-agent`, `pi-tui` 1.2.0; `@gravity-ai/api` 1.4.0 |

### 2.2 Does the tarball match the repo? Yes, on the evidence I could get

The repo does not commit `dist/`, so the comparison is a rebuild. At tag `v0.6.41` (`bun install`, `bun run build`, bun 1.3.13):

- **Two built chunks are byte-identical to published files**: built `chunk-q38qcs14.js` = published `index-77fkv245.js` (`cde9a768…`), built `chunk-s3893b62.js` = published `index-rqwyk9rw.js` (`41c90beb…`).
- Comparing the whole string-literal set of the published dist against the rebuilt dist after normalising minifier suffixes: **59 published-only strings, and all 59 are build artefacts** — chunk filename suffixes, the local `./cli-text-*`, `./main-*` module paths, `workspace:*`, `shrinkwrap:update`, and several minified `typebox`/`zod` predicate fragments that differ only in variable naming. Nothing functional in the published package is absent from the repo build.
- Differences that are real but benign: the published `package.json` declares `@freepi/pi-ads` and `@freepi/shared` as `workspace:*` (they are vendored in the repo under `src/vendor/`), and the repo pins Node `>=22.19.0` while the published manifest says `>=22.15.0`.
- **Hygiene defect found while doing this:** `bun install --frozen-lockfile` fails on tag `v0.6.41` — "lockfile had changes, but lockfile is frozen". The mirror's `bun.lock` does not match its own `package.json`. Consistent with open issue #18 ("Mirror is stale: main is at 0.4.10 while npm ships 0.6.16"), which is exactly the divergence risk the Captain asked me to test for. Today the mirror is current (HEAD = the 0.6.41 sync commit); it has not always been.

### 2.3 What it does with credentials — clean

`src/credentials.ts` is the most carefully written file in the package: rejects symlinks and non-regular files (`O_NOFOLLOW`, `lstat`), re-checks device+inode after open to defeat TOCTOU swaps, atomic rename with mode `0600`. Token lives in `~/.free-pi/agent/auth.json`; a separate `consent.json` records the accepted consent version (currently `4`). `npx free-pi-cli logout` revokes server-side when reachable and deletes locally, and says so when it could not confirm.

The JWT is used for two origins only: `api.freepi.ai` (completions, ads, usage) and — as a SHA-256 hash of the user id, never the token — as a pseudonymous `userId` in the Gravity ad context.

### 2.4 What it phones home with — three channels, all disclosed in code

1. **Completions**: prompts, files and tool results go to `https://api.freepi.ai/v1`, because that is the model.
2. **Ad targeting (the interesting one).** `src/pi-ads` sends an `x-ad-context` header to `api.freepi.ai/ads/next` on banner refresh and on turn end. The payload is base64url JSON of `{user, assistant}` — **your current prompt plus the most recent assistant message** — truncated to ~4 KB and passed through `secretShield.scrubText(redactSecrets(...))` first. It is disabled entirely by `FREEPI_NO_GRAVITY_PIXEL=1`, and it is suppressed with the literal token `none` when the latest pair touches "private" content or a BYO-key run. Ad fetch timeouts are 6.5 s, impressions 3 s, and failures are swallowed.
3. **Gravity pixel.** `pixelId 6cd74804-0541-4d9b-899d-d7fceb465b6f`, storage in `~/.free-pi/gravity`, events to `https://api.trygravity.ai/track/gr-events` and `/track/gr-session`. `nodeDevice()` collects platform, arch, `TERM`, `TERM_PROGRAM`, `COLORTERM`, screen rows/cols and whether `CI` is set. Whether Freepi relays the `x-ad-context` prompt text onward to Gravity is not determinable from the client — the request goes to Freepi's own endpoint with a Freepi token.

There is **no** analytics or crash SDK: zero occurrences of posthog, segment, sentry, amplitude, mixpanel or GA anywhere in dist. The bundled `pi` SDK's own telemetry is force-disabled at startup (`process.env.PI_TELEMETRY = "0"`, `PI_SKIP_VERSION_CHECK = "1"`).

### 2.5 What it writes, and what it will not touch — bounded and defensive

- Writes only under `~/.free-pi/` (`agent/` settings+sessions+auth, `gravity/`, `config.json`). No shell rc, cron, systemd, launchd or `.npmrc` writes anywhere in the bundle.
- Self-update: on a version check, it spawns `npx --yes free-pi-cli@<latest>` with `shell: false`, after validating `latest` against an exact-semver regex. Opt out with `FREEPI_NO_AUTO_UPDATE=1`. This is conventional, but it does mean **the vendor can push new code that runs on your machine by default**.
- Two defensive features worth crediting: a `BASH_DENY` list that blocks `rm -rf /` and `rm -rf ~`, and a secret shield that refuses `.ssh`, `.aws`, `.config/freepi`, `.free-pi`, `*.pem`, `id_rsa*`, `.npmrc`, `.netrc`, `.git-credentials`, `.pypirc` by name and pattern. The agent still has an unrestricted `bash` tool otherwise, and the README is candid: *"The agent can read files anywhere your user account can."*
- No server socket is bound to any interface (`0.0.0.0` appears zero times; the only loopback use is the OAuth callback).

### 2.6 What the terms grant them — the actual finding

From [freepi.ai/terms](https://freepi.ai/terms) (fetched 2026-12-19), verbatim:

> "The Service is free because advertising and the use of your sessions for training and data licensing help fund inference and operations."
>
> "… reproduce, … create derivative works from, display, distribute, **use to train, evaluate, and improve AI models and tools**, build cloud sandbox snapshots and training environments from, and **license, share, sell, or otherwise commercially exploit and profit from your Content, resulting session traces, and derived datasets or environments — both for our own models and services and for third parties (including AI model developers and data buyers)** for their own training and commercial purposes."

The first-run consent screen says the same thing in one line: *"Freepi is free. In exchange, we show you ads and may train on your data. If you want to use Freepi, you accept that. If you don't, don't use it."* (`src/consent.ts`, `CONSENT_VERSION = "4"`.)

That is unusually blunt and I would rather a vendor be blunt than not — but a blunt notice does not change the deal. There is no paid tier, no opt-out of the training grant, and no way to run it with your own key while still using their free allowance. (You *can* run fully BYO-key, in which case the ad-context header is suppressed — but then you are just paying your own provider and gaining nothing from Freepi.)

### 2.7 Repo / maintainer credibility, and the issue tracker

- **Dennison Bertram**, NYC. GitHub account created 2025-08-25, 210 public repos, 61 followers, bio "prev: Co-founder and CEO, Tally.xyz" (Tally is a real, well-known DAO-governance company). Copyright line names **DappHero Corp**. This is a named operator with a track record, not an anonymous npm account — a materially better signal than most `npx -y` packages I look at.
- **Issue tracker, 33 open / 18 closed, read 2026-12-19.** No complaints of account bans, revoked access, or unexpected charges. What is there is a different failure mode: **credit burn**. #48 "the credits are consumed rapidly and freepi cannot be used again" (2026-12-11), #27 "ads disappear in terminal and credit gone so fast" (2026-11-26), #20 "why the credits gone faster than yesterday" (2026-11-10); plus service reliability (#38, #40, #13, #21) and login breakage (#37, #44, #11, #12). Also #18 on the stale mirror, and #43 on `savant-1.4` rejecting long conversations. So: users are not reporting robbery, they are reporting that the free allowance is smaller in practice than in the pitch.

---

## 3. `awesome-free-ai-apis` — the graveyard and the churn numbers

Repo: [github.com/RitOnchain/awesome-free-ai-apis](https://github.com/RitOnchain/awesome-free-ai-apis), **created 2026-12-10T15:21Z, pushed 2026-12-10T21:54Z, exactly one commit**, 3,206 stars, 387 forks, 15 open issues, MIT + CC BY 4.0. Owner "Venus" (`RitOnchain`), account 2024-10-08, 10 public repos.

**What it actually contains:** 89 providers in `data/providers.json`, 458 routes across 96 files in `providers/`, 7 guides, 259 entries in `data/changes.json`, 26 in `data/ended.json`. Structurally clean — every provider has `rate_limit`, `quota`, `card`, `phone`, `verified` fields, and a build script regenerates README from data.

**The graveyard, counted from `data/ended.json`:** 26 entries; **20 dated, 6 undated** ("Before Aug 2026 / date n/a": Nscale, Lepton AI, Kluster.ai, GitHub Models, Coze, Chutes.ai). Dated span: 2026-08-19 → 2026-12-08. Monthly tally: 1 in Aug, **9 in Oct, 9 in Nov**, 1 in Dec.

**Median lifespan: not computable, and the data is the reason.** There are no start dates anywhere in `data/` — `providers.json` has no `since`/`launched` field, and `ended.json` carries only `ended`. Worse for any "median" claim: **nine of the twenty dated entries share audit dates rather than end dates** — 2026-10-13 alone covers DeepSeek, Grok/xAI, Hugging Face Inference, Together, SambaNova, DeepInfra, Inference.net, Venice and Mistral. Those are the days the author noticed, not the days the tiers died. So the honest statement is: *nine free tiers ended within the nine weeks from October to December that the author was watching*, not "median lifespan = X".

**Churn, which the data does support:** 259 logged changes, dated 2026-08 (9), 2026-10 (112), 2026-11 (114), 2026-12 (24) — note the empty September, so the "4 months" is really ~2 active months at ~65 changes/month. Composition: 81 "Models no longer free", 78 "New free provider", 78 "Free models added", 21 "Free tier ended", 1 "Free again". **102 of 259 changes (39%) are adverse** — a free route disappeared or shrank. A free-tier stack built from this list should be expected to lose roughly two-fifths of its routes' worth of change every time the list moves, and it moves about twice a week.

**Does it recommend things it has a stake in? Yes.** Both badge-linked domains are the author's own:

- **hft.md** — "Learn quant finance in 3D motion", sells "The Claude Quant Playbook" ebook, footer "Follow @RitOnchain" (2 mentions).
- **quants.md** — "AI Trader Library · Claude Code for traders", **5 mentions of `@RitOnchain`**, including "Ebook @RitOnchain", same ebook.
- The README also carries a sponsor banner ("Supported by OneClick AEO") and X-follow CTAs in every provider page footer.

So the list is a genuine dataset wrapped in a funnel for the author's course, ebook and audience. That does not make the data wrong — it does mean the rankings ("best picks") should be read as editorial, not independent.

**Spot-check of five providers against the vendors' own docs (2026-12-19):**

| Provider | Repo claim | Vendor page | Verdict |
|---|---|---|---|
| Cloudflare Workers AI | "10,000 neurons/day", no card | developers.cloudflare.com: "10,000 Neurons per day at no charge" | **matches** |
| Cohere | "1,000 API calls/month (trial key)", "20 requests/minute" | docs.cohere.com: "Trial keys … limited to 1,000 API calls a month"; per-model table "Trial rate limit … 20 req / min" | **matches exactly** |
| Cerebras | "$5 after adding a verified payment method (expires after 30 days)", "5 RPM, 30K uncached / 90K total TPM, 1M tokens/hour and day (Free Trial)", card required | inference-docs.cerebras.ai: "$5 in free credits after adding a verified payment method", "expire 30 days after they're granted" | **matches on the offer and card requirement**; the per-model RPM/TPM figures I could not confirm line-by-line (the page states limits are per-model and illustrates with different numbers) |
| Google AI Studio | "Varies by model (per-model limits are now shown only inside AI Studio)" | ai.google.dev/gemini-api/docs/rate-limits publishes per-model Free-tier RPM/TPM/RPD tables in the docs themselves, *and* links the AI Studio dashboard | **half right** — "varies by model" is correct, "only inside AI Studio" overstates it; the numbers are in the public docs |
| Groq | "30 RPM; 8K TPM on most chat models", "1,000 requests/day and 200K tokens/day" | console.groq.com/docs/rate-limits is client-rendered; my fetch returned 5.8 KB of shell with no table | **could not verify** |

Three of five verified exactly against the vendor's own page, one right in substance but imprecise about where the numbers live, one not verifiable — that is a better hit rate than the graveyard's date hygiene would predict, and it supports the read that the *provider pages* are careful even where the *marketing framing* is loose.

---

## 4. What I would not run, and why

1. **Do not run `free-pi-cli` on any repository you would not license to a data broker.** Not because the code is dirty — it is cleaner than most — but because the terms sell session traces, including "derived datasets", to third parties. The code review cannot make that clause go away. If it is run at all: `FREEPI_NO_GRAVITY_PIXEL=1` (kills the ad-context header and the pixel), `FREEPI_NO_AUTO_UPDATE=1` (no silent code push), a throwaway project, no secrets in the tree, and a fresh shell with no provider keys exported. I deliberately did **not** execute it: static analysis was conclusive, and running it would have meant signing in with GitHub and handing a live code session to a vendor whose own terms monetise it — an actual data event bought for no additional safety evidence.
2. **Do not route private or client code through FreeAI.** Chats are stored, the upstream is chosen per request and not disclosed, some upstreams train, and there is no zero-retention mode. The catalog's own badges say "Terms: caution" on 81 listings.
3. **Do not depend on the FreeAI free tier for anything with a deadline.** The supply is other people's free tiers; 39% of the changes in the comparable list are adverse, and FreeAI already had to exclude 71 listings on terms grounds.
4. **Do not cite "median free-tier lifespan" from the graveyard.** The repo has no start dates and its end dates are audit dates. Use "9 ended in 9 weeks of watching" instead.
5. **Do not treat the awesome list's "best picks" as independent.** The two linked domains are the author's own products.

---

## 5. Could not verify

- **FreeAI's launch date.** The Internet Archive returned "Temporarily Offline" for every CDX query during this audit, so no first-capture date exists; RDAP gives only the 2011 domain registration, and the operator shields the registrant. My "late October 2026" figure rests on the catalog's own "Curated October 30, 2026" line plus the parent's November/December legal effective dates.
- **FreeAI's own terms of service.** `freeai.com/terms` is a 404 (as are `/legal`, `/legal/terms`, `/faq`, `/about`). I used the parent's (Cheaper Inference / Keak AI, Inc.) terms and privacy as the governing documents because FreeAI's privacy page says accounts are Cheaper Inference accounts — but there may be product-specific terms elsewhere that I could not locate.
- **Whether FreeAI actually serves requests today, and at what quality.** That needs an account. I did not create one: signup is gated behind a Cheaper Inference account (GitHub/Google/email), the site is still in preview, and nothing about the architecture question required a live key. No payment details were requested at any point I could observe.
- **Whether Freepi relays prompt text onward to Gravity.** The ad context goes to Freepi's own `/ads/next`; the client SDK can send conversation turns to Gravity, but only the server side decides whether that happens. Not determinable from the tarball.
- **Freepi's "4.8 trillion tokens processed".** No public source; not derivable from npm, GitHub or the API.
- **Groq's free-tier numbers** as listed in the repo (page is client-rendered; no table in the HTML).
- **Cerebras per-model trial RPM/TPM** line-by-line — the offer and card requirement match; the specific 5 RPM / 30K / 90K figures I could not find verbatim.
- **Who is behind `xKiro`, `BazaarLink`, `BluesMinds`** — the reseller aggregators carrying most of FreeAI's closed-model listings. `xkiro.com` resolves (200); the others I probed did not. Establishing whether those routes are licensed or shared-key is beyond what public pages can show, which is itself the risk.
- **The 259-change history of the awesome list.** It is presented as four months of log entries inside a single commit dated 2026-12-10; git cannot corroborate any of it.

---

## Appendix — files and checks run

- `/tmp/kitagawa/free-ai/aggregators/freepi-src/package/` — extracted tarball 0.6.41 (`sha256 81d9200f…`)
- `/tmp/kitagawa/free-ai/aggregators/repo/` — clone of the public repo, checked out at `v0.6.41`, rebuilt with bun → `repo/dist/` (compared against the tarball)
- `/tmp/kitagawa/free-ai/aggregators/awesome/` — shallow clone of the list repo; `data/*.json` analysed with Python
- `/tmp/kitagawa/free-ai/aggregators/vendor/` — five vendor pages used for the spot check
- `freeai-*.html`, `fa-*`, `ci-legal-*`, `fp-terms.html`, `fp-privacy.html`, `build.log`, `build2.log`
