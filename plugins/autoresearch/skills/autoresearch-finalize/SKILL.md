---
name: autoresearch-finalize
description: "Group kept autoresearch experiments into local topic branches after approval."
---

Use a separate linked Git worktree on a dedicated `autoresearch/<name>` branch, with a clean starting state outside `.auto/`. Confirm the goal, metric, iteration cap, allowed paths, spending limits and authorization for experiment commits and resets before modifying anything. Do not touch the user's main checkout. All MCP calls require `workspace`, the absolute root of this worktree. Never derive it from plugin paths or project settings. The server binds to one worktree per session.

`<plugin>` denotes the installed root two levels above this skill directory. Before running the branch script, review its actual behavior, check there are no unrelated changes, validate branch names and full hashes, and verify explicit authorization to create branches. Do not push, open pull requests, overwrite branches or remove the worktree.

Finalize the experiment session into clean, PR-able topic branches.

1. Read `.auto/log.jsonl`, collect the **kept** experiments (status=keep with a commit).
2. Group them by file dependency: two experiments may share a branch only if their changed files overlap; group small, keep order.
3. Write `groups.json` at the project root:
   ```json
   {
     "base": "<trunk branch, e.g. main>",
     "goal": "<short goal slug>",
     "groups": [
       {
         "title": "perf: sieve",
         "body": "...",
         "last_commit": "<full hash>",
         "slug": "sieve"
       }
     ]
   }
   ```
   `last_commit` must be the full kept commit hash (`git rev-parse <short>`).
4. Run `bash "<plugin>/scripts/finalize.sh" "<project dir>" "<path to groups.json>"`.

5. Report branches and the measured improvement. If a file appears in multiple groups, merge the groups or re-split before rerunning.
