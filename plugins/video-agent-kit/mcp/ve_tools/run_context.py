from __future__ import annotations

import os
from contextvars import ContextVar
from pathlib import Path

_PLUGIN_ROOT = Path(__file__).resolve().parents[2]


def _clean_value(value: str | None) -> str | None:
    """Reject empty values and unexpanded ``${...}`` placeholders left behind
    by config layers that do not support interpolation."""
    if value is None:
        return None
    value = value.strip()
    if not value or "${" in value:
        return None
    return value


def _raw_env(*names: str) -> str | None:
    for name in names:
        value = _clean_value(os.environ.get(name))
        if value is not None:
            return value
    return None


_project = ContextVar("media_project")


def project_dir() -> Path:
    return _project.get()


def clean_env(*names: str) -> str | None:
    """The local-only port never reads a workspace .env or host token."""
    return _raw_env(*names)


class RunContext:
    def __init__(self, session_kind: str = "cli", *, project_root: str | Path | None = None,
                 create_dirs: bool = True) -> None:
        # "mcp" for the long-lived MCP server, "cli" for one-shot direct calls.
        # project_root pins an explicit project (worker threads, read-only status checks)
        # without changing the process environment; create_dirs=False leaves it untouched.
        self.session_kind = session_kind
        if project_root is None or not Path(project_root).is_absolute():
            raise ValueError("Pass an explicit absolute workspace")
        self.project_dir = Path(project_root).resolve(strict=True)
        if not self.project_dir.is_dir() or self.project_dir == _PLUGIN_ROOT:
            raise ValueError("Select an existing workspace outside the plugin")
        if any((self.project_dir / name).resolve().parent != self.project_dir
               for name in ("out", ".video_agent")):
            raise ValueError("Workspace output directories must not redirect elsewhere")
        _project.set(self.project_dir)
        self.output_dir = self.project_dir / "out"
        self.work_dir = self.project_dir / ".video_agent"
        if create_dirs:
            self.output_dir.mkdir(parents=True, exist_ok=True)
            self.work_dir.mkdir(parents=True, exist_ok=True)

    def resolve(self, path: str | Path) -> Path:
        p = Path(path)
        resolved = (self.project_dir / p).resolve()
        if not resolved.is_relative_to(self.project_dir):
            raise ValueError(f"Path outside selected workspace: {path}")
        return resolved

    def virtualize(self, path: str | Path) -> str:
        p = Path(path).resolve()
        try:
            return str(p.relative_to(self.project_dir))
        except ValueError:
            return str(p)
