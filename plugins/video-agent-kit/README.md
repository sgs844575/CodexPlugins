# Video Agent Kit for Codex

[中文说明](README_CN.md) · [Codex setup and tool list](CODEX.md)

This local edition of Z.ai's video-agent-kit 0.5.2 provides five skills and fourteen MCP tools for media inspection, timeline edits, subtitles from verified transcripts, speech cuts, MP4 rendering and quality checks. Start with [environment checks](skills/setup-guide/SKILL.md). See the [workflow router](skills/video-agent/SKILL.md) for the individual editing workflows.

Use Python 3.10+ on PATH as `python`. Install the [optional dependencies](requirements.txt) in that Python environment for frame and subtitle work. Rendering and probing need FFmpeg and FFprobe. Provide an explicit, existing absolute `workspace` directory for every media call. Keep media and output paths inside it. The default output is `out/`.

Hosted speech recognition, voice and video generation, remote search and ZCode lifecycle hooks are excluded. This edition never uses ZCode credentials. The [MIT license](LICENSE) and [upstream notices](THIRD_PARTY_NOTICES.md) remain bundled. No remote model weights are bundled or downloaded.
