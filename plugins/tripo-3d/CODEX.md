# Tripo 3D · 国内站 · Codex

通过国内站 Tripo MCP 规划三维生成、贴图、骨骼和动画任务，检查积分并跟踪异步结果。

## 安装与试用

在 Codex 中添加本地 CodexPlugins 仓库并选择 **Tripo 3D · 国内站**，或在已注册该仓库的终端中执行以下命令。

```sh
codex plugin add tripo-3d@codex-plugins-projects
```

新建对话并选择插件，可以说「把这张参考图转成游戏道具的制作计划，先核对积分消耗。」

## 使用条件

Tripo 国内站账号及 OAuth，生成消耗积分。

MCP 服务 `tripo` 的地址为 `https://developers.tripo3d.com/mcp`。需要登录时，在 Codex 的 MCP 连接中完成对应服务的授权。仅将本次请求所需的数据发送给该服务，不在对话中粘贴凭据。

将原会话启动提示并入核心技能，避免在无关对话加载。使用国内站授权，生成前确认费用。拿到任务编号后继续核实最终状态，过期链接需刷新。

## 已适配的技能

- [`tripo-3d:tripo-3d`](skills/tripo-3d/SKILL.md)
- [`tripo-3d:tripo-game-asset`](skills/tripo-game-asset/SKILL.md)

## 来源与许可

由 `plugins/tripo-3d` 0.1.4 适配。保留原作者与组件声明，随包附带 [ZCode 仓库许可证](licenses/zcode-plugins/LICENSE)。Codex 版调整了插件入口、说明和调用方式。
