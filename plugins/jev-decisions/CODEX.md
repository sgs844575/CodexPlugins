# Jev Decisions · Codex

通过社区 jev-mcp 调用 TypeSafe，核对断言、筛查不可信文本、批量分类和比较不同候选项。

## 安装与试用

在 Codex 中添加本地 CodexPlugins 仓库并选择 **Jev Decisions**，或在已注册该仓库的终端中执行以下命令。

```sh
codex plugin add jev-decisions@codex-plugins-projects
```

新建对话并选择插件，可以说「根据这组已公开的证据，逐条检查摘要中的结论是否有依据。」

## 使用条件

Node.js、npx 和独立的 TypeSafe API 密钥。

只使用独立用户目录中的固定版本。提交给 TypeSafe 的内容会离开本机，不要发送密钥或未经授权的私有材料。

1. 使用 Node.js 22 或更高版本，在 PowerShell 或兼容的终端中安装依赖。

   ```sh
   npm install --prefix "$HOME/.config/codex-plugins/jev-decisions" --ignore-scripts --no-audit --no-fund @jkudish/jev-mcp@0.10.0
   ```

2. 在本机用编辑器创建 `~/.config/codex-plugins/jev-decisions/settings.json`。填写一个 JSON 对象，其中 `typesafeApiKey` 是 TypeSafe 密钥字符串。仅允许自己的账号读取该文件，macOS 或 Linux 请设为 600。不要把真实值写到插件目录、终端命令或聊天。
3. 重新连接插件。启动器只给子服务提供密钥，配置不完整时停止并给出诊断。独立启动时也可从当前进程的 `TYPESAFE_API_KEY` 读取。

## 已适配的技能

- [`jev-decisions:jev-judgment`](skills/jev-judgment/SKILL.md)

## 来源与许可

由 `external_plugins/jev-decisions` 0.1.0 适配。保留原作者与组件声明，随包附带 [ZCode 仓库许可证](licenses/zcode-plugins/LICENSE)。Codex 版调整了插件入口、说明和调用方式。
