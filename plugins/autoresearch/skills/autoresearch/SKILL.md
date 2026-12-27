---
name: autoresearch
description: "Run a bounded, measurable experiment loop in an isolated Git worktree. 用户明确要求用冻结基准测试反复优化一项指标时使用。"
---

# Autoresearch

Use a separate linked Git worktree on a dedicated `autoresearch/<name>` branch, with a clean starting state outside `.auto/`. Confirm the goal, metric, iteration cap, allowed paths, spending limits and authorization for experiment commits and resets before modifying anything. Do not touch the user's main checkout. All MCP calls require `workspace`, the absolute root of this worktree. Never derive it from plugin paths or project settings. The server binds to one worktree per session.

Set up or resume by inspecting `.auto/prompt.md`, `.auto/log.jsonl` and all scripts. Start a new segment with `init_experiment` only after reviewing the [setup guide](references/setup-guide.md). Never run untrusted scripts. Record baseline measurements first. Freeze `.auto/measure.sh` and optional `.auto/checks.sh`. When a benchmark changes, stop the segment. Use `bash .auto/measure.sh` with `run_experiment`. Before logging, check Git status for unexpected edits and stop if present. Set `authorized: true` for `log_experiment` only with authorization for the corresponding Git changes. Never silently remove unrelated work. When `autoresearchOff` is set, wait for explicit resumption. Do not schedule background continuation.

## Session state (all under `.auto/`)

- `log.jsonl`: append-only ledger of config rows + run rows. Single source of truth.
- `prompt.md`: the session charter (goal / metric / scope / Off Limits / What's Been Tried). Update "What's Been Tried" as you go.
- `measure.sh`: the benchmark; prints `METRIC name=value` lines.
- `checks.sh`: optional correctness gate, run after a passing benchmark.
- `config.json`: optional `{ "maxIterations": N }` override.
- `ideas.md`: optional backlog of hypotheses.

## The loop

For each iteration, exactly one pass through:

1. Read `.auto/prompt.md` (and manually read the ledger tail). **Revisit check**: before picking, check whether the latest result invalidated a previous discard's rollback reason (the `asi.rollback` rows in the ledger); if yes, weigh a targeted retry of that discard alongside the other candidates and annotate it with `asi.revisits_run`; if no, move on. Then pick the next hypothesis; prefer `asi.next_action_hint` from the last `log_experiment`.
2. Make **one focused change** to the code under test.
3. `run_experiment` (the benchmark). Note `metric`, `metrics`, `checks.failed`, `exit_code`. **If the metric looks noisy, use `repeat: 3` and log the returned `median_metric`.**
4. `log_experiment`:
   - metric improved vs baseline → `status: "keep"` (auto-commits with `experiment:` prefix)
   - worse, unchanged, crashed, or checks failed → `status: "discard"` / `"crash"` / `"checks_failed"` (auto-reverts the working tree, `.auto/` survives)
   - pass `asi` with `{ hypothesis, next_action_hint, rollback }`; it is the only memory that survives a revert. When deliberately retrying a previously discarded idea because its rollback reason no longer holds, add `revisits_run: <run number>` to `asi` so the dashboard marks it as a grounded revisit (`↻ Revisiting #N`); verification reruns for measurement noise are not revisits and get no annotation.
     4b. **The ledger is audited**: `log_experiment` rejects writes that break invariants. A keep that does not actually improve, a discarded improvement without a failed guard, broken run numbering, or a crash with un-rolled-back changes are all hard errors, not advice.
5. **Read `confidence`, `plateau` and `doom_loop` from the log result**: low-confidence (red/yellow) improvements are "directional": keep them with a note, or re-measure with `repeat:3` before structural changes. If `plateau: true`, stop re-litigating the last 1%; either confirm with `repeat:3`, start a new segment (`init_experiment`), or summarize. If `doom_loop: true`, you are repeating/oscillating between the same hypotheses; stop and pick a structurally different direction.
6. If `iteration cap` reached → `init_experiment` again for a new target, or stop and summarize.


Use `autoresearch-export` for an authorized dashboard, `autoresearch-off` to pause, `autoresearch-clear` to remove an authorized ledger or `autoresearch-finalize` to separate kept changes into branches. `autoresearch-hooks` describes optional, explicitly reviewed iteration scripts. See [Codex setup](../../CODEX.md).
