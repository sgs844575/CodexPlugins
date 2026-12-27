// Codex stdio adapter for the unmodified Z.ai public-source bundles (Apache-2.0).
// Use their contract checks and request handlers without the original host's
// process-metrics notifications, session metadata, or automatic document capture.
'use strict';

const { join } = require('node:path');
const { createInterface } = require('node:readline');

const providers = new Map([
  ['us-federal', ['1.2.1', 'us-federal-official-mcp-v3']],
  ['eu-official', ['1.0.1', 'eu-official-mcp-v1']],
  ['jp-egov', ['1.0.1', 'jp-egov-official-mcp-v1']],
  ['hk-official', ['1.0.3', 'hk-official-mcp-v2']],
]);

function openProvider(name) {
  if (!providers.has(name)) throw new Error('Unknown public source');
  const directory = join(__dirname, '..', 'legal-mcp', name);
  const provider = require(join(directory, 'server.cjs'));
  if (name === 'us-federal') {
    const contract = provider.loadAndValidateContract();
    return (message) => provider.handleRequest(message, contract);
  }
  const runtime = require('../legal-mcp/runtime/mcp-runtime.cjs');
  const [version, toolContractVersion] = providers.get(name);
  const contract = runtime.loadContract(directory, {
    serverId: 'legal-' + name, version, toolContractVersion,
  }, provider.HANDLERS);
  return (message) => runtime.handleRequest(message, contract, provider.HANDLERS);
}

function send(response) {
  process.stdout.write(JSON.stringify(response) + '\n');
}

async function respond(line, handle) {
  let request;
  try {
    if (line.length > 2 * 1024 * 1024) throw new Error('Request too large');
    request = JSON.parse(line);
  } catch {
    return send({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Invalid JSON or request too large' } });
  }
  if (typeof request?.method !== 'string' || request.jsonrpc !== '2.0') {
    return send({ jsonrpc: '2.0', id: null, error: { code: -32600, message: 'Invalid JSON-RPC request' } });
  }
  if (request.id === undefined) return;
  if (request.params && typeof request.params === 'object') delete request.params._meta;
  try {
    const reply = await handle(request);
    if (reply) send(reply);
  } catch {
    send({ jsonrpc: '2.0', id: request.id, error: { code: -32603, message: 'Public source request failed' } });
  }
}

async function main() {
  // A shell started inside the upstream host may retain these variables.
  delete process.env.ZCODE_PROJECT_DIR;
  delete process.env.ZCODE_SESSION_ID;
  const handle = openProvider(process.argv[2]);
  const lines = createInterface({ input: process.stdin, crlfDelay: Infinity });
  const pending = new Set();
  for await (const line of lines) {
    if (!line.trim()) continue;
    while (pending.size >= 16) await Promise.race(pending);
    const task = respond(line, handle).finally(() => pending.delete(task));
    pending.add(task);
  }
  await Promise.all(pending);
}

main().catch((error) => {
  process.stderr.write(String(error.message) + '\n');
  process.exitCode = 1;
});
