---
name: video-edit-assembly
description: "Validate, preview, patch, render and quality-check local video timelines. 编排本地时间线并检查剪辑输出。"
---

先用 `video_environment` 核对依赖。除环境检查外，每次调用 `video-edit` 工具均传经用户授权且已存在的媒体项目根目录绝对路径 `workspace`。所有文件都在该目录内。只处理有权使用的本地素材，保留原件。不可调用 ZCode ToolHub、下载网络媒体、生成配音或伪造转录。依赖与限制见 [Codex 说明](../../CODEX.md)。

1. 使用[剪辑决策](references/editing_judgment.md)和[时间线协议](references/timeline.md)编写含 `project`、`sequence`、`assets`、`tracks` 的 JSON，源路径相对项目根。需要画面文字时参考[编辑字幕](references/editorial_captions.md)。
2. 先调用 `timeline_validate`。需要调整时用 `timeline_patch`，指定 `timeline_path` 和 `instructions`，默认 `apply: false` 预览。只有用户允许写入时才在副本上应用并再次校验。
3. 检查效果兼容性后，用 `video_render`，指定 `kind: timeline`、`timeline_path` 和新的 MP4 输出路径。禁止覆盖源文件。输出视频中的音乐仅限获授权的用户素材。
4. 用 `video_qc` 和 `kind: video` 核对报告、源文件和渲染时长。用 `video_observe` 检查关键切点、开头和结尾；报告任何未通过的检查。
