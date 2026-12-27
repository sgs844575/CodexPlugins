// Codex stdio entry point. The host can launch a plugin inside its read-only cache.
// Only the user's configuration controls which workspace the upstream tools see.
import { mkdir, readFile, realpath, stat } from "node:fs/promises";
import { homedir } from "node:os";
import { dirname, isAbsolute, join, parse, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const id = "kicad";
const home = homedir();
const installed = await realpath(dirname(fileURLToPath(import.meta.url)));
const configFile = join(home, ".config", "codex-plugins", id + ".json");
const defaultDir = join(home, "CodexPluginWorkspaces", id);
const fail = (message) => { throw new Error(configFile + " — " + message); };

let settings = {};
try {
  settings = JSON.parse((await readFile(configFile, "utf8")).replace(/^\uFEFF/, ""));
} catch (err) {
  if (err.code !== "ENOENT") throw err;
}
if (!settings || typeof settings !== "object" || Array.isArray(settings)) fail("Expected a JSON object.");
const fields = ["workspace", "pythonPath", "kicadApp", "pcbnewPython"];
for (const key of Object.keys(settings)) {
  if (!fields.includes(key)) fail("Unknown setting " + key);
}
function absolutePath(key) {
  const value = settings[key];
  if (typeof value !== "string" || !isAbsolute(value) || value.includes("\0")) fail(key + " must be an absolute path.");
  return resolve(value);
}
const target = settings.workspace === undefined ? defaultDir : absolutePath("workspace");
if (settings.workspace === undefined) await mkdir(target, { recursive: true, mode: 0o700 });
const workspace = await realpath(target);
const contains = (a, b) => {
  const rel = relative(a, b);
  return rel !== ".." && !rel.startsWith(".." + sep) && !isAbsolute(rel);
};
if (!(await stat(workspace)).isDirectory() || workspace === parse(workspace).root ||
    contains(workspace, await realpath(home)) || contains(installed, workspace) || contains(workspace, installed)) {
  fail("Choose a specific project directory outside the plugin installation.");
}
const data = process.env.PLUGIN_DATA || join(home, ".local", "share", "codex-plugins", id);
if (!isAbsolute(data) || contains(installed, data)) fail("Invalid PLUGIN_DATA path.");
if (process.argv[2] === "--show-config") {
  console.log(JSON.stringify({ configFile, workspace, data }, null, 2));
  process.exit(0);
}

// Names below are private interfaces of the bundled upstream server.
process.env.ZCODE_WORKSPACE_ROOT = workspace;
process.env.ZCODE_WORKSPACE_IDENTITY = workspace;
process.env.ZCODE_PLUGIN_DATA = data;
if (settings.pythonPath !== undefined) process.env.ZCODE_KICAD_PYTHON = absolutePath("pythonPath");
if (settings.kicadApp !== undefined) process.env.ZCODE_KICAD_APP = absolutePath("kicadApp");
if (settings.pcbnewPython !== undefined) process.env.ZCODE_KICAD_PCBNEW_PYTHON = absolutePath("pcbnewPython");
await import("./dist/server.mjs");
