---
name: autoresearch-export
description: "根据已授权的实验日志导出本地 HTML 仪表板。"
---

Use a separate linked Git worktree on a dedicated `autoresearch/<name>` branch, with a clean starting state outside `.auto/`. Confirm the goal, metric, iteration cap, allowed paths, spending limits and authorization for experiment commits and resets before modifying anything. Do not touch the user's main checkout. All MCP calls require `workspace`, the absolute root of this worktree. Never derive it from plugin paths or project settings. The server binds to one worktree per session.

Use `export_dashboard` with the selected worktree only if the user authorizes a local loopback HTTP dashboard. It also writes a static `autoresearch-dashboard.html`. If only a static report is desired, read the ledger and write an escaped local HTML summary without opening a service. Report the file path, best metric and kept runs. Never publish the ledger.
