# 可灵 AI · 国内站 · Codex

通过 klingai.com 官方 MCP 准备图像、音频、视频生成及编辑方案，按国内站账号核对任务状态和额度。

## 安装与试用

在 Codex 中添加本地 CodexPlugins 仓库并选择 **可灵 AI · 国内站**，或在已注册该仓库的终端中执行以下命令。

```sh
codex plugin add kling-ai-cn@codex-plugins-projects
```

新建对话并选择插件，可以说「用可灵国内站的工作流整理一份视频创作方案，先不消耗额度。」

## 使用条件

klingai.com 国内站账号和 OAuth，生成可能计费。

MCP 服务 `kling-ai-cn` 的地址为 `https://klingai.com/mcp/plugin`。需要登录时，在 Codex 的 MCP 连接中完成对应服务的授权。仅将本次请求所需的数据发送给该服务，不在对话中粘贴凭据。

仅连接国内站。与国际站使用不同的主机和登录状态。生成前核对额度、最终参数和上传素材。

## 已适配的技能

- [`kling-ai-cn:kling-ai`](skills/kling-ai/SKILL.md)
- [`kling-ai-cn:kling-ai-generate-audio`](skills/kling-ai-generate-audio/SKILL.md)
- [`kling-ai-cn:kling-ai-generate-image`](skills/kling-ai-generate-image/SKILL.md)
- [`kling-ai-cn:kling-ai-generate-video`](skills/kling-ai-generate-video/SKILL.md)

## 来源与许可

由 `external_plugins/kling-ai-cn` 1.0.0 适配。保留原作者与组件声明，随包附带 [ZCode 仓库许可证](licenses/zcode-plugins/LICENSE)。Codex 版调整了插件入口、说明和调用方式。
