# Mimosa · Codex

原包提供本地代码防护和项目复核。原有 `payload` 随包保留，含上游封装的 `.mimosa` 运行文件。该部分无法从普通源码逐行复核，默认只加载本插件的公开状态检查，不运行封装程序，也不注册编辑、提交、会话或终端拦截器。

Node.js 22+ 可执行 `mimosa_setup_status`。`mimosa-status` 可读取当前项目已有的 `.mimosa` 报告。若用户自行审阅来源并信任此软件，可在 `~/.config/codex-plugins/mimosa.json` 设置要检查的本地项目，重启会话后按需使用。关闭时将 `enabled` 改回 `false` 并重启会话。

```json
{"enabled":true,"workspace":"D:/Projects/OwnProject"}
```

只对有权维护的代码使用 `mimosa-scan` 或 `mimosa-security-scan`。`mimosa-deep-audit` 对应原深度复核命令。自动拦截流程改成显式请求，例如“提交前只读复核我项目的改动，并给出修复建议”。受保护的可选后端及其报告未在迁移验证中执行。
