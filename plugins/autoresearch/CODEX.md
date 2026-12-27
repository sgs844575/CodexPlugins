# Autoresearch · Codex

需要 Node.js 22.18+ 或 24+、Git 和 Bash。Windows 优先使用默认安装路径下的 Git Bash。可请求“先拟订一个独立工作树中的性能实验计划，暂不运行”。在用户批准代码变更与试验回滚范围后，才创建单独的 `git worktree`，分支名以 `autoresearch/` 开头。

五个 MCP 工具都需要显式 `workspace` 绝对路径，指向同一个独立工作树根目录。服务器使用 `.auto/` 保存状态，忽略项目中切换 `workingDir` 的设置。初始工作树须干净，`.auto/measure.sh` 必须已审阅并输出 `METRIC name=value`。`.auto/checks.sh` 和迭代前后脚本可选。保留会提交实验文件，丢弃会还原已跟踪改动并清理未跟踪文件，因此不要在工作树内混入其他工作。记录和清除操作需要 `authorized: true`。

`.auto/config.json` 中可设置 `maxIterations`，默认 20。单次基准可设置 `timeout_seconds`。运行时间仍受宿主工具超时限制。`export_dashboard` 写入静态报告并可启动本机环回服务。不安装全局 Hook 或计划任务，继续、暂停、导出、整理分支和清除均由相应技能显式执行。
