# free-ai-lab

What the free lanes actually do, measured, with the receipts.

Eight model ids behind one OpenAI-compatible endpoint, 126 requests, four of them
decided by executing the model's answer under a test suite instead of reading it.
Every verdict in this repository is re-derived from a stored response body: the
harness in [`bench/harness/`](bench/harness) wrote the raw bytes in
[`data/raw/`](data/raw), and `make regrade` re-decides each cell from those bytes
without touching the network.

The short answer for the free tier of December 2026: **the free lanes are good
enough for chat and for Python-shaped coding, and they fall over on shell.** Two
models passed every task. One refuses to write long prose at all and deflects to
offering you an SVG. Six requests produced nothing gradeable, and every one of
them is preserved as evidence rather than quietly dropped.

## The short version

- **`beam-contributor` passed every task and was the fastest thing here** — 5.1 s
  for a two-sentence answer, 15.5 s and 173 tok/s for a 700-word one, and clean on
  all three executed tasks. If you want one id, this is it.
- **`subq-savant-1.4` and `glyph-cluster` match it on correctness** and are 2–3×
  slower. `glyph-cluster` also produced the only empty body and the only
  mid-stream truncation in the run.
- **Shell is the break point, not Python.** `code-bash` is the worst task in the
  matrix: 7 passed of 14 graded, and the failures are split evenly between wrong
  pipelines and gateways returning nothing at all.
- **`arrow-2.5` refuses to write.** It declined the 700-word explanation on all
  three attempts and offered SVG artwork instead, refused two of the four coding
  requests, and reported **$0.087** of cost — more than every other model in the
  matrix combined.
- **Instruction compliance, tool calling and long-context retrieval are solved
  here**: 16/16, 8/8 and 8/8, including a needle at ~28k tokens and no silent
  model substitution in 126 responses.

## The matrix

Passed / graded per cell. Three attempts for each latency probe, one for
everything else — except `merge`, `bash` and `bugfix`, which were run twice for
seven of the eight models. A `·` would mean no gradeable reply at all; the cells
that lost an attempt to an empty or truncated body show it in the counts instead
(`2/2` from three attempts, for instance).

<!-- matrix:start -->
| model | short | long | ok | line | tool | merge | bash | bugfix | needle | short p50 | long p50 | tok/s | cost |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| `nemotron-3.5-lightning-free` | **3/3** | **3/3** | **1/1** | **1/1** | **1/1** | **1/1** | 0/1 | **1/1** | **1/1** | 9 s | 40.4 s | 66/76 | $0.010897 |
| `beam-contributor` | **3/3** | **3/3** | **1/1** | **1/1** | **1/1** | **2/2** | **2/2** | **2/2** | **1/1** | 5.1 s | 15.5 s | 36/173 | 0 |
| `subq-savant-1.4` | **3/3** | **3/3** | **1/1** | **1/1** | **1/1** | **2/2** | **2/2** | **2/2** | **1/1** | 6.9 s | 29.3 s | 16/45 | 0 |
| `glyph-cluster` | **2/2** | **2/2** | **1/1** | **1/1** | **1/1** | **2/2** | **2/2** | **2/2** | **1/1** | 10 s | 49.3 s | 25/80 | 0 |
| `arrow-2.5` | **3/3** | 0/3 | **1/1** | **1/1** | **1/1** | 1/2 | 0/1 | 1/2 | **1/1** | 7.1 s | — | —/— | $0.087171 |
| `auto-chat` | **3/3** | **3/3** | **1/1** | **1/1** | **1/1** | **2/2** | 0/2 | **2/2** | **1/1** | 8.9 s | 43 s | 61/87 | $0.001081 |
| `auto-coding` | **3/3** | **1/1** | **1/1** | **1/1** | **1/1** | **2/2** | 1/2 | **2/2** | **1/1** | 11 s | 45.3 s | 65/88 | 0 |
| `auto-reasoning` | **3/3** | **3/3** | **1/1** | **1/1** | **1/1** | 1/2 | 0/2 | **2/2** | **1/1** | 11.5 s | 32.9 s | 53/84 | $0.001076 |

<!-- matrix:end -->

By task:

<!-- tasks:start -->
| task | passed | inconclusive | median wall |
|---|---|---|---|
| short | 23/23 | 1 | 8.9 s |
| long | 18/21 | 3 | 34.1 s |
| ok | 8/8 | 0 | 6.6 s |
| line | 8/8 | 0 | 6.5 s |
| tool | 8/8 | 0 | 7.0 s |
| merge | 13/15 | 0 | 16.6 s |
| bash | 7/14 | 2 | 53.3 s |
| bugfix | 14/15 | 0 | 13.2 s |
| needle | 8/8 | 0 | 7.8 s |

