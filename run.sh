#!/usr/bin/env bash
# No make? Same commands.
#
#   ./run.sh              full run against BENCH_GATEWAY
#   ./run.sh --resume     fill in whatever is missing, leave the rest alone
#   ./run.sh --validate   no network: re-derive verdicts and check the matrix

set -euo pipefail
cd "$(dirname "$0")"

export BENCH_GATEWAY="${BENCH_GATEWAY:-http://127.0.0.1:3425/v1/chat/completions}"

case "${1:-}" in
  --validate)
    node bench/harness/regrade.mjs
    node bench/harness/test-graders.mjs
    node bench/harness/validate.mjs
    ;;
  --resume)
    node bench/harness/run.mjs --suite all --resume
    node bench/harness/to-csv.mjs
    ;;
  *)
    node bench/harness/run.mjs --suite all "$@"
    node bench/harness/to-csv.mjs
    ;;
esac
