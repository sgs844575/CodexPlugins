# 腾讯会议 CLI · Codex

用腾讯会议 tmeet 配置登录，按账号查询与管理会议、云录制和参会记录。

## 安装与试用

在 Codex 中添加本地 CodexPlugins 仓库并选择 **腾讯会议 CLI**，或在已注册该仓库的终端中执行以下命令。

```sh
codex plugin add tencent-meeting-cli@codex-plugins-projects
```

新建对话并选择插件，可以说「用腾讯会议 CLI 列出本周的会议，先确认登录账号。」

## 使用条件

本机 tmeet 和 OAuth 登录。

按账号授权范围操作。分享会议录制前先检查是否包含敏感内容，并确认接收方。

## 已适配的技能

- [`tencent-meeting-cli:cli`](skills/cli/SKILL.md)
- [`tencent-meeting-cli:setup`](skills/setup/SKILL.md)

## 来源与许可

由 `plugins/tencent-meeting-cli` 0.1.3 适配。保留原作者与组件声明，随包附带 [ZCode 仓库许可证](licenses/zcode-plugins/LICENSE)。Codex 版调整了插件入口、说明和调用方式。