126 requests: 107 passed, 13 failed, 6 inconclusive (a transport or upstream error left nothing to grade).

<!-- tasks:end -->

### Reading it

Latency columns are p50 over the attempts that passed, so a model that refused
does not get a fast number for it: `arrow-2.5` has no long-prompt latency at all,
because it never wrote one.

`code-bash` is the honest one. A wrong shell pipeline leaves a wrong answer in
`data/raw`; an empty one leaves this, and the gateway says why:

> `freeai: an empty reply (the model answered nothing; try again) — cut at its
> length, the whole output spent on reasoning (the request's limit was 8000 tokens…)`

A model that is asked for one line of shell, spends eight thousand tokens
thinking about it, and returns nothing, is a model that will look fine in a chat
window and fail in a pipeline.

## The categorisation

<!-- tiers:start -->
| tier | models | why |
|---|---|---|
| **Code-capable** | `beam-contributor`, `subq-savant-1.4`, `glyph-cluster`, `auto/coding` | every executed task passed at least once, including the byte-exact shell pipeline; `auto/coding` lost one shell attempt to a gateway error |
| **Chat-grade, not tool-grade** | `nemotron-3.5-lightning-free`, `auto/chat`, `auto/reasoning` | Python tasks pass, shell does not: refusals on two, a 150 s timeout on one |
| **Not for writing** | `arrow-2.5` | refused all three long-prose attempts and half the coding requests, offering SVG artwork; the only id whose cost is visible in dollars |

Between the two clean models the choice is latency: `beam-contributor` answered
in 5.1 s where `subq-savant-1.4` took 6.9 s, and wrote a 700-word answer at
173 tok/s against 45. `glyph-cluster` is the slowest of the three and the only
model that returned a body cut off mid-stream.

`auto/coding` is the router worth keeping: it produced a passing shell pipeline
once and never failed a task it actually answered. Its weakness is supply, not
skill — two of its three long-prompt calls produced either a timeout or a 502.
<!-- tiers:end -->

## How to reproduce

```sh
# 1. point at an OpenAI-compatible endpoint that serves these ids
export BENCH_GATEWAY=http://127.0.0.1:3425/v1/chat/completions

# 2. run the whole matrix (sequential by design: these are latency measurements)
make bench

# 3. rebuild the flat matrix and check the contract
make check        # csv + regrade + test-graders + validate

# no network at all: re-decide every verdict from the stored bytes
make regrade
```

Requires Node 20+ and Python 3 for the executed tasks. No dependencies: `fetch`
and `child_process` only. Every request is capped at 150 s, every reply is stored
under `data/raw/<model>/<task>-<attempt>.json` before grading, and credential
shapes are redacted on the way in, so a provider that echoes a key back cannot
put one in the tree.

`make test-graders` calibrates the instrument itself: each grader must accept a
known-good answer and reject a known-bad one, including a `merge_intervals` that
passes all six cases while sorting its caller's list in place.

## What is in here

```
bench/harness/     the runner, the tasks, the graders, the fixtures
data/raw/          untouched response bodies, one directory per model
data/results.csv   the flat matrix: model,task,suite,attempt,pass,latency_ms,...
data/results.jsonl the same records with their grader detail
data/schema.json   JSON Schema for a record and for a raw response
data/catalog/      the gateway's own /v1/models snapshot
docs/methodology.md  every prompt, every cap, executed vs read, and the limits
docs/models.md       the catalog snapshot and where the catalog lies
docs/research/       four audits: FreeAI, Freepi wire-level, Magpie plugins, economics
.github/workflows/   schema validation, verdict reproducibility, secret scan
```

## What this cannot tell you

Quality of prose is not scored. Concurrency is untested — one request at a time,
by design. Everything is one window on one evening; free gateways reroute weekly.
And a gateway that swaps models under you can also lie consistently about which
model answered: `returned_model` is recorded on every row and agreed with the
request every time here, but the three `auto/*` routers are *supposed* to answer
as something else, so their field is unverifiable by construction.

For what these services are worth as businesses — the credit pegs, the subsidies
and their expiry dates — read [`docs/research/free-tier-economics.md`](docs/research/free-tier-economics.md)
and [`docs/research/freepi-api-wire-level.md`](docs/research/freepi-api-wire-level.md).

## Licence

Code is MIT; data and prose are CC BY 4.0. The split, and what it means for the
model outputs redistributed under `data/raw/`, is in [LICENSE](LICENSE).

## Citing

Use a tagged release, not the branch — free gateway behaviour does not hold still
long enough for a moving citation to mean anything. Metadata in
[CITATION.cff](CITATION.cff); the `v0.1.0` release carries this exact dataset as a
downloadable asset.
