# 飞书与 Lark CLI · Codex

配置 Lark CLI 和 OAuth 授权，管理飞书或 Lark 的文档、电子表格、多维表格、日历和消息。

## 安装与试用

在 Codex 中添加本地 CodexPlugins 仓库并选择 **飞书与 Lark CLI**，或在已注册该仓库的终端中执行以下命令。

```sh
codex plugin add lark-cli@codex-plugins-projects
```

新建对话并选择插件，可以说「检查当前飞书账号和日历权限，列出今天的日程。」

## 使用条件

本机 lark-cli、应用配置及登录。

先核对账号、租户和应用权限。发送消息或修改文档前确认接收方与内容。

## 已适配的技能

- [`lark-cli:cli`](skills/cli/SKILL.md)
- [`lark-cli:setup`](skills/setup/SKILL.md)

## 来源与许可

由 `plugins/lark-cli` 0.1.2 适配。保留原作者与组件声明，随包附带 [ZCode 仓库许可证](licenses/zcode-plugins/LICENSE)。Codex 版调整了插件入口、说明和调用方式。
