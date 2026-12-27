# Video Agent Kit 本地剪辑版

[English](README.md) · [Codex 配置及全部工具](CODEX.md)

在 Codex 中选择此插件后，可依次请求“检查本地剪辑环境”“取样查看工作区中的片段并标注时间点”“基于这份 SRT 规划字幕，先别渲染”。文件处理需要显式提供工作目录。安装插件不会安装 Python 依赖，也不会连接云端。

| 工作流 | 入口 |
| --- | --- |
| 环境诊断 | [setup-guide](skills/setup-guide/SKILL.md) |
| 选择剪辑方案 | [video-agent](skills/video-agent/SKILL.md) |
| 本地帧证据和内嵌字幕 | [video-understanding](skills/video-understanding/SKILL.md) |
| 时间线、导出和质检 | [video-edit-assembly](skills/video-edit-assembly/SKILL.md) |
| 已有字幕和口播精简 | [video-speech-workflows](skills/video-speech-workflows/SKILL.md) |

来源为 Z.ai 的 video-agent-kit 0.5.2。保留 [MIT 许可](LICENSE) 与[上游第三方声明](THIRD_PARTY_NOTICES.md)。声明中涉及的云端模型及权重未随此版本提供。
