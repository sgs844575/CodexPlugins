import { accessSync, constants, existsSync, readFileSync, statSync } from "node:fs";
import { delimiter, isAbsolute, join } from "node:path";
import { homedir } from "node:os";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

import { createInterface } from "node:readline";

// An unavailable dependency must not look like a live backend.
async function diagnose(message) {
  const tool = { name: "anet_setup_status", description: "Diagnose why the local anet binary is unavailable. Does not contact the network.", inputSchema: { type: "object", properties: {}, additionalProperties: false } };
  for await (const line of createInterface({ input: process.stdin })) {
    let req;
    try { req = JSON.parse(line); } catch { continue; }
    if (req?.id === undefined) continue;
    const reply = { jsonrpc: "2.0", id: req.id };
    switch (req.method) {
      case "initialize":
        reply.result = { protocolVersion: req.params?.protocolVersion ?? "2024-11-05",
          capabilities: { tools: {} }, serverInfo: { name: "anet-diagnostics", version: "0.1.3" } };
        break;
      case "ping": reply.result = {}; break;
      case "tools/list": reply.result = { tools: [tool] }; break;
      case "tools/call":
        if (req.params?.name === tool.name) {
          reply.result = { content: [{ type: "text", text: message }] };
        } else reply.error = { code: -32602, message: "Backend unavailable" };
        break;
      default: reply.error = { code: -32601, message: "Unknown method" };
    }
    process.stdout.write(JSON.stringify(reply) + "\n");
  }
}

const [mode, ...rest] = process.argv.slice(2);
const configFile = join(homedir(), ".config", "codex-plugins", "anet.json");
const win = process.platform === "win32";

function settings() {
  const cfg = existsSync(configFile) ? JSON.parse(readFileSync(configFile, "utf8").replace(/^\uFEFF/, "")) : {};
  const path = process.env.ANET_PLUGIN_BIN || cfg.anetPath || "";
  const identity = process.env.ANET_PLUGIN_IDENTITY || cfg.identity || "";
  if (typeof identity !== "string" || /[\0\r\n]/.test(identity) || identity.startsWith("-")) {
    throw Error("Check identity in " + configFile);
  }
  if (path && (!isAbsolute(path) || (win && !/\.exe$/i.test(path)))) {
    throw Error("anetPath must be an absolute executable path in " + configFile);
  }
  const dirs = [...(process.env.PATH ?? "").split(delimiter), join(homedir(), ".local", "bin"),
    ...(win ? [] : ["/usr/local/bin", "/opt/homebrew/bin"])];
  const candidates = path ? [path] : dirs.filter(d => isAbsolute(d)).map(d => join(d, win ? "anet.exe" : "anet"));
  const binary = candidates.find(p => {
    try { accessSync(p, constants.X_OK); return statSync(p).isFile(); } catch { return false; }
  });
  if (!binary) throw Error("anet executable unavailable. Install the official CLI or set anetPath in " + configFile);
  return { binary, identity };
}

try {
  const { binary, identity } = settings();
  if (mode === "--resolve") {
    console.log(JSON.stringify({ binary, identity: identity || "default", runner: fileURLToPath(import.meta.url) }));
  } else {
    const args = [...(identity ? ["--id", identity] : []), mode || "mcp", ...rest];
    const child = spawn(binary, args, { stdio: "inherit", windowsHide: true, shell: false });
    child.once("error", err => { console.error(err.message); process.exitCode = 1; });
    child.once("exit", code => { process.exitCode = code ?? 1; });
    for (const signal of ["SIGINT", "SIGTERM"]) process.once(signal, () => child.kill(signal));
  }
} catch (err) {
  const msg = err instanceof SyntaxError ? "Invalid JSON in " + configFile : err.message;
  if (mode) { console.error(msg); process.exitCode = 1; }
  else await diagnose(msg);
}
