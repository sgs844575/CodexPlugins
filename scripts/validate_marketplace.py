"""Offline structural checks for the local CodexPlugins marketplace (Python 3 + PyYAML)."""
import argparse
import json
from pathlib import Path
import re
from urllib.parse import urlsplit

import yaml

ROOT = Path(__file__).resolve().parents[1]
SCHEMA = "https://agent-plugins.org/schemas/1.0.0/"
ZCODE_LICENSE = Path("licenses/zcode-plugins/LICENSE")


def load(path):
    return json.loads(path.read_text(encoding="utf-8-sig"))


def require(condition, message):
    if not condition:
        raise ValueError(message)


def bundled(root, relative):
    path = (root / relative).resolve()
    require(root.resolve() in path.parents and path.is_file(), f"Invalid file path {relative}")
    return path


def check_mcp(root, overlay):
    if not (root / "mcp.json").exists():
        require("mcpServers" not in overlay and not (root / ".mcp.json").exists(), "Missing mcp.json")
        return set()
    spec = load(root / "mcp.json")
    require(spec["$schema"] == SCHEMA + "mcp.schema.json", "Incorrect MCP schema")
    servers = spec["mcpServers"]
    legacy = load(bundled(root, overlay["mcpServers"]))["mcpServers"]
    require(servers and servers.keys() == legacy.keys(), "MCP names disagree")
    for name, server in servers.items():
        require(not re.search(r"\$\{(user_config\.|ZCODE_|CLAUDE_)", json.dumps(server)),
                f"{name} still requires the original host")
        for key in ("url", "command", "args", "env"):
            require(server.get(key) == legacy[name].get(key), f"{name} differs in {key}")
        if server["type"] == "stdio":
            require(server.get("command") and set(server) <= {"type", "command", "args", "cwd", "env"},
                    f"Invalid stdio server {name}")
            for item in [server["command"], *server.get("args", [])]:
                if item.startswith(("./", "${PLUGIN_ROOT}/")):
                    bundled(root, item.replace("${PLUGIN_ROOT}/", ""))
        else:
            url = urlsplit(server["url"])
            require(server["type"] == "streamable-http" and url.hostname and not url.username
                    and (url.scheme == "https" or (url.scheme == "http" and url.hostname in
                         ("localhost", "127.0.0.1", "::1"))), f"Invalid HTTP server {name}")
    return set(servers)


def check_plugin(item, source):
    name = item["name"]
    require(re.fullmatch("[a-z0-9]+(-[a-z0-9]+)*", name), f"Unexpected name {name}")
    require(item["source"] == {"source": "local", "path": "./plugins/" + name}, "Incorrect plugin path")
    root = ROOT / "plugins" / name
    manifest = load(root / "plugin.json")
    overlay = load(root / ".codex-plugin/plugin.json")
    require(manifest["$schema"] == SCHEMA + "plugin.schema.json", "Incorrect plugin schema")
    require(manifest["name"] == name and manifest["version"], "Incorrect plugin identity")
    require(not {"skills", "interface", "mcpServers", "apps"}.intersection(manifest), "Legacy keys at root")
    for key in ("name", "version", "author", "license", "description"):
        require(manifest.get(key) == overlay.get(key), f"Inconsistent {key}")
    ui = manifest["extensions"]["com.openai"]["interface"]
    require(ui == overlay["interface"] and ui["category"] == item["category"], "Inconsistent UI metadata")
    require(0 < len(ui["shortDescription"]) <= 30, "Invalid subtitle")
    prompts = ui["defaultPrompt"]
    if isinstance(prompts, str):
        prompts = [prompts]
    require(len(prompts) <= 3 and all(0 < len(text) <= 128 for text in prompts), "Invalid prompt")
    for key in ("logo", "composerIcon"):
        bundled(root, ui[key])
    migrated = (root / ".zcode-plugin/plugin.json").is_file()
    if migrated:
        upstream = load(root / ".zcode-plugin/plugin.json")
        require(upstream["name"] == name, "Source plugin name mismatch")
        require((root / ZCODE_LICENSE).is_file(), "Missing ZCode license")
        if source:
            require((root / ZCODE_LICENSE).read_bytes() == (source / "LICENSE").read_bytes(),
                    "ZCode license differs from original")
    if name == "dnspy-mcp":
        require(not (root / ZCODE_LICENSE).exists(), "Unexpected ZCode license")
    servers = check_mcp(root, overlay)
    skills = sorted(root.glob("skills/*/SKILL.md"))
    require(servers or skills, "No usable components")
    if skills:
        require(overlay.get("skills", "").rstrip("/") == "./skills", "Missing skill directory")
    for file in skills:
        text = file.read_text(encoding="utf-8")
        match = re.match(r"\A---\n(.+?)\n---\n(.+)", text, re.S)
        require(match and match[2].strip(), f"Missing skill body {file}")
        meta = yaml.safe_load(match[1])
        require(meta["name"] == file.parent.name and meta["description"].strip(),
                f"Invalid skill metadata {file}")
        require(len(meta["description"]) <= 1024 and file.stat().st_size <= 1024 * 1024,
                f"Oversize skill {file}")
    return len(skills), servers, migrated


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--source", type=Path, help="Original zcode-plugins checkout for byte comparison")
    args = parser.parse_args()
    entries = load(ROOT / ".agents/plugins/marketplace.json")["plugins"]
    registered = {item["name"] for item in entries}
    folders = {p.name for p in (ROOT / "plugins").iterdir() if p.is_dir() and not p.name.startswith(".")}
    require(len(registered) == len(entries), "Duplicate marketplace names")
    require(registered == folders, f"Registration mismatch {sorted(registered ^ folders)}")
    skills = migrated = 0
    servers = set()
    for item in entries:
        try:
            count, names, from_zcode = check_plugin(item, args.source)
            require(not servers.intersection(names), f"Duplicate server name {servers.intersection(names)}")
        except (KeyError, OSError, TypeError, ValueError, yaml.YAMLError) as exc:
            raise SystemExit(f"{item['name']}: {exc}") from exc
        skills += count
        servers.update(names)
        migrated += from_zcode
    print(f"OK: {len(entries)} plugins, {skills} skills, {len(servers)} MCP servers, {migrated} ZCode licenses")


if __name__ == "__main__":
    main()
