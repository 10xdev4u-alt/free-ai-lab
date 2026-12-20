# Model catalog, as advertised

Snapshot: [`data/catalog/gateway-models-2026-12-20.json`](../data/catalog/gateway-models-2026-12-20.json)
(48 entries, straight from `GET /v1/models`). This page records what the gateway
*claimed*; [`../data/results.csv`](../data/results.csv) records what happened when we
asked.

## The eight under test

| slug | id | context | max output | reasoning flag | tool-call flag |
|---|---|---:|---:|---|---|
| `nemotron-3.5-lightning-free` | `freeai/cheaperinference/nemotron-3.5-lightning-free` | 1,000,000 | 65,000 | yes | yes |
| `beam-contributor` | `freeai/cheaperinference/beam-contributor` | 1,048,576 | 131,072 | yes | yes |
| `subq-savant-1.4` | `freeai/cheaperinference/subq-savant-1.4` | 4,194,304 | 4,194,304 | yes | yes |
| `glyph-cluster` | `freeai/cheaperinference/glyph-cluster` | 256,000 | 256,000 | yes | yes |
| `arrow-2.5` | `freeai/cheaperinference/arrow-2.5` | 131,072 | 65,536 | yes | yes |
| `auto-chat` | `freeai/auto/chat:free` | 128,000 | *(unset)* | no | yes |
| `auto-coding` | `freeai/auto/coding:free` | 128,000 | *(unset)* | no | yes |
| `auto-reasoning` | `freeai/auto/reasoning:free` | 128,000 | *(unset)* | no | yes |

## What the catalog gets wrong, before any benchmark runs

**`subq-savant-1.4` claims a 4,194,304-token output limit** — the same number as its
context window, i.e. "you may generate more tokens than will fit back in the
window". No serving stack ships that. Treat any number in that column as marketing
until a probe fills it.

**`glyph-cluster` claims 256,000 output against a 256,000 context**, the same
impossible claim in smaller type.

**No free-lane entry carries a price.** 37 of the 48 catalog rows have a `pricing`
object; none of the nine `freeai/*` rows do. "Free" here is an absence of a
published price, not a documented zero — and the `usage.cost` field in responses
disagrees with that absence. Four ids reported real money:

| id | cost reported across the run |
|---|---:|
| `arrow-2.5` | $0.0872 |
| `nemotron-3.5-lightning-free` | $0.0109 |
| `auto/chat:free` | $0.0011 |
| `auto/reasoning:free` | $0.0011 |
| the other four | $0.00 |

`arrow-2.5` charged more than the entire rest of the matrix combined, and it is the
model that refuses to do the work. That is the cleanest argument in this
repository for reading the bill instead of the price list.

**The router group is not described anywhere.** `auto/chat`, `auto/coding` and
`auto/reasoning` are one-line entries with no stated backend and no stated policy;
`reasoning: false` on all three is contradicted by their replies, which carry
reasoning tokens. A router that says it is not a reasoning model while emitting
reasoning tokens is a router whose metadata is copy-pasted.

## What the catalog gets right

`tool_call: true` on all eight, and it held: 8/8 produced a well-formed call to the
declared function with the requested arguments. `context_length` was never the
binding constraint either — the needle task (~28k tokens) passed on every model,
including `arrow-2.5`, whose token accounting is the one thing in this table that
behaves strangely: it reported 8,427 prompt tokens for the document its siblings
counted at ~28k, yet still retrieved the needle.

## Left out on purpose

**`freeai/cheaperinference/toolcall`** — a ninth free-lane id, listed in the same
catalog, not benchmarked. It is a tool-calling-specialised id, and the `tool-call`
task already measures that capability on models making a broader claim; adding a
model whose entire pitch is one task would inflate the matrix without telling us
anything. It is in the snapshot for anyone who wants to run it: add it to
[`bench/harness/models.json`](../bench/harness/models.json) and run
`node bench/harness/run.mjs --models <slug>`.

**The 39 non-`freeai` rows** (Empero, bitllm and the rest of the local proxy's
catalog) are in the snapshot but out of scope. They are a different product — a
paid-adjacent proxy — and mixing them into a "free gateways" matrix would confuse
two different questions.

## Where the economics live

This repository measures behaviour, not prices. For what the free tiers are worth,
the credit pegs, the subsidies and their expiry dates, see
[`research/free-tier-economics.md`](research/free-tier-economics.md) and
[`research/freepi-api-wire-level.md`](research/freepi-api-wire-level.md).
