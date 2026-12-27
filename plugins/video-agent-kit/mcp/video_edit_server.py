"""Codex stdio adapter for local-only video-agent-kit operations.

Discovery is standard-library only. The renderers, timing and evidence code
remain the upstream implementations. Each call selects an explicit local root.
"""
from __future__ import annotations

from contextlib import redirect_stdout
from importlib.util import find_spec
import json
import math
from pathlib import Path
import shutil
import sys
import tempfile

from ve_tools.run_context import RunContext
from ve_tools.result import ToolResult

SCHEMAS = json.loads(Path(__file__).with_name("ve_tools").joinpath("local_tools.json").read_text("utf8"))


def environment():
    return ToolResult("Local video environment", data={
        "python": sys.version.split()[0],
        "executables": {key: shutil.which(key) for key in ("ffmpeg", "ffprobe")},
        "packages": {key: find_spec(key) is not None for key in ("PIL", "numpy", "fontTools", "jieba")},
        "hosted_services": False,
    })


def bind_transcript(args, ctx):
    from ve_tools.observation_media import parse_srt
    from ve_tools.timeline import file_sha256
    from ve_tools.transcript import collect_segments

    if args.get("verified") is not True:
        raise ValueError("Check the timed transcript against this source before importing")
    source = ctx.resolve(args["source"])
    timing = ctx.resolve(args["transcript_path"])
    if not source.is_file() or not timing.is_file() or timing == source:
        raise ValueError("Provide the source and a separate local SRT or JSON file")
    text = timing.read_text("utf-8-sig")
    digest = file_sha256(source)
    if timing.suffix.lower() == ".srt":
        segments = [{"start": s["start_time"], "end": s["end_time"], "text": s["text"]} for s in parse_srt(text)]
    else:
        data = json.loads(text)
        if isinstance(data, dict) and data.get("source_video_sha256", digest) != digest:
            raise ValueError("Transcript was bound to different source bytes")
        segments = collect_segments(data)
    if not segments:
        raise ValueError("No timed segments found")
    for seg in segments:
        start, end = float(seg["start"]), float(seg["end"])
        if not (0 <= start < end and math.isfinite(end)) or not str(seg.get("text", "")).strip():
            raise ValueError("Invalid timestamp or empty segment")
    output = Path(tempfile.mkdtemp(prefix="transcript-", dir=ctx.output_dir)) / "transcript.json"
    doc = dict(source_media=str(source), source_video_sha256=digest, provider="user_import", segments=segments)
    output.write_text(json.dumps(doc, ensure_ascii=False, indent=2), encoding="utf-8")
    return ToolResult("Imported timed transcript", data={"transcript_path": str(output), "segments": len(segments)}, artifacts=[str(output)])


def execute(name, arguments):
    spec = SCHEMAS[name]["inputSchema"]
    if not isinstance(arguments, dict) or set(arguments) - spec["properties"].keys():
        raise ValueError("Check the supported arguments")
    for key in spec.get("required", []):
        if key not in arguments:
            raise ValueError(f"Missing {key}")
    for key, val in arguments.items():
        rule = spec["properties"][key]
        if "enum" in rule and val not in rule["enum"]:
            raise ValueError(f"Unsupported {key}")
        if rule.get("type") == "string" and not isinstance(val, str):
            raise ValueError(f"Expected string for {key}")
    if name == "video_environment":
        return environment()
    args = dict(arguments)
    workspace = args.pop("workspace")
    ctx = RunContext("mcp", project_root=workspace, create_dirs=False)
    for key, val in args.items():
        if isinstance(val, str) and (key.endswith(("_path", "_dir")) or key.startswith("output_") or key == "source"):
            if "://" in val:
                raise ValueError("Only local file paths are accepted")
            ctx.resolve(val)
    if name == "video_metadata":
        from ve_tools.observation_media import probe
        return ToolResult("Local video metadata", data=probe(ctx.resolve(args["source"])))
    ctx = RunContext("mcp", project_root=workspace)
    if name == "import_transcript":
        return bind_transcript(args, ctx)
    if name == "video_observe":
        from ve_tools.video_observation import video_observe
        return video_observe(args, ctx)
    from ve_tools import editing
    return getattr(editing, name)(args, ctx)


def reply(msg):
    method = msg.get("method")
    payload = msg.get("params") or {}
    if method == "initialize":
        return {"protocolVersion": payload.get("protocolVersion", "2024-11-05"),
                "serverInfo": {"name": "video-edit", "version": "0.5.2"}, "capabilities": {"tools": {}}}
    if method == "ping":
        return {}
    if method == "tools/list":
        return {"tools": [{"name": k, **v} for k, v in SCHEMAS.items()]}
    if method == "tools/call":
        try:
            with redirect_stdout(sys.stderr):
                result = execute(payload["name"], payload.get("arguments", {}))
            return {"isError": result.failed, "content": [{"type": "text", "text": json.dumps(result.to_dict(), ensure_ascii=False)}]}
        except Exception as exc:
            return {"isError": True, "content": [{"type": "text", "text": f"{type(exc).__name__}: {exc}"}]}
    raise ValueError("Unknown request")


def main():
    for line in sys.stdin:
        try:
            msg = json.loads(line)
        except ValueError:
            continue
        if not isinstance(msg, dict) or "id" not in msg:
            continue
        out = {"jsonrpc": "2.0", "id": msg["id"]}
        try:
            out["result"] = reply(msg)
        except ValueError as exc:
            out["error"] = {"code": -32601, "message": str(exc)}
        print(json.dumps(out, ensure_ascii=False), flush=True)


if __name__ == "__main__":
    main()
