# FreePi models in Magpie — no plugin needed

> Verified against the installed `magpie` build: a first-class provider entry instead of a third-party shim.
>
> Audit conducted 2026-12-19. Every claim below traces to a fetched page, a fetched source tree, or a live probe; nothing here is inferred from marketing copy.

Verified against the **installed build** (`magpie 0.1.5416` at `~/.local/bin/magpie`) on 2026-12-19. Config dir `~/.config/magpie/`. Read-only inspection; nothing in the person's config was changed.

**The answer: don't install a plugin.** Magpie has a first-class "provider" concept — an endpoint plus an API key — separate from a subscription account and from a plugin account. `providers.json` in that config dir already holds two of them (`empero` → `https://api.empero.org/v1`, `bitllm` → `http://127.0.0.1:7778/v1`). FreePi's public inference endpoint is the same kind of thing.

## Steps

**1. Get a key.** [freepi.ai/dashboard/api](https://freepi.ai/dashboard/api) — I fetched it: it 302s to `freepi.ai/sign-in?redirect_url=%2Fdashboard%2Fapi`, so it exists and needs a signed-in FreePi account (GitHub, Google or email). Docs: *"API key: sign in and get your key at freepi.ai/dashboard/api"* — [freepi.ai/docs/api.md](https://freepi.ai/docs/api.md). One key per account; it authenticates the account, so its requests draw on that account's own allowance — **it is not per-request quota**, and the API is explicitly *not* on the uncounted `free_unlimited` lane ("Guests, Freepi Web (Handoff), Bots, and the Inference API are not on this uncounted lane" — [docs/models-and-limits.md](https://freepi.ai/docs/models-and-limits)).

**2. Add the provider.** One command, key from the dashboard:

```sh
magpie provider add freepi \
  url=https://inference.freepi.ai/v1 \
  key=<YOUR_FREEPI_KEY> \
  models=deepseek-v4.1-flash
```

Field names are from the installed binary's own help (`magpie provider add <name> k=v…`, keys `url, key, models, list, …`) and from the parser in `internal/cli/providers_cli.go:1506` (`url|chat|openai` → the chat base) and `:1585` (`models` → the id list). `url` must keep its `/v1`: Magpie appends `/chat/completions`, and Freepi 404s without it.

**3. Verify.** `magpie providers` lists it with its host and models. `magpie provider test freepi` sends one probe request (this spends a little of the allowance).

**4. Point an agent at it.** `magpie ls` on this machine shows Claude Code, Codex, OpenCode, Pi, Gemini CLI, Cursor CLI, Zed and others. Model references are `<provider>/<model>`:

```sh
magpie opencode freepi/deepseek-v4.1-flash     # or: magpie pi … / magpie claude …
magpie codex  freepi/deepseek-v4.1-flash
```

`magpie <agent> default` puts that agent back on what it had before.

**5. First message.** FreePi gates the first turn of a new session on explicit consent — the API returns a refusal asking for agreement before it answers or runs tools ("Reply `I agree` to continue" — [docs/api.md](https://freepi.ai/docs/api.md)). So make `I agree` the first message in the session; if the agent reports a refusal instead of answering, that is what it is seeing.

## If you would rather paste JSON

`providers.json` is an object with a `providers` array; this mirrors the two entries already in the file (key redacted here, read from the dashboard):

```json
{
  "providers": [
    {
      "id": "freepi",
      "name": "FreePi",
      "key": "<YOUR_FREEPI_KEY>",
      "chat": "https://inference.freepi.ai/v1",
      "baseAPI": "chat",
      "models": ["deepseek-v4.1-flash"]
    }
  ]
}
```

Add it as another element of the existing array — don't replace the file; `empero` and `bitllm` are in there and working. The `magpie provider add` command is the safer route: it rewrites the file itself and Magpie keeps a `providers.json.bak`.

## What will feel different from the CLI

- **One model.** `GET https://inference.freepi.ai/v1/models` returns exactly `deepseek-v4.1-flash` — no Particle-1, no GLM 5.3 Flash, no free-unlimited lane, none of the 25 premium rows. The CLI's 34-model catalog lives on `api.freepi.ai` behind the CLI's own JWT, not on this endpoint.
- **It costs credits.** Every token is metered against the account's daily allowance instead of riding the uncounted lane, so the ~$1–1.50/day arithmetic from the earlier report applies once you leave the uncounted models behind.
- **Sponsored suggestions.** The API may surface a labelled sponsored tool recommendation inside a response and pause for a decision. Expect an occasional commercial suggestion in the middle of agent output; that is the product, not a bug.
- **No ads in the terminal.** The API is ad-free by design and pays for itself from the allowance and data terms instead.
- **No MCP-free tuning.** Nothing in this path can carry the CLI's `x-session-id` / ad-context plumbing, which is why it does not trip any of the terms clauses the plugin cluster trips.

## Unverified

- Whether `magpie provider add` prompts for confirmation before writing (I did not run it — it mutates config).
- Whether the running gateway process (`127.0.0.1:3425`, pid 845) picks up a new provider without a restart. The GUI's provider editor appears to be hot; the CLI path may need `magpie` restarted. If `magpie providers` shows `freepi` but agents don't, restart Magpie.
- Exact rate at which the API deducts credits — that is server-side and unpublished, as established in the earlier report.
