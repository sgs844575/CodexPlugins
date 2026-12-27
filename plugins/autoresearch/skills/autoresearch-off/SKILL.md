---
name: autoresearch-off
description: "暂停当前实验并保留日志与提交。"
---

Stop the experiment loop. Set `autoresearchOff: true` in the selected research worktree's `.auto/config.json`, preserving other fields. Leave history intact. On an explicit resume request, clear the flag and read the prompt and ledger again. The Codex version never schedules unattended wakeups.
