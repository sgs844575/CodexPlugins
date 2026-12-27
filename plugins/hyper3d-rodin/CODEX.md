# Hyper3D Rodin · Codex

通过 Hyper3D 的独立 MCP 服务准备文生或图生三维模型，拆分部件、跟踪进度并下载结果。

## 安装与试用

在 Codex 中添加本地 CodexPlugins 仓库并选择 **Hyper3D Rodin**，或在已注册该仓库的终端中执行以下命令。

```sh
codex plugin add hyper3d-rodin@codex-plugins-projects
```

新建对话并选择插件，可以说「检查 Rodin 是否已连接，评估从参考图生成模型的费用，先不提交。」

## 使用条件

Hyper3D OAuth，生成和拆分消耗额度。

MCP 服务 `hyper3d-rodin` 的地址为 `https://api.hyper3d.com/api/mcp`。需要登录时，在 Codex 的 MCP 连接中完成对应服务的授权。仅将本次请求所需的数据发送给该服务，不在对话中粘贴凭据。

使用独立的 Hyper3D 服务，确认 OAuth 选中的计费工作区。生成和 BANG 拆件分别核对额度。

## 已适配的技能

- [`hyper3d-rodin:hyper3d-rodin`](skills/hyper3d-rodin/SKILL.md)

## 来源与许可

由 `plugins/hyper3d-rodin` 0.1.1 适配。保留原作者与组件声明，随包附带 [ZCode 仓库许可证](licenses/zcode-plugins/LICENSE)。Codex 版调整了插件入口、说明和调用方式。
