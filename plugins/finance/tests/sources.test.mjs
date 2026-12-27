// Offline checks. Uses synthetic data in a unique temporary folder only.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const script = fileURLToPath(new URL('../mcp/sources.mjs', import.meta.url));
const save = 'financial_analysis_save_source';
const read = 'financial_analysis_sources';

test('Codex finance sources preserve explicit excerpts across restarts and separate collections', (t) => {
  const data = mkdtempSync(join(tmpdir(), 'finance test-'));
  t.after(() => rmSync(data, { recursive: true, force: true }));
  function invoke(calls) {
    const messages = [
      { method: 'initialize', params: { protocolVersion: '2025-06-18' } },
      { method: 'tools/list' },
      ...calls.map(([name, args]) => ({ method: 'tools/call', params: { name, arguments: args } })),
    ];
    const input = messages.map((message, id) => JSON.stringify({ jsonrpc: '2.0', id, ...message })).join('\n') + '\n';
    const proc = spawnSync(process.execPath, [script], {
      env: { ...process.env, FINANCE_DATA: data }, encoding: 'utf8', input, timeout: 15000,
    });
    assert.equal(proc.status, 0, proc.stderr);
    const replies = proc.stdout.trim().split('\n').map((s) => JSON.parse(s));
    assert.equal(replies.length, messages.length);
    assert.equal(replies[0].result.protocolVersion, '2025-06-18');
    assert.deepEqual(replies[1].result.tools.map((tool) => tool.name), [read, save]);
    return replies.slice(2).map(({ result }) => JSON.parse(result.content[0].text));
  }
  const list = { collection: 'alpha', action: 'list' };
  const [empty] = invoke([[read, list]]);
  assert.deepEqual(empty.sources, []);
  assert.deepEqual(readdirSync(data), []);
  const item = {
    collection: 'alpha', title: '虚构报表', origin: '表 1', asOf: '样例',
    text: '📊 汇总 900719925474099300.001。token=fake-example',
  };
  const [first, second, repeat, page] = invoke([
    [save, item], [save, { ...item, title: '虚构报表 2' }], [save, item], [read, { ...list, limit: 1 }],
  ]);
  assert.equal(first.saved, true);
  assert.deepEqual(first, repeat);
  assert.notEqual(first.sourceId, second.sourceId);
  assert.ok(page.nextCursor);
  const readFirst = { collection: 'alpha', action: 'read', sourceId: first.sourceId };
  const [next, head, hidden, invalid, unknown, denied] = invoke([
    [read, { ...list, cursor: page.nextCursor }], [read, { ...readFirst, limit: 1 }],
    [read, { ...readFirst, collection: 'beta' }], [save, { ...item, collection: '../other' }],
    [save, { ...item, path: 'ignored' }], [read, { ...list, collection: 'beta', cursor: page.nextCursor }],
  ]);
  assert.equal(next.nextCursor, null);
  assert.equal(next.sources.length, 1);
  assert.notEqual(next.sources[0].sourceId, page.sources[0].sourceId);
  assert.equal(head.resultText, '📊');
  assert.equal(hidden.ok, false);
  assert.equal(invalid.code, 'invalid_collection');
  assert.equal(unknown.code, 'invalid_input');
  assert.equal(denied.code, 'invalid_source_cursor');
  const [rest, malformed] = invoke([[read, { ...readFirst, offset: head.nextOffset }], [read, { ...readFirst, offset: 1 }]]);
  assert.equal(head.resultText + rest.resultText, '📊 汇总 900719925474099300.001。token=[redacted]');
  assert.equal(malformed.code, 'invalid_source_offset');
});
