---
name: anet-status
description: "只读检查本机 AgentNetwork 节点、Hub 连接与费用限额。Check the local anet daemon and spending limits."
---

Resolve `<plugin>` to the installed directory two levels above this skill directory. Run `node "<plugin>/bin/anet.mjs" --resolve`.

1. With a running daemon, call `node_status` and `get_balance`. Report the selected identity, daemon, hub membership, inbound policy, spending limits and warnings. Do not estimate missing numbers.
2. If unavailable, use `anet_setup_status` or run the same Node launcher with `status`, then `doctor`. Do not change any setting, start a daemon, send a task or pay. Never inspect `~/.anet` keys or tokens.
