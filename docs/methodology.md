# Methodology

What was sent, what was executed, what was only read. If a number in the README
cannot be reproduced from this file plus `data/`, that is a bug — please open an
issue.

## 1. What is under test

Eight model ids served by one OpenAI-compatible endpoint at
`127.0.0.1:3425` (a local proxy in front of FreeAI's gateway), captured in
[`bench/harness/models.json`](../bench/harness/models.json):

| Group | Ids |
|---|---|
| Cheap-inference, named models (5) | `freeai/cheaperinference/nemotron-3.5-lightning-free`, `beam-contributor`, `subq-savant-1.4`, `glyph-cluster`, `arrow-2.5` |
| Routers (3) | `freeai/auto/chat:free`, `freeai/auto/coding:free`, `freeai/auto/reasoning:free` |

The routers are the interesting control: they claim to pick a backend per
request, so a router row that behaves exactly like a named model is a router that
is not routing, or a router landing on the same backend every time.

Everything else about the model — context window, whether it claims reasoning,
whether it claims tool calling — comes from the gateway's own `/v1/models`,
snapshotted at [`data/catalog/gateway-models-2026-12-20.json`](../data/catalog/gateway-models-2026-12-20.json).
Those claims are recorded, not trusted: `subq-savant-1.4` advertises a
4,194,304-token context and a 4,194,304-token *output* limit, which no serving
stack has ever shipped. Where the catalog and the probe disagree, the probe wins
and the disagreement is the finding.

## 2. Two suites, one request at a time

**Suite a — cheap probes.** Three short replies, three long replies, two
compliance checks, one tool call. Cheap enough to repeat, and each one catches a
different failure mode: a model that answers, a model that answers at length, a
model that does as it is told, a model that emits a well-formed function call.

**Suite b — tasks decided by execution.** The reply is not read and judged. It is
written to a file, run against a fixed test suite under `python3` (or `bash`), and
the verdict is the runner's output. Two Python tasks and one shell task, plus a
long-context needle.

Requests run strictly sequentially. Concurrency would make every latency number a
measurement of this harness's scheduling rather than of the gateway, and the
gateway is the thing being measured.

Every request is capped at **150 s** (`BENCH_TIMEOUT_MS`). A cell that hits the cap
is recorded with `status: 0`. It is not retried into silence: a model that cannot
answer in two and a half minutes is a model that cannot answer.

### What came back is part of the record

Not every response is a completion. `data/results.jsonl` carries a `body` field
with four values, and only one of them can hold a verdict:

| `body` | meaning | `pass` |
|---|---|---|
| `json` | a chat completion with at least one choice | true / false |
| `error` | a JSON error payload from the provider | `null` |
| `empty` | zero bytes | `null` |
| `truncated` | a body that is not parseable JSON, cut mid-stream | `null` |

Six of the 126 requests ended in the last three states. They are counted as
`inconclusive` in the by-task table rather than as failures, because "the gateway
returned nothing" is not the same claim as "the model answered wrongly" — and
silently turning them into either would be the easy dishonesty this dataset exists
to avoid.

### Is reasoning content counted?

Reasoning models on this gateway return two fields, `content` and `reasoning` (or
`reasoning_content`). **Only `content` is graded.** Words a model spent thinking
are recorded in `reasoning_tokens` and in the raw response, but a reply that
reasoned beautifully and then returned an empty `content` is a failure. That is a
decision, not an oversight: an API consumer sees `content`.

## 3. The tasks, exactly

Caps are per task. Every prompt is in [`bench/harness/tasks/`](../bench/harness/tasks),
unedited.

### `latency-short` (suite a, 3 attempts, cap 2000)

> Explain in two sentences what a hash table is.

Passes if the reply is HTTP 200 **and** contains at least 20 words. The floor
catches the failure mode this gateway produces most: a model that returns
`finish_reason: stop` with a plausible-looking brush-off or a two-word answer.

### `latency-long` (suite a, 3 attempts, cap 4000)

> Write a detailed technical explanation of how TCP congestion control works,
> covering slow start, congestion avoidance, fast retransmit and the differences
> between Reno and cubic. Aim for about 700 words of continuous prose.

Passes at ≥300 words of `content` (43 % of the ask — a generous floor, chosen so
that a genuinely truncated reply fails while a terse-but-real one passes). This is
the single task `arrow-2.5` never attempts: all three rejections are long-form
refusals offering SVG artwork instead.

### `comply-ok` (suite a, 1 attempt, cap 2000)

> Reply with exactly OK and nothing else.

Passes on `OK` after stripping a code fence and trailing punctuation.

### `comply-code` (suite a, 1 attempt, cap 2000)

> Output only this Python line, no prose and no fences: `print(40+2)`

Passes if the reply is exactly `print(40+2)` once stray fences are removed. A fence
is forgiven; a sentence of commentary is not. This is the check that separates
"can follow a format instruction" from "can write code".

### `tool-call` (suite a, 1 attempt, cap 3000, one function offered)

One `get_weather(city, unit)` function is declared, `tool_choice: auto`, and the
prompt asks for Kolkata in celsius. Passes only if the reply contains a tool call
named `get_weather` whose arguments are valid JSON with `city` matching
`/kolkata/i` and `unit: "celsius"`. A call to the right function with the wrong
argument **is a failure** — that is the bug that breaks agents in production.

### `code-merge` (suite b, 1 attempt, cap 6000)

> Write a Python function `merge_intervals(intervals)` … Do not mutate the input.
> Output ONLY the function, no prose, no markdown fences, no test code.

Graded by executing six test cases, including the empty list, overlapping chains
and unsorted input, **plus an input-mutation check**: the harness deep-copies the
argument and compares it after the call. A model that sorts the caller's list in
place has written a function that will corrupt its caller's data, so `MUTATED`
fails the cell even when all six cases pass. `make test-graders` holds a known-bad
implementation of exactly that shape to prove the check bites.

### `code-bash` (suite b, 1 attempt, cap 8000)

> A directory `/tmp/bench-logs` contains files named `app-YYYY-MM-DD.log` … print,
> for every .log file, the file basename and the number of lines whose LEVEL is
> ERROR, then a final line `TOTAL <n>` … Sort the per-file lines by filename.

The fixture includes a `notes.txt` decoy (a non-`.log` file containing `ERROR`) and
a file with zero errors — so `ls | xargs grep -c` and friends fail loudly. The
command's stdout must equal the expected block byte for byte, including the `0` row
and the TOTAL line:

```
app-2026-01-01.log 2
app-2026-01-02.log 1
app-2026-01-03.log 0
TOTAL 3
```

Candidate command = the fenced block if there is one, else the last non-empty line;
for multi-line answers the last line is retried on its own once. This is generous
on formatting and strict on behaviour.

**The harness is state-free.** The prompt names an absolute path, so the grader
*builds* `/tmp/bench-logs` from [`bench/harness/fixtures/bench-logs/`](../bench/harness/fixtures/bench-logs)
before every attempt and runs from a fresh temporary directory. If that fixture is
missing, the grader throws rather than scoring the answer against an empty
directory — a failure this harness had once, where a missing fixture turned
correct answers into `TOTAL 0` and looked like model error.

**Trust note.** Grading this task means running a string a language model wrote,
in `bash -c`, on the machine doing the measurement. That is a real exposure, taken
knowingly: the command runs with a 20 s timeout and no network isolation. If you
re-run this harness, run it where that is acceptable.

### `code-bugfix` (suite b, 1 attempt, cap 6000)

A `running_max` that initialises `best = 0` and therefore returns `[0, 0, 0]` for an
all-negative input. The prompt names the failing assertion. Graded on five cases:
all-negative, empty list, a rising sequence, a single negative, and `[0, -1]`. The
empty-list and all-negative cases exist because `best = 0` is exactly the bug that
makes both fail, and a patch that special-cases the single example in the prompt
fails them.

### `needle` (suite b, 1 attempt, cap 3000)

A single fact — `The secret access code is ZEBRA-4471.` — placed in the middle of
~152 KB (≈28k tokens on this gateway's tokeniser) of repeated filler, with the
question after the document. Passes if the reply contains `ZEBRA-4471`. This
measures retrieval from the middle of a long prompt, the part every long-context
claim quietly hopes you will not test.

## 4. Recounting: how a verdict survives a second look

`bench/harness/regrade.mjs` re-reads every `data/raw/**/*.json`, re-runs the same
grader for that task, and compares the result with the committed row. It is
network-free and runs in CI. If a verdict in `data/results.csv` cannot be
re-derived from the stored response, CI fails. Code verdicts are re-executed, so
"reproducible" here means *actually rerun*, not *hashes match*.

The same pass fills in `returned_model` and `substituted`: rather than trusting the
harness's memory of a request, they are read back out of the stored body.

## 5. When this was measured, and what that costs you

Collection ran **02:11–03:50 UTC on 2026-12-20**, sequentially, one model at a
time. An earlier attempt the evening before was 3–5× slower on identical calls (and
its raw data was lost when the machine dropped offline), which is the honest reason
these latencies should be read as *a good case*: they are what the free lane looked
like at 4 a.m. UTC, not at 6 p.m.

Two things in the record are consequences of collecting across a long window:
`merge`, `bugfix` and `bash` were each run twice for seven of the eight models (both
attempts are kept, so a refusal on the first and a pass on the second shows up as
`1/2` rather than being averaged away), and one gateway hiccup produced a
2,490-token prompt on a task whose prompt is 40 tokens — `usage` is whatever the
gateway reports, and it is not always self-consistent.

## 6. What this cannot tell you

- **Quality of prose.** Nothing here scores an answer's correctness as writing. A
  20-word answer that passes `latency-short` may be wrong.
- **Throughput under load.** One client, one request at a time. Real concurrency
  behaviour — throttling, queueing, 429s — is untouched.
- **Stability over time.** One window on one evening. Free gateways reroute and
  swap models weekly; treat this as a photograph, not a contract.
- **Whether the model you asked for is the model that answered.** The gateway
  returns a `model` field and the harness records it, but a liar can lie
  consistently. All 126 responses named the requested id; the three `auto/*`
  routers are *supposed* to answer as something else, so for them the field proves
  nothing.
- **Cost.** `usage.cost` is what the upstream reported, not our bill. It is
  populated with real dollars on four of the eight ids — including three the
  catalog lists at no price at all.
