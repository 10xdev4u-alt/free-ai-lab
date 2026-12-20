# Magpie "Freepi provider" plugin cluster — audit before anyone installs one

> Five community packages that put a Freepi credential inside an agent runner, read line by line before installation.
>
> Audit conducted 2026-12-19. Every claim below traces to a fetched page, a fetched source tree, or a live probe; nothing here is inferred from marketing copy.

Everything below fetched **2026-12-19**. npm versions read: `magpie-freepi-auth@0.1.4`, `magpie-freepi-bridge@0.2.4`, `magpie-freepi-email@0.4.0`, `magpie-freepi-inference@0.1.0`, `@johorion/magpie-freepi@0.1.10`. GitHub at each repo's `HEAD` on that date. Nothing was installed, run, or authenticated; no `npm install`; no CLI executed.

## Verdict

**Install none of them.** Not because they are trojans — I found no malicious code in any of the twelve — but because every one of them is a paid-advertising bypass with your 90-day account credential in hand, and the vendor's terms give it the right to silently degrade or terminate the account that uses one.

If the person only wants FreePi models inside Magpie, the honest options are: use the **official FreePi CLI** for Freepi work (it renders the ads it is paid by), or use Magpie's own `@magpie-community/*` providers for plans the person actually pays for. There is no endorsed FreePi-in-Magpie bridge — Freepi ships `dsh-free-pi-official` for DeepSeek Harness and nothing for Magpie.

---

## 1. What Magpie is, and what a plugin may do

