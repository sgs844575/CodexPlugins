---
name: autoresearch-clear
description: "用户明确要求清除当前实验日志时使用。"
---

Use a separate linked Git worktree on a dedicated `autoresearch/<name>` branch, with a clean starting state outside `.auto/`. Confirm the goal, metric, iteration cap, allowed paths, spending limits and authorization for experiment commits and resets before modifying anything. Do not touch the user's main checkout. All MCP calls require `workspace`, the absolute root of this worktree. Never derive it from plugin paths or project settings. The server binds to one worktree per session.

Verify the exact ledger path. Explain that `clear_experiments` removes `.auto/log.jsonl` but keeps benchmark files, prompt and existing Git commits. Call it with `authorized: true` only after the user explicitly agrees to that data loss. Report what changed.
