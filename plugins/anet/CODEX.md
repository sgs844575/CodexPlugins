# AgentNetwork · Codex

需要 Node.js 22+ 和已安装的 [anet CLI](https://docs.agentnetwork.org.cn/docs/en/latest/intro/install.html)。启动器从 PATH 的绝对目录及用户常见安装目录查找可执行文件。Windows 使用 `anet.exe`。

支持在 `~/.config/codex-plugins/anet.json` 指定已信任的可执行文件和身份。两个字段均可选，省略时使用 PATH 和默认身份。

```json
{"anetPath":"D:/Tools/anet.exe","identity":"work"}
```

更改配置后重启会话。运行“检查本地 anet 节点和费用限额”，或在插件目录使用 `node bin/anet.mjs --resolve`。找不到 CLI 时 MCP 只提供 `anet_setup_status`。已有 CLI 但守护进程未启动时，先用 `anet-setup` 核对身份和节点状态，按授权启动节点。

保留了原技能中的 A2A 通信、验证与结算流程。原宿主命令已迁移为 `anet-status`。安装插件不会下载 CLI、启动守护进程、注册身份或支付。节点可能按配置自动扣费，发出任务前请检查计费策略。
