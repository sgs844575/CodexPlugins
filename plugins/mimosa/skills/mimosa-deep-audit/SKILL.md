---
name: mimosa-deep-audit
description: "用户明确要求对本地自有项目进行更深入、可复核的防御性静态检查时使用。"
---

仅针对用户已授权维护的本地代码做防御性代码复核。使用[本地配置](../../CODEX.md)中核对过的 workspace 绝对路径。若只发现 `mimosa_setup_status`，说明工具尚未启用并停止，不能把诊断结果当作复核结果。不要自动启用服务器、执行目标项目、开发利用程序或向外部发送代码。

按 [密封报告流程](../mimosa-security-scan/SKILL.md) 使用上游 MCP 生命周期工具。报告 scan ID、seal、覆盖情况和修复建议。不要把部分覆盖描述为完整检查。
