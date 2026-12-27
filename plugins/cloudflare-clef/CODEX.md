# Cloudflare CLEF · Codex

通过本地 Node.js 22+ 进程提供 `clef_evaluate`。工具发起请求时会把指定证据发给 Cloudflare Workers AI，可能计费。安装时不发送证据。

Windows 用户可在插件目录运行 `.\server\store-secret.ps1`。该脚本交互读取账户 ID 和令牌，使用当前 Windows 用户的 DPAPI，并把结果存到 `~/.config/codex-plugins/secrets/cloudflare-clef.json`。不沿用 ZCode 的凭据目录。请勿把令牌填写到对话或参数中。

支持向本地进程传递 `CLOUDFLARE_ACCOUNT_ID` 和 `CLOUDFLARE_API_TOKEN` 的宿主也可使用环境变量。Codex 若未传递这两个变量，Windows 上应使用上述本地配置，其他平台可由用户在显式传入环境变量的独立 MCP 配置中运行 `node <插件绝对路径>/server/launch.mjs`。更改配置后重新启动会话。

可先询问“帮我设计一个 CLEF 布尔判定问题，只预览，不提交”。实际评测前请逐一审核证据中的图片路径。服务会读取绝对图片路径并上传相应文件。
