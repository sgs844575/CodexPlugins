"""Local-only render verification helpers from the upstream video toolkit."""
from __future__ import annotations

import hashlib

import json

import math

import re

from pathlib import Path

from typing import Any

def digest(value: Any) -> str:
    return hashlib.sha256(json.dumps(value, ensure_ascii=False, sort_keys=True,
                                    separators=(",", ":"), allow_nan=False).encode()).hexdigest()

def file_digest(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as stream:
        for chunk in iter(lambda: stream.read(1024 * 1024), b""):
            h.update(chunk)
    return h.hexdigest()

def plan_format(data: Any) -> str:
    """The plan's declared format (lower-case), or the pre-1012 default for its schema."""
    if not isinstance(data, dict):
        return "drama"
    raw = str(data.get("format") or "").strip().lower()
    if raw:
        return raw
    return "film"

def number(value: Any) -> float | None:
    if isinstance(value, bool) or value is None:
        return None
    try:
        parsed = float(value)
    except (TypeError, ValueError):
        return None
    return parsed if math.isfinite(parsed) else None

def effective_cast(data: dict, shot: dict) -> list[dict]:
    """Resolve only the selected state, preserving stable identity and relationships."""
    result = []
    for member in data.get("cast", []):
        if not isinstance(member, dict) or member.get("id") not in shot.get("character_ids", []):
            continue
        definition = {k: member[k] for k in (
            "id", "name", "kind", "appearance", "styling", "traits", "relations", "voice",
            "voice_card", "headshot", "epithet", "physique",
            "image", "image_side", "image_back") if k in member}
        state_id = (shot.get("cast_states") or {}).get(member.get("id"))
        if state_id:
            active = next((s for s in member.get("states", [])
                           if isinstance(s, dict) and s.get("id") == state_id), None)
            if active is None:
                raise ValueError(f"unknown active cast state: {member.get('id')}/{state_id}")
            definition["state"] = active
            definition.update({k: v for k, v in active.items() if k != "id" and v is not None})
        result.append(definition)
    return result

def resolved_beat(data: dict, shot: dict) -> dict:
    return next((b for b in data.get("beats", []) if isinstance(b, dict)
                 and b.get("id") == shot.get("beat")), {})

def unit_visual_text(unit: dict) -> str:
    """Visual description sources, excluding dialogue-only mentions when blocks exist."""
    parts = [str(unit.get(field) or "") for field in ("setting", "notes")]
    blocks = unit.get("blocks")
    if isinstance(blocks, list) and blocks:
        parts.extend(str(block.get(field) or "") for block in blocks if isinstance(block, dict)
                     for field in ("picture", "action"))
    else:
        parts.append(str(unit.get("prompt") or unit.get("video_prompt") or ""))
    return "\n".join(parts)

def _prop_visible_in_text(text: str, label: str) -> bool:
    for clause in re.split(r"[，,。.;；\n]", text):
        for match in re.finditer(re.escape(label), clause):
            before, after = clause[:match.start()], clause[match.end():]
            if re.search(r"(?:未持(?:有)?|未拿(?:着)?|未握(?:着)?|没有|无|"
                         r"(?:不|没)(?:持(?:有)?|拿(?:着)?|握(?:着)?|带(?:着)?)|"
                         r"(?:不要|别|勿|禁止|不得|不许|不应|不能|do not|don't).{0,24}"
                         r"(?:持(?:有)?|拿(?:着)?|握(?:着)?|出现|hold|carry))\s*$", before, re.IGNORECASE):
                continue
            if re.match(r"\s*(?:(?:尚未|还未|未|不应|禁止)出现|不在场)", after):
                continue
            return True
    return False

def nexus_visual_plan(data: dict) -> dict:
    """T17: promote the nexus prop in an effective view; never mutate the caller's plan."""
    nexus = data.get("nexus")
    pid = nexus.get("prop_id") if isinstance(nexus, dict) else None
    props = data.get("props")
    if not isinstance(pid, str) or not pid or not isinstance(props, list):
        return data
    promoted = [dict(p, critical=True, requires_visual_lock=True)
                if isinstance(p, dict) and p.get("id") == pid else p for p in props]
    return dict(data, props=promoted) if promoted != props else data

def unit_prop_ids(data: dict, unit: dict) -> list[str]:
    """Present ids plus literal critical-prop mentions; ledger facts alone are not visibility."""
    raw = unit.get("prop_ids")
    ids = [p for p in raw if isinstance(p, str)] if isinstance(raw, list) else []
    if str(data.get("schema_version")) == "4":
        text = unit_visual_text(unit)
        props = data.get("props") if isinstance(data.get("props"), list) else []
        ids.extend(p["id"] for p in props if isinstance(p, dict) and p.get("critical") is True
                   and isinstance(p.get("id"), str) and isinstance(p.get("label"), str) and p["label"]
                   and _prop_visible_in_text(text, p["label"]))
    return list(dict.fromkeys(ids))

def shot_review_context(data: dict, shot: dict, ctx) -> dict:
    """Bind directing semantics and every effective local media reference to bytes."""
    data = nexus_visual_plan(data)
    assets = {
        "cast": effective_cast(data, shot),
        "scenes": [s for s in data.get("scenes", []) if isinstance(s, dict) and s.get("id") == shot.get("scene_id")],
        "props": [p for p in data.get("props", []) if isinstance(p, dict) and p.get("id") in unit_prop_ids(data, shot)],
    }
    files = {}
    def media(value):
        if isinstance(value, str) and value and not value.startswith(("http://", "https://", "data:")):
            path = ctx.resolve(value)
            files[ctx.virtualize(path)] = file_digest(path) if path.is_file() else None
    def collect(value):
        if isinstance(value, list):
            for item in value:
                collect(item)
        elif isinstance(value, dict):
            for key, item in value.items():
                if key in ("image", "image_side", "image_back", "voice_card", "headshot", "audio", "path"):
                    media(item)
                else:
                    collect(item)
    collect(assets)
    collect({"keyframes": shot.get("keyframes", []), "voiceover": shot.get("voiceover", []),
             "narration": shot.get("narration", {})})
    for frame in shot.get("keyframes", []):
        if isinstance(frame, str):
            media(frame)
    units = data.get('sequences') or data.get('shots') or []
    position = next((i for i, unit in enumerate(units) if unit is shot or (unit.get('sequence_id') or unit.get('shot_id')) == (shot.get('sequence_id') or shot.get('shot_id'))), None)
    # Prompt augmentation consumes preceding unit state/order and selected world references.
    preceding = units[:position] if position is not None else []
    return {"preceding_units": preceding, "shot": shot, "beat": resolved_beat(data, shot), "assets": assets,
            "reference_files": files, "format": plan_format(data), "generator": data.get("generator"),
            "canvas": data.get("canvas"), "style_preset": data.get("style_preset"), "style_bible": data.get("style_bible"),
            "bindings": [b for b in data.get("bindings", []) if isinstance(b, dict)
                         and (b.get("a") in shot.get("character_ids", []) or b.get("b") in shot.get("character_ids", []))]}

def shot_plan_digest(data: dict, shot: dict, ctx) -> str:
    return digest(shot_review_context(data, shot, ctx))

def approved_span(review: dict, expected_plan_hash: str, source_hash: str, start: float, end: float) -> None:
    """Fail closed on stale/unobserved candidates or unapproved editorial ranges."""
    if review.get("source_sha256") != source_hash:
        raise ValueError("candidate verdict is missing/stale: source_sha256 does not match")
    if review.get("shot_plan_sha256") != expected_plan_hash:
        raise ValueError("candidate verdict is stale: shot_plan_sha256 does not match")
    # `exhausted`: the budget is spent and the best take ships with its defect on record;
    # it may be laid, but only inside the usable_spans the judge left (the defect is cut out).
    exhausted = review.get("status") == "exhausted"
    if review.get("verdict") not in ("pass", "mute_audio") and not exhausted:
        raise ValueError("candidate has no passing visual verdict")
    performance = review.get("performance")
    if not exhausted and (not isinstance(performance, dict) or any(
        performance.get(k) != "pass" for k in ("required_visuals", "causality", "intended_effect")
    )):
        raise ValueError("candidate needs passing required_visuals, causality and intended_effect checks")
    for span in review.get("usable_spans", []):
        if not isinstance(span, dict):
            continue
        a, b = number(span.get("start")), number(span.get("end"))
        if a is not None and b is not None and 0 <= a <= start + 1e-6 and end <= b + 1e-6:
            return
    raise ValueError("selected range is not contained in an approved usable_span")
