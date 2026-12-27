---
name: video-understanding
description: "Inspect local clips, sample frames or read embedded text subtitles. 对本地视频取帧并按时间戳记录可验证证据。"
---

先用 `video_environment` 核对依赖。除环境检查外，每次调用 `video-edit` 工具均传经用户授权且已存在的媒体项目根目录绝对路径 `workspace`。所有文件都在该目录内。只处理有权使用的本地素材，保留原件。不可调用 ZCode ToolHub、下载网络媒体、生成配音或伪造转录。依赖与限制见 [Codex 说明](../../CODEX.md)。

1. 使用 `video_metadata` 检查时长、画幅和轨道。`video_observe` 的 `source` 为本地相对路径或项目下的绝对路径。图片只支持画面观察。
2. 视频指定 `start_s` 和 `end_s`，用 `num_frames` 或 `fps` 控制采样。先看 `layout: contact_sheet` 的概览，再对关键区间选择 `layout: frames`。在宿主中用本地图像查看工具打开返回的 `image_paths`。无法查看时不能声称已经看过内容。
3. `include_transcript: true` 仅读取内嵌文字字幕。如同时需要画面，请显式传 `include_frames: true`。没有字幕不代表没有说话。
4. 按[证据格式](references/evidence-format.md)记录文件和时间，区分元数据、画面证据与推断。不得把抽样描述为逐帧核对。
