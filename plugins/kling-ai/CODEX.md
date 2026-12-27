# 可灵 AI · 国际站 · Codex

通过 kling.ai 官方 MCP 编写生成提示词、安排分镜、检查素材和额度，提交经确认的任务。

## 安装与试用

在 Codex 中添加本地 CodexPlugins 仓库并选择 **可灵 AI · 国际站**，或在已注册该仓库的终端中执行以下命令。

```sh
codex plugin add kling-ai@codex-plugins-projects
```

新建对话并选择插件，可以说「为这组素材编写三镜头的视频提示词，只做分镜，不提交任务。」

## 使用条件

kling.ai 国际站账号和 OAuth，生成可能计费。

MCP 服务 `kling-ai` 的地址为 `https://kling.ai/mcp/plugin`。需要登录时，在 Codex 的 MCP 连接中完成对应服务的授权。仅将本次请求所需的数据发送给该服务，不在对话中粘贴凭据。

仅连接国际站。与国内站使用不同的主机和登录状态。模型提交前核对创作参数、额度与素材授权。

## 已适配的技能

- [`kling-ai:kling-ai`](skills/kling-ai/SKILL.md)
- [`kling-ai:kling-ai-generate-audio`](skills/kling-ai-generate-audio/SKILL.md)
- [`kling-ai:kling-ai-generate-image`](skills/kling-ai-generate-image/SKILL.md)
- [`kling-ai:kling-ai-generate-video`](skills/kling-ai-generate-video/SKILL.md)

## 来源与许可

由 `external_plugins/kling-ai` 1.0.0 适配。保留原作者与组件声明，随包附带 [ZCode 仓库许可证](licenses/zcode-plugins/LICENSE)。Codex 版调整了插件入口、说明和调用方式。
