---
name: video-speech-workflows
description: "Use an existing timed transcript for local subtitle files, speaker labels and speech cuts. 从用户提供的定时文本生成字幕、校对说话人或精简口播。"
---

先用 `video_environment` 核对依赖。除环境检查外，每次调用 `video-edit` 工具均传经用户授权且已存在的媒体项目根目录绝对路径 `workspace`。所有文件都在该目录内。只处理有权使用的本地素材，保留原件。不可调用 ZCode ToolHub、下载网络媒体、生成配音或伪造转录。依赖与限制见 [Codex 说明](../../CODEX.md)。

1. 需要已核对的定时 SRT 或 JSON。核对文件和视频来源、选取多个时间点检查同步后，使用 `import_transcript`，传 `source`、`transcript_path` 和 `verified: true`，生成带来源校验值的副本。如果没有可信字幕，停在此步说明缺失内容。
2. 可选用 `speaker_audit` 查看说话人冲突，根据用户核对过的时间段用 `speaker_relabel` 另存校正结果，不推测身份。
3. 字幕路线先 `subtitle_layout` 评估布局，后 `subtitle_build` 生成可编辑 JSON、SRT、ASS。需要烧录时用 `video_render` 配置 `kind: subtitles`、`source`、`subtitles_path`。
4. 口播路线先 `speech_index`，审阅停顿、重复和语义边界，后 `speech_plan` 按保留或删除单元规划。展示删减清单，获准后才以 `kind: speech` 和 `plan_path` 渲染。
5. 用对应 `video_qc` 模式检查成片，人工抽看字幕可读性和剪切前后的时间对齐。
