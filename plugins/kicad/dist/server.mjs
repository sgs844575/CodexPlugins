#!/usr/bin/env node
// KiCad plugin launcher. The MCP server itself is Python (FastMCP + the KiCad worker, see py/kicad_server.py); this file only finds an interpreter that
// has its three dependencies and hands over stdin/stdout, so the manifest looks like every other ZCode plugin (`node dist/server.mjs`). When no interpreter can be
// found or provisioned it answers the MCP handshake itself and tells the user what to install (serveFallback).
// Diagnostics go to stderr only: stdout belongs to the MCP protocol.
import { spawn, spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import os from "node:os";
import { dirname, join } from "node:path";
import { createInterface } from "node:readline";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const PY = join(HERE, "py");
const SERVER = join(PY, "kicad_server.py");
const REAL_HOME = os.userInfo().homedir; // not $HOME: a sandboxed or isolated profile may point HOME elsewhere
const log = (msg) => process.stderr.write(`[kicad-plugin] ${msg}\n`);

function ok(command, args, timeout = 60000, env = {}) {
  const r = spawnSync(command, args, { stdio: "ignore", timeout, env: { ...process.env, ...env } });
  return r.status === 0;
}

function resolveRunner() {
  if (process.env.KICAD_PLUGIN_NO_RUNNER === "1") return { fallback: "No Python runner (KICAD_PLUGIN_NO_RUNNER=1, used by the tests)." };
  const configured = (process.env.ZCODE_KICAD_PYTHON || "").trim();
  if (configured) {
    if (ok(configured, ["-I", "-c", "import sys; assert sys.version_info >= (3, 11); import fastmcp, pydantic, numpy"])) return { command: configured, args: [SERVER], how: `configured python ${configured}` };
    log(`ZCODE_KICAD_PYTHON=${configured} cannot import fastmcp, pydantic and numpy; trying other options`);
  }
  // A network install is never a side effect of starting the Codex plugin.
  for (const python of (process.platform === "win32" ? ["python", "python3"] : ["python3", "python"])) {
    if (ok(python, ["-I", "-c", "import sys; assert sys.version_info >= (3, 11); import fastmcp, pydantic, numpy"])) {
      return { command: python, args: [SERVER], how: python };
    }
  }
  return { fallback: "No configured Python 3.11+ with FastMCP 4, Pydantic 2 and NumPy 2." };
}

// When there is no way to start the real server, the plugin still answers the MCP handshake: the panel opens and says what is missing, and the model gets one tool that
// explains it, instead of a server that silently fails to connect.
function serveFallback(why) {
  const version = (readFileSync(join(PY, "plugin_version.py"), "utf8").match(/VERSION = "([^"]+)"/) || [])[1] || "0.0.0";
  const UI_URI = "ui://kicad/board.html";
  const help = why + "\n\nSee CODEX.md to prepare Python 3.11+ with fastmcp>=4,<5, pydantic>=2,<3 and numpy>=2,<3. Set pythonPath and kicadApp in ~/.config/codex-plugins/kicad.json and start a new session. KiCad 10 is needed for the PCB tools.";
  const missing = { ok: false, error: `The KiCad plugin cannot start its server. ${help}`, runtime_missing: true, artifacts: [] };
  const tools = [
    { name: "kicad_setup_help", description: "Why the KiCad plugin is not working and what to install. Only available while the plugin's Python server cannot start.", inputSchema: { type: "object", properties: {} }, annotations: { readOnlyHint: true } },
    { name: "kicad_board_view", description: "Opens the KiCad panel (which says what is missing).", inputSchema: { type: "object", properties: { side: { type: "string" } } }, _meta: { ui: { resourceUri: UI_URI, surface: "board", visibility: ["model", "app"] } } },
  ];
  const reply = (id, result) => process.stdout.write(`${JSON.stringify({ jsonrpc: "2.0", id, result })}\n`);
  const fail = (id, code, message) => process.stdout.write(`${JSON.stringify({ jsonrpc: "2.0", id, error: { code, message } })}\n`);
  createInterface({ input: process.stdin }).on("line", (line) => {
    let m;
    try { m = JSON.parse(line); } catch { return; }
    if (m.id === undefined) return; // notifications need no answer
    switch (m.method) {
      case "initialize": return reply(m.id, { protocolVersion: m.params?.protocolVersion || "2025-06-18", capabilities: { tools: {}, resources: {} }, serverInfo: { name: "kicad", version } });
      case "ping": return reply(m.id, {});
      case "tools/list": return reply(m.id, { tools });
      case "tools/call": {
        if (m.params?.name === "kicad_setup_help") return reply(m.id, { content: [{ type: "text", text: help }] });
        if (m.params?.name === "kicad_board_view") return reply(m.id, { content: [{ type: "text", text: JSON.stringify(missing) }], structuredContent: missing });
        return fail(m.id, -32602, `unknown tool ${m.params?.name}: the KiCad plugin's server is not running (${why})`);
      }
      case "resources/templates/list": return reply(m.id, { resourceTemplates: [] });
      case "resources/list": return reply(m.id, { resources: [{ uri: UI_URI, name: "KiCad board panel", mimeType: "text/html;profile=mcp-app" }] });
      case "resources/read": {
        if (m.params?.uri !== UI_URI) return fail(m.id, -32002, "resource not found");
        return reply(m.id, { contents: [{ uri: UI_URI, mimeType: "text/html;profile=mcp-app", text: readFileSync(join(HERE, "panel.html"), "utf8") }] });
      }
      default: return fail(m.id, -32601, `method not found: ${m.method}`);
    }
  }).on("close", () => process.exit(0));
}

function startRealServer(runner) {
  log(`starting with ${runner.how}`);
  // kicad-cli (Qt) misbehaves without HOME/USER; some hosts start MCP servers with a nearly empty environment, so fill in only what is missing.
  const base = { ...process.env };
  if (!base.HOME) base.HOME = REAL_HOME;
  if (!base.USER) base.USER = os.userInfo().username;
  if (!base.LANG) base.LANG = "en_US.UTF-8";
  const child = spawn(runner.command, runner.args, {
    stdio: "inherit",
    cwd: process.env.ZCODE_WORKSPACE_ROOT || process.cwd(),
    env: { ...base, ...runner.env, PYTHONUTF8: "1", PYTHONPATH: PY, PYTHONDONTWRITEBYTECODE: "1", PYTHONUNBUFFERED: "1" },
  });
  for (const sig of ["SIGINT", "SIGTERM", "SIGHUP"]) process.on(sig, () => child.kill(sig));
  child.on("exit", (code, signal) => process.exit(code ?? (signal ? 1 : 0)));
  child.on("error", (e) => { log(`failed to start: ${e.message}`); process.exit(1); });
}

const runner = resolveRunner();
if (process.argv.includes("--prepare-runtime")) {
  // Populate the same uv caches before the MCP deadline starts. Do not return
  // sys.executable: uv may use an ephemeral interpreter that does not survive.
  if (runner.fallback) {
    log(runner.fallback);
    process.exitCode = 1;
  } else process.stdout.write("ready\n");
} else if (runner.fallback) {
  log(`${runner.fallback} Answering the MCP handshake only; see the kicad_setup_help tool.`);
  serveFallback(runner.fallback);
} else {
  startRealServer(runner);
}
