---
name: setup-guide
description: "检查本地 Video Agent Kit 的 Python、FFmpeg、FFprobe 及字幕依赖。"
---

先用 `video_environment` 核对依赖。除环境检查外，每次调用 `video-edit` 工具均传经用户授权且已存在的媒体项目根目录绝对路径 `workspace`。所有文件都在该目录内。只处理有权使用的本地素材，保留原件。不可调用 ZCode ToolHub、下载网络媒体、生成配音或伪造转录。依赖与限制见 [Codex 说明](../../CODEX.md)。

调用 `video_environment` 后分别说明可用能力和缺失依赖。缺少 Python 入口时检查 PATH 上的 `python`，确认它是 Python 3.10+。FFmpeg 和 FFprobe 必须同时在 PATH 上。其他依赖见[依赖清单](../../requirements.txt)。只做检查时不要安装、下载或写入项目。
