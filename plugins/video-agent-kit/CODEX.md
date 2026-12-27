# Video Agent Kit · Codex 本地剪辑版

此版本从 0.5.2 中提取了可本地运行的媒体工具。提供 5 个技能及 14 个 MCP 工具。可试用“检查 Video Agent Kit 的本地环境”或“用这个项目下的定时 SRT 规划一版字幕，先不渲染”。

## 准备环境

- PATH 中需有 Python 3.10+，命令名为 `python`。启动服务和检查依赖仅用标准库。剪辑和媒体探测需要 FFmpeg、FFprobe。取帧与排版需要 Pillow 等[附加依赖](requirements.txt)，中文断句可使用 jieba。
- 媒体调用都要求 `workspace` 为用户指定的现有项目根目录绝对路径，源文件和输出均位于该目录内。默认输出在 `out/`，中间文件在 `.video_agent/`。工具同步运行，长片宜先做小范围预览，再分段处理。
- `video_environment` 查询环境。`video_metadata` 和 `video_observe` 处理媒体信息、抽帧和内嵌文字字幕，返回本地图片路径。`timeline_validate`、`timeline_patch`、`video_render` 和 `video_qc` 支持编辑、渲染和检查。
- `import_transcript` 将核对过的 SRT 或带 `start`、`end`、`text` 的 JSON 文段绑定到源文件副本记录。`subtitle_layout`、`subtitle_build` 处理排版和导出。`speaker_audit`、`speaker_relabel`、`speech_index` 与 `speech_plan` 用于已有定时文本的检查与精简。

## 迁移范围

本版本不读取 ZCode 凭据、工作区 `.env` 或宿主专用服务，不挂载会话 Hook。上游依赖 ToolHub 的语音识别、配音、生成、换人、云端素材检索及完整解说工作流均未启用。上游第三方声明保留用于追溯，实际使用以上述本地范围为准。
