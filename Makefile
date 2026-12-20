BENCH := node bench/harness/run.mjs
GATEWAY ?= http://127.0.0.1:3425/v1/chat/completions

.PHONY: help bench bench-a bench-b csv validate regrade test-graders summarize readme check clean

help:
	@echo "make bench        run every model, both suites (sets BENCH_GATEWAY if needed)"
	@echo "make bench-a      suite a only: latency, compliance, tool call (cheap)"
	@echo "make bench-b      suite b only: code tasks executed, long-context needle"
	@echo "make csv          rebuild data/results.csv from data/results.jsonl"
	@echo "make regrade      re-decide every verdict from data/raw (no network)"
	@echo "make test-graders calibrate the graders on known-good and known-bad answers"
	@echo "make validate     schema + matrix + secret checks (what CI runs)"
	@echo "make readme       regenerate the README tables from the data"
	@echo "make check        csv, regrade, test-graders, validate"

bench:
	BENCH_GATEWAY=$(GATEWAY) $(BENCH) --suite all

bench-a:
	BENCH_GATEWAY=$(GATEWAY) $(BENCH) --suite a

bench-b:
	BENCH_GATEWAY=$(GATEWAY) $(BENCH) --suite b

csv:
	node bench/harness/to-csv.mjs

regrade:
	node bench/harness/regrade.mjs

test-graders:
	node bench/harness/test-graders.mjs

validate:
	node bench/harness/validate.mjs

summarize:
	node bench/harness/summarize.mjs

readme:
	node bench/harness/summarize.mjs --update-readme

check: csv regrade test-graders validate

clean:
	rm -rf data/.scratch /tmp/bench-logs