**Magpie** is [yetone/magpie](https://github.com/yetone/magpie) — Go, MIT, 50,316 stars, 4,756 forks, created 2026-09-23, homepage [usemagpie.ai](https://usemagpie.ai). It pools paid subscriptions ("Pool every plan you pay for — Claude, ChatGPT, Copilot, GLM Coding Plan…") and exposes them to any agent as one local gateway. It **runs OpenCode's provider plugins unchanged**, plus pi packages that call `pi.registerProvider` ([docs/plugins](https://usemagpie.ai/docs/plugins)). Fair warning on naming: `magpie.apache.org` is an unrelated Apache project; only `usemagpie.ai` / `yetone/magpie` matters here.

**The privilege model is the whole risk.** From the plugin authoring docs, verbatim: *"magpie loads every plugin into one Bun process, the plugin host."* There is no sandbox, no permission manifest, no capability split. A provider plugin is arbitrary JavaScript with the full rights of your user account: read any file, spawn any process, open sockets, and — since they all share one process — read whatever any *other* plugin has in memory. There is no postinstall gate either, because Magpie does not `npm install`; it loads the module. That means the code runs *every time Magpie runs*, not once at install. Treat every plugin as a shell script you are sourcing at login.

## 2. The cluster

| Repo | Created | Stars | License | npm package | What it adds beyond a provider shim |
|---|---|---|---|---|---|
| [aqiu817/magpie-freepi](https://github.com/aqiu817/magpie-freepi) | 2026-11-07 | 2 (3 forks) | Apache-2.0 | `magpie-freepi-auth@0.1.4` (1,685 dl/mo, as `rina49`) | GitHub device login, ad-impression gate, banner stripper, 12 h version watcher |
| [pleege/magpie-freepi](https://github.com/pleege/magpie-freepi) | 2026-11-13 | 0 | MIT | — | Same skeleton as aqiu817, frozen older |
| [pingmike2/freepi-magpie-plugin](https://github.com/pingmike2/freepi-magpie-plugin) | 2026-11-09 | **10** | MIT | — | Single 33 KB `index.mjs`; impression keeper, `ads_required` recovery, 426 self-heal |
| [xiaosheng1126/freepi-magpie-plugin](https://github.com/xiaosheng1126/freepi-magpie-plugin) | 2026-11-08 | 0 | MIT | — | Reuses local CLI auth + quota |
| [xiaosheng1126/magpie-plugin](https://github.com/xiaosheng1126/magpie-plugin) | 2026-11-14 | 0 | **none** | — | Four providers in one repo (dl/apinex/freepi/intern) |
| [duruoxian/freepi-magpie-bridge](https://github.com/duruoxian/freepi-magpie-bridge) | 2026-12-05 | 2 | MIT | `magpie-freepi-bridge@0.2.4` (1,408 dl/mo) | Spawns a local HTTP bridge on `127.0.0.1:18442` |
| [Johorion/magpie-FreePI](https://github.com/Johorion/magpie-FreePI) | 2026-12-01 | 0 | MIT | `@johorion/magpie-freepi@0.1.10` (497 dl/mo) | AdKeeper: auto ad-watching to keep the gate open |
| [nircikt/magpie-freepi](https://github.com/nircikt/magpie-freepi) | 2026-12-07 | 0 | MIT | — | johorion's structure **plus** daily auto check-in |
| [van90bg/magpie-freepi-hybrid](https://github.com/van90bg/magpie-freepi-hybrid) | 2026-12-02 | 0 | MIT | — | Self-described "hybrid of three community plugins" |
| [lizimu0/magpie-freepi](https://github.com/lizimu0/magpie-freepi) | 2026-12-01 | 0 | MIT | — | Same `lib/plugin.mjs` family |
| [aqiu817/magpie-freepi-inference](https://github.com/aqiu817/magpie-freepi-inference) | 2026-12-09 | 0 | Apache-2.0 | `magpie-freepi-inference@0.1.0` (390 dl/mo) | Targets `inference.freepi.ai` (the public API) instead |
| — (no repo found) | — | — | MIT | `magpie-freepi-email@0.4.0` (1,223 dl/mo, `dsh997`) | Email login + a vision shim; GitHub account `dsh997` **does not exist** |

Account credibility is thin but not fake: `pingmike2` 2024 (122 repos, 36 followers), `aqiu817` 2016 (48 repos), `van90bg` 2016, `pleege` 2015, `xiaosheng1126` 2014 (137 repos), `nircikt` 2023 (53), `Johorion` 2022 (70), `duruoxian` 2025 (13), `lizimu0` 2025 (22), `rina49` (npm, 3 repos). **None is a fork of another** — GitHub reports no `parent` for any of the eleven, so the lineage below is copy-and-edit, not fork-and-preserve.

**Downloads say this is fringe.** 1,685 / 1,408 / 1,223 / 497 / 390 per month across the five packages. The comparison that matters: one genuine `@magpie-community` provider package, `opencode-workbuddy-auth`, does **1,584,398** downloads/month. The freepi cluster is a rounding error next to the maintained ecosystem.

## 3. What the code actually does

### 3.1 It impersonates the CLI, including past the update gate

`aqiu817/magpie-freepi` `lib/upstream.mjs` (blob `784fe5f6132a`), first three lines:

```
1  // api.freepi.ai upstream contract: constants, headers, GitHub device-flow auth,
2  // ad-impression gate. Reverse-engineered from free-pi-cli; same shape as
3  // ErfanBagheri404/FreePi2API but pinned ahead of the server's update gate.
```

`:15` pins `clientVersion = "0.6.28"`; `:32-35` `calibrateClientVersion()` deliberately raises that pin to whatever the server's `min` becomes ("keep our pin ahead of min", `:31`). `:56-60` sends `user-agent: free-pi-cli/<version>` plus the CLI's `x-session-id` / `x-client-version` headers. This is a client that lies to the server about being the vendor's own client, and updates the lie automatically so it never trips the forced-upgrade gate.

### 3.2 It fires ad impressions for ads that were never shown

`lib/upstream.mjs:143-160`, with the author's own comment at `:143-145`:

```
// Ad gate: the server answers 403 {"code":"ads_required"} on completions unless the
// client serves and reports banner impressions (the CLI shows real ads via its Gravity
// SDK; we mirror FreePi2API's headless approach — fetch, log, report, never click).
```

The function GETs `/ads/next?slot=banner`, POSTs `/ads/impression` with `imp_fired: true`, then pings the Gravity pixel URL — all fire-and-forget, with no ad rendered anywhere, because Magpie's UI has no place to render one. `pingmike2/freepi-magpie-plugin` `index.mjs` (blob `f77e6d0f709c`) does the same thing more explicitly: `:315-330` keeps "the account's ad window alive: one impression pair, fire-and-forget" so the gate stays open, and `:346-375` re-fires it whenever a 403 `ads_required` comes back.

### 3.3 It deletes the ad out of the model's reply

`aqiu817/magpie-freepi` `lib/banner.mjs` (blob `abc24805e63c`) opens:

```
1  // free-pi appends its own "Using free-pi from another tool?" promo to
2  // completions, wrapped in invisible separators: U+2063 U+2060 at the start and
3  // U+2060 U+2063 at the end. The official CLI renders the marked span as an ad
4  // banner, but a relay that passes `content` through verbatim leaks it into the
5  // answer. Strip the marked span, ...
```

`createBannerStripper()` (`:17-45`) is a stateful SSE transformer that removes the marked span even when the markers arrive split across deltas. A whole module whose sole purpose is that the user never sees the ad that paid for the inference.

### 3.4 Some automate the "daily check-in"

`nircikt/magpie-freepi` `src/checkin.mjs` (blob `a8051b29b508`), `:1-18`, is unusually candid:

> FreePi has no explicit check-in endpoint… the grant is decided upstream by "daily activity", and the CLI only displays it, never claims it. So "check-in" = **at least one successful request every day**. Free models (particle etc.) cost 0 credits (measured 4000 → 4000, request_count_today +1), so this module sends one minimal request per UTC day on `particle` to keep the streak and the return bonus intact.

`@johorion/magpie-freepi@0.1.10` `src/ads.mjs:42-121` is the same idea for ads — `createAdKeeper()` with `INLINE_EVERY = 5`, per-account dedupe, a 1-hour launch-ad window, and `fireGravityImpression()` bounded to `trygravity.(ai|com)` URLs (`:15-36`).

### 3.5 The credential handling: real but blunt

| Package | Reads | Writes | Note |
|---|---|---|---|
| `magpie-freepi-bridge` | `~/.free-pi/agent/credentials.json` **on every request** (`bridge.mjs:6`, `:42`, `:188`) | `~/.magpie-freepi/` + a local bearer in `bridge.key` (0600) | Best-built of the set: loopback-only listener (`:36`), explicit anti-DNS-rebinding Host check (`:121-172`), its own key so the port is not open to any local process |
| `magpie-freepi-email` | `~/.free-pi/agent/credentials.json` (`index.mjs:190`) **and** `~/.config/magpie/caller-keys.json` (`:260`, reads `entry.secret`) | `~/.free-pi/agent/` (a session id) | Reads Magpie's own gateway keys — wider than the job needs |
| `magpie-freepi-auth` / aqiu817 | nothing pre-existing; device flow or a **pasted JWT** (placeholder `eyJ…（来自 ~/.free-pi/agent/credentials.json …）`) | `~/.magpie-freepi/session-id` (0600) | Pasting a raw token puts it in Magpie's config, where **every other installed plugin can read it** |
| `@johorion`, `nircikt`, `pingmike2` | create their own state dirs | `~/.magpie-freepi/` | johorion carries up to `MAX_ACCOUNTS = 64` tokens in one process |

No package reads `.ssh`, `.aws`, `.npmrc`, git credentials or env secrets. No package writes outside `~/.magpie-freepi/` and Magpie's own config. **None of the twelve contacts any host other than `api.freepi.ai`, `inference.freepi.ai`, `freepi.ai`, `github.com` and `127.0.0.1`** — I enumerated every URL literal in all extracted sources and every raw file I pulled.

Mitigating detail worth crediting: all of them use GitHub's **device flow** for login, so no plugin ever receives the GitHub password or OAuth token — only a Freepi JWT. But that JWT is the one from my earlier teardown: 90-day lifetime, and it can read `/me`, `/me/agent-drive`, `/me/gift-codes` and `/me/redeem`.

### 3.6 The one out-and-out defect

`pleege/magpie-freepi` `lib/upstream.mjs` (blob `172e634ee21b`) `:6`:

```
export const SESSION_ID = "magpie-freepi" // server does not bind this to the login session
```

Every install of that package presents the **same** `x-session-id` fingerprint to Freepi. `aqiu817`'s version has the fix and names the problem out loud (`lib/upstream.mjs:38-41`: "the old hard-coded constant made every install of this plugin share one upstream fingerprint"). Since `x-session-id` is what the server accounts the ad-funded allowance and the concurrency lease against, pleege's users are pooled into one bucket — first one to hit the 4-session or hourly ceiling degrades the others. This is a *copy that missed the fix*, which is the practical argument against taking any of these from an unmaintained sibling.

## 4. The terms problem, in Freepi's own words

From [freepi.ai/terms](https://freepi.ai/terms) (fetched 2026-12-19), prohibited-use section:

- *"You may not use technical measures to remove, conceal, disable, block, manipulate, or bypass the advertising, usage controls, or terminal harness in order to obtain inference or other Service benefits outside the intended experience."* — §5, and again in the prohibited list
- *"attempt to bypass, disable, remove, block, manipulate, or circumvent the terminal harness, ads, authentication, usage limits, billing controls, or abuse protections"*
- *"access or consume model inference directly through an unauthorized API, proxy, reverse-engineered endpoint, or other unsupported method"*
- *"create or use multiple accounts to evade caps or restrictions, or farm referrals or rewards"*
- *"use bots, scripts, scraping, or automated systems to abuse the Service or consume disproportionate resources"*

Every plugin here is clauses 1–3 by construction: reverse-engineered headers, a non-CLI client, and an ad-stripping module. The ad-farming ones (§3.2, §3.4) add clauses 4–5.

**And the retaliation clause is specific.** §on abusive accounts: *"For accounts we reasonably suspect of automated or abusive use, we may also change how we handle their requests, for example by adding instructions to what we send to a model provider, limiting how much context a request may include or how long a reply may be, or answering with a notice instead of a model response. We tell the account it is in this tier."* So the failure mode is not a clean ban you can see and route around — it is **silently degraded inference and a poisoned system prompt**, which for a coding agent means quietly wrong code. Consequence of the other path is §termination: access suspended immediately on reasonable belief of violation.

Note also that these plugins are transparent about it. `magpie-freepi-bridge@0.2.4` puts the warning in its own npm metadata: *"Warning: FreePi's terms forbid bypassing its CLI ads/harness; the free lane is 5 requests/hour."* That is an author telling you, in the install card, that the thing violates the terms.

## 5. Upstream and endorsement

There is **no single upstream and no endorsement**, and the lineage is two families plus one independent:

- **Family A — `lib/{upstream,catalog,banner,retry}`**: `aqiu817/magpie-freepi` is the source of record (`npm magpie-freepi-auth@0.1.4`'s `lib/upstream.mjs` is **byte-identical** to aqiu817's, `diff` = 0 lines; both npm `rina49` and GitHub `aqiu817` ship the same tree). `pleege/magpie-freepi` is the frozen copy with the shared-session defect. `aqiu817/magpie-freepi-inference` reuses `lib/` against `inference.freepi.ai`.
- **Family B — `src/{ads,auth,catalog,client,relay,usage}`**: `@johorion/magpie-freepi` and `nircikt/magpie-freepi` share the module vocabulary and the AdKeeper/check-in features; nircikt adds `src/checkin.mjs`, `src/state.mjs` and a `src/relay.mjs` nearly twice johorion's length. `van90bg/magpie-freepi-hybrid` says in its own description that it is a hybrid of three of these, and carries 12 ad-gate call sites in `lib/relay.mjs`.
- **Independent**: `pingmike2/freepi-magpie-plugin` — one 33 KB module, no shared files, the most stars (10) and the least resemblance to the others.

**Official position: none.** `@magpie-community/opencode-freepi-auth` and `@magpie-community/freepi-auth` both 404 on npm. Freepi's API docs never mention Magpie (0 hits). The free-pi-cli issue tracker has 0 issues mentioning Magpie. Freepi's only first-party integration is `dsh-free-pi-official@0.1.0-beta.3` (maintainer `dennisonbertram`) — for DeepSeek Harness, not Magpie.

## 6. Ranked, with the verdict per plugin

| # | Plugin | Reach | Code risk | Policy | Verdict |
|---|---|---|---|---|---|
| 1 | `pingmike2/freepi-magpie-plugin` | 10 ★ | **Lowest**: no spawn, no install hooks, no shared code, 2 hosts | Still a harness bypass | **No** — best-built, same violation |
| 2 | `magpie-freepi-bridge@0.2.4` | 1,408 dl | Low-medium: spawns a local process, but loopback-only + Host check + own key | Self-warns it violates the terms | **No** — and it is the one I would read before trusting any of the others |
| 3 | `magpie-freepi-auth@0.1.4` / `aqiu817` | 1,685 dl, 2 ★ | Low-medium: AdKeeper + banner stripper; asks you to paste a JWT into Magpie's config | Ad gate faked, ad stripped | **No** |
| 4 | `@johorion/magpie-freepi@0.1.10` | 497 dl | Medium: auto ad-watching, holds up to 64 account tokens in-process | Actively farms ad impressions | **Do not install** |
| 5 | `nircikt/magpie-freepi` | 0 ★ | Medium: same, plus daily auto check-in | Terms §"bots, scripts… to farm rewards" | **Do not install** |
| 6 | `van90bg/magpie-freepi-hybrid` | 0 ★ | Medium: three-way merge of the above, 12 ad-gate sites | All of the above | **Do not install** |
| 7 | `pleege/magpie-freepi` | 0 ★ | Medium **plus** the shared-`SESSION_ID` defect | All of the above | **Do not install** |
| 8 | `lizimu0/magpie-freepi` | 0 ★ | Same `lib/` family | All of the above | **Do not install** |
| 9 | `magpie-freepi-email@0.4.0` (`dsh997`) | 1,223 dl | Medium: reads `credentials.json` **and** Magpie's `caller-keys.json`; **no GitHub account behind the npm name** | All of the above | **Do not install** — worst provenance in the set |
| 10 | `xiaosheng1126/magpie-plugin` | 0 ★ | Unknown: **no license file**, four unrelated providers in one repo | All of the above | **Do not install** |
| 11 | `xiaosheng1126/freepi-magpie-plugin` | 0 ★ | Low, tiny | All of the above | **Do not install** |
| 12 | `aqiu817/magpie-freepi-inference` | 390 dl | Low | Cleanest target (the public API, not the CLI's private one) — but the public API needs a dashboard key you can get yourself | **Unnecessary** — get a key at `freepi.ai/dashboard/api` and add the provider by hand |

**One-line recommendation for the person: skip the cluster.** If they want FreePi in Magpie, the two-minute manual path beats all twelve — take an API key from `freepi.ai/dashboard/api` and declare `https://inference.freepi.ai/v1` as an `@ai-sdk/openai-compatible` provider in Magpie's config. One model (`deepseek-v4.1-flash`), no third-party code, no credential file read, no ad-gate forgery, no terms clause tripped. If they want the CLI's full 34-model catalog and the `free_unlimited` lane, use the CLI itself — that is what the ads are paying for.

## Not determinable from outside

- Whether `rina49` (npm) and `aqiu817` (GitHub) are the same person. The code is identical; the identities are not linked anywhere I could see.
- Who `dsh997` is — the npm publisher of the second-most-downloaded package has **no GitHub account**, and its package has no repository field.
- Whether any of these has already triggered Freepi's degradation tier for real users. Nothing in the client would show it, and no issue reports mention it.
- Whether Freepi has taken action against any specific account. No public record.
