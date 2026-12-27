import { existsSync, readFileSync, statSync } from "node:fs";
import { homedir } from "node:os";
import { isAbsolute, join } from "node:path";

import { createInterface } from "node:readline";

// An unavailable dependency must not look like a live backend.
async function diagnose(message) {
  const tool = { name: "mimosa_setup_status", description: "Readiness of the optional protected local Mimosa runtime. Does not inspect project files.", inputSchema: { type: "object", properties: {}, additionalProperties: false } };
  for await (const line of createInterface({ input: process.stdin })) {
    let req;
    try { req = JSON.parse(line); } catch { continue; }
    if (req?.id === undefined) continue;
    const reply = { jsonrpc: "2.0", id: req.id };
    switch (req.method) {
      case "initialize":
        reply.result = { protocolVersion: req.params?.protocolVersion ?? "2024-11-05",
          capabilities: { tools: {} }, serverInfo: { name: "mimosa-diagnostics", version: "1.0.4" } };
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

const config = join(homedir(), ".config", "codex-plugins", "mimosa.json");
let cfg;
try {
  cfg = existsSync(config) ? JSON.parse(readFileSync(config, "utf8").replace(/^\uFEFF/, "")) : {};
} catch { cfg = null; }
if (!cfg || !(cfg.enabled === true || process.env.MIMOSA_ENABLE_MCP === "1")) {
  await diagnose("Mimosa runtime is off. Review CODEX.md before explicitly enabling the upstream protected package in " + config);
} else if (typeof cfg.workspace !== "string" || !isAbsolute(cfg.workspace) ||
           !existsSync(cfg.workspace) || !statSync(cfg.workspace).isDirectory()) {
  await diagnose("Set workspace to an existing absolute local project directory in " + config);
} else {
  process.chdir(cfg.workspace);
  process.env.MIMOSA_ENGINE = "native";
  await import("../payload/dist/mcp/server.js");
}
