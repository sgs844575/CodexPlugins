# Autoresearch setup guide

Turn a vague goal into a loopable experiment. Do this once per target.

## 1. Pick a mechanical metric

The metric must be:

- **Mechanical**: extracted by the tool from `METRIC name=value` lines; no human judgment.
- **Stable**: deterministic inputs, low variance. If noisy, run 3× and use the median.
- **Directional**: lower or higher is strictly better.

Examples: wall-clock runtime of a command, bundle size, test pass count (higher), loss (lower).

## 2. Create `.auto/measure.sh`

```bash
#!/usr/bin/env bash
# must print: METRIC <name>=<value>
start=$(date +%s%N)
# ... run the thing being optimized ...
end=$(date +%s%N)
ms=$(( (end - start) / 1000000 ))
echo "METRIC time_ms=$ms"
```

`run_experiment` will refuse to run anything else while this file exists, so treat it as frozen.

## 3. Create `.auto/checks.sh` (optional but recommended)

A correctness gate that exits non-zero when the change broke something:

```bash
#!/usr/bin/env bash
# example: the optimized module must still produce correct output
node test-correctness.ts
```

Checks run automatically after a passing benchmark; failure forbids `keep`.

## 4. Write `.auto/prompt.md` (the charter)

```markdown
# Goal

Make the startup faster.

# Metric

time_ms (lower is better), from .auto/measure.sh

# Files in scope

src/**, .auto/prompt.md

# Off limits

.auto/measure.sh, .auto/checks.sh, docs/**

# What's Been Tried

(baseline) no change, 42ms
(discard) memoize sort keys, 44ms; revisit if the memory cap is lifted
```

Update **What's Been Tried** after every experiment; it is your loop memory along with the ledger. When you discard an idea, also record the conditions under which it would be worth revisiting (as above: "revisit if ..."), so the judgment survives compaction and the `revisit_nudge` from `log_experiment` can be checked against real reasons instead of guesses.

## 4b. Define secondary-metric constraints (optional)

If optimizing a primary metric must not come at the cost of another dimension (memory, API calls, bundle size), make it a hard constraint: have the benchmark emit `METRIC <name>=<value>` lines for those, then pass `constraints` to `log_experiment`:

```json
{ "constraints": [{ "name": "memory_mb", "maxPct": 105 }] }
```

A keep is rejected if `memory_mb` exceeds 105% of the first run's value; "faster but much heavier" is not a valid keep unless you widen the constraint. Without `constraints`, no secondary check runs.

## 5. Keep session state out of Git

The Codex port excludes `.auto/` and `autoresearch-dashboard.html` from experiment commits and keeps them during rollbacks. Do not stage the ledger. Use a separate, authorized Git worktree on a dedicated `autoresearch/<name>` branch. Leave other checkouts untouched.

## 6. Kick off

1. Verify the selected worktree starts clean except for the reviewed `.auto/` scripts and charter.
2. Pass the absolute worktree root as `workspace` to every call. Use `init_experiment` with a name, metric name and direction.
3. Run the baseline with `run_experiment`. Use `log_experiment` with the measured baseline and the authorized Git policy.
4. Continue with one focused change per iteration, retaining the frozen scripts and stopping at the agreed budget.
