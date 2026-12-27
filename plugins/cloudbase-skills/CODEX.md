# 腾讯云 CloudBase · Codex

通过 CloudBase 开发指南及 MCP 管理 Web、微信小程序、数据库、云函数、云托管、存储和 AI 项目。

## 安装与试用

在 Codex 中添加本地 CodexPlugins 仓库并选择 **腾讯云 CloudBase**，或在已注册该仓库的终端中执行以下命令。

```sh
codex plugin add cloudbase-skills@codex-plugins-projects
```

新建对话并选择插件，可以说「检查当前 CloudBase 项目的环境配置，列出发布前要确认的事项。」

## 使用条件

Node.js 和 npx，云端操作需授权。

内置入口引用 29 份专题指南。MCP 按源版本用 `npx -y @cloudbase/cloudbase-mcp@2.23.11` 启动。首次连接会通过 npm 获取并执行固定版本，需 Node.js、网络与 npm 缓存写入权限。设备授权在本机完成，部署前再次确认实际 EnvId。

## 已适配的技能

- [`cloudbase-skills:cloudbase`](skills/cloudbase/SKILL.md)

## 来源与许可

由 `plugins/cloudbase-skills` 0.1.0 适配。保留原作者与组件声明，随包附带 [ZCode 仓库许可证](licenses/zcode-plugins/LICENSE)。Codex 版调整了插件入口、说明和调用方式。

已整理随附指南的 Markdown 空白。已修复相对链接，并补充微信小程序预览检查说明。
