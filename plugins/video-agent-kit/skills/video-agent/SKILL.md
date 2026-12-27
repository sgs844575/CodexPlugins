---
name: video-agent
description: "根据用户指定的本地素材选择剪辑、取帧、字幕、口播精简或质量检查流程。Use for offline video editing with video-agent-kit."
---

先用 `video_environment` 核对依赖。除环境检查外，每次调用 `video-edit` 工具均传经用户授权且已存在的媒体项目根目录绝对路径 `workspace`。所有文件都在该目录内。只处理有权使用的本地素材，保留原件。不可调用 ZCode ToolHub、下载网络媒体、生成配音或伪造转录。依赖与限制见 [Codex 说明](../../CODEX.md)。

1. 检查源文件、目标、画幅、交付格式和允许改动的范围。按需使用 `video_metadata` 查看技术信息。
2. 理解片段时阅读 [取帧工作流](../video-understanding/SKILL.md)。时间线、预览导出或质检使用 [剪辑工作流](../video-edit-assembly/SKILL.md)。字幕和口播精简使用 [字幕工作流](../video-speech-workflows/SKILL.md)。
3. 请求仅限预览时不触发最终写入。交付时提供路径、时间范围、已检查的样本与剩余局限。未实际渲染时只报告剪辑方案。
