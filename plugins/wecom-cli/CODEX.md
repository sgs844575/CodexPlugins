# 企业微信 CLI · Codex

用企业微信 CLI 检查本地配置、扫码登录和资源权限，处理消息、文档、表格、邮件和日历。

## 安装与试用

在 Codex 中添加本地 CodexPlugins 仓库并选择 **企业微信 CLI**，或在已注册该仓库的终端中执行以下命令。

```sh
codex plugin add wecom-cli@codex-plugins-projects
```

新建对话并选择插件，可以说「检查企业微信 CLI 是否就绪，列出当前可用的日历。」

## 使用条件

本机 wecom-cli 和企业微信登录。

先核对企业身份与权限。登录步骤在本机完成，不在对话中传递扫码凭据。

## 已适配的技能

- [`wecom-cli:cli`](skills/cli/SKILL.md)
- [`wecom-cli:setup`](skills/setup/SKILL.md)

## 来源与许可

由 `plugins/wecom-cli` 0.1.1 适配。保留原作者与组件声明，随包附带 [ZCode 仓库许可证](licenses/zcode-plugins/LICENSE)。Codex 版调整了插件入口、说明和调用方式。
