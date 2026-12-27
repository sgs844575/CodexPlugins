// Codex uses a limited environment for plugin servers. Read only this plugin's own local settings.
import { readFileSync, statSync } from 'node:fs';
import { homedir } from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const dir = path.join(homedir(), '.config', 'codex-plugins', 'jev-decisions');
const file = path.join(dir, 'settings.json');
const pkg = path.join(dir, 'node_modules', '@jkudish', 'jev-mcp');
function fail(message) {
  process.stderr.write('Jev Decisions: ' + message + '\n');
  process.exit(1);
}
if (Number(process.versions.node.split('.')[0]) < 22) fail('Node.js 22 or later is required.');
let key = process.env.TYPESAFE_API_KEY?.trim();
if (!key) {
  try {
    const info = statSync(file);
    if (!info.isFile() || info.size > 16384) fail('Invalid local settings file.');
    if (process.platform !== 'win32' && (info.mode & 0o077)) fail('Restrict settings.json to your account (chmod 600).');
    const data = JSON.parse(readFileSync(file, 'utf8').replace(/^\uFEFF/, ''));
    if (typeof data.typesafeApiKey === 'string') key = data.typesafeApiKey.trim();
  } catch {
    fail('Set up ~/.config/codex-plugins/jev-decisions/settings.json. See CODEX.md.');
  }
}
if (!key || /[\r\n]/.test(key)) fail('Missing or invalid typesafeApiKey. See CODEX.md.');
try {
  const manifest = JSON.parse(readFileSync(path.join(pkg, 'package.json'), 'utf8'));
  if (manifest.name !== '@jkudish/jev-mcp' || manifest.version !== '0.10.0') fail('The pinned jev-mcp 0.10.0 package is required.');
} catch {
  fail('Install @jkudish/jev-mcp@0.10.0 in the plugin settings directory. See CODEX.md.');
}
process.env.TYPESAFE_API_KEY = key;
const entry = path.join(pkg, 'dist', 'index.js');
process.argv = [process.execPath, entry];
try {
  await import(pathToFileURL(entry).href);
} catch {
  fail('The installed jev-mcp server could not start. Check its version and runtime.');
}
