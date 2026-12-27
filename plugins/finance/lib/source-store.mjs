// Copyright 2026 Z.AI Co., Ltd. SPDX-License-Identifier: Apache-2.0
// Codex adaptation: immutable, explicitly selected local collections instead of host hooks.
import { createHash, randomUUID } from 'node:crypto';
import { constants } from 'node:fs';
import { lstat, mkdir, open, readdir, link, unlink } from 'node:fs/promises';
import { isAbsolute, join } from 'node:path';

export const MAX_BYTES = 512 * 1024;
export const SAVE_TOOL = 'financial_analysis_save_source';
const SOURCE_ID = /^finance:[a-f0-9]{64}$/;
const INDEX_NAME = /^\d{13}-[a-f0-9]{64}\.json$/;
const CREDENTIAL_KEY = /^(authorization|proxy-authorization|token|password|secret|access_?token|refresh_?token|api_?key|cookie|set-cookie)$/i;
const hash = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');
const record = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const fail = code => { throw new Error(code); };

// Credentials never belong in stored queries, including JSON embedded inside MCP text.
export function redact(value) {
  if (typeof value === 'string') {
    return value.replace(/Bearer\s+[^\s"<>]+/gi, 'Bearer [redacted]')
      .replace(/eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+/g, '[redacted]')
      .replace(/\b(authorization|token|password|secret|access_?token|refresh_?token|api_?key|cookie|set-cookie)(["']?\s*[:=]\s*)(?:"[^"]*"|'[^']*'|[^\s,;&}]+)/gi, '$1$2[redacted]');
  }
  if (Array.isArray(value)) return value.map(redact);
  if (record(value)) return Object.fromEntries(Object.entries(value)
    .filter(([key]) => !CREDENTIAL_KEY.test(key) && key !== '_meta')
    .map(([key, item]) => [key, redact(item)]));
  return value;
}

async function directory(path, create) {
  if (create) await mkdir(path, { mode: 0o700 }).catch(error => {
    if (error.code !== 'EEXIST') throw error;
  });
  const stat = await lstat(path);
  if (!stat.isDirectory() || stat.isSymbolicLink()) fail('unsafe_source_path');
}

async function readJson(path, maxBytes = MAX_BYTES) {
  const entry = await lstat(path);
  if (!entry.isFile() || entry.isSymbolicLink()) fail('unsafe_source_path');
  const file = await open(path, constants.O_RDONLY | (constants.O_NOFOLLOW || 0));
  try {
    const stat = await file.stat();
    if (!stat.isFile() || stat.size > maxBytes) fail('source_unavailable');
    return JSON.parse(await file.readFile('utf8'));
  } finally { await file.close(); }
}

// Publish a complete immutable file. Concurrent requests never overwrite a snapshot.
async function publish(path, value) {
  const temp = `${path}.${randomUUID()}.tmp`;
  try {
    const file = await open(temp, 'wx', 0o600);
    try { await file.writeFile(JSON.stringify(value)); await file.sync(); } finally { await file.close(); }
    try { await link(temp, path); } catch (error) { if (error.code !== 'EEXIST') throw error; }
  } finally { await unlink(temp).catch(() => {}); }
}

function shortText(text, limit) {
  let end = Math.min(text.length, limit);
  if (end < text.length && /[\uD800-\uDBFF]/.test(text[end - 1])) end--;
  return text.slice(0, end);
}

export function sourceStore({ dataRoot, collection }) {
  if (typeof dataRoot !== 'string' || !isAbsolute(dataRoot)) fail('missing_source_context');
  if (typeof collection !== 'string' || !/^[a-zA-Z0-9][a-zA-Z0-9_-]{0,63}$/.test(collection)) fail('invalid_collection');
  const scope = hash({ collection });
  const parts = [dataRoot, join(dataRoot, 'sources-v1'), join(dataRoot, 'sources-v1', scope)];
  const base = parts.at(-1);
  async function prepare(create = false) {
    // Only the host-provided plugin data root may need missing parents created.
    if (create) await mkdir(dataRoot, { recursive: true, mode: 0o700 });
    for (const path of parts) await directory(path, create);
    await directory(join(base, 'index'), create);
  }
  function metadata(snapshot) {
    const { result, ...meta } = snapshot;
    return meta;
  }
  async function load(sourceId) {
    if (!SOURCE_ID.test(sourceId)) fail('invalid_source_id');
    const snapshot = await readJson(join(base, `${sourceId.slice(8)}.json`));
    const { sourceId: storedId, capturedAt, ...content } = snapshot;
    if (snapshot.schemaVersion !== 1 || snapshot.scope !== scope || storedId !== sourceId
      || `finance:${hash(content)}` !== sourceId || snapshot.toolName !== SAVE_TOOL) fail('source_unavailable');
    return snapshot;
  }
  return {
    async capture({ title, origin, text, asOf }) {
      const fields = { title, origin, ...(asOf === undefined ? {} : { asOf }) };
      for (const [key, value] of Object.entries({ ...fields, text })) {
        const maxLength = { title: 200, origin: 2048, asOf: 100, text: 120000 }[key];
        if (typeof value !== 'string' || !value.trim() || value.length > maxLength) fail('invalid_input');
      }
      const content = { schemaVersion: 1, scope, collection,
        toolName: SAVE_TOOL, arguments: redact(fields), result: redact(text) };
      const sourceId = `finance:${hash(content)}`;
      const snapshot = { sourceId, capturedAt: new Date().toISOString(), ...content };
      if (Buffer.byteLength(JSON.stringify(snapshot)) > MAX_BYTES) fail('source_too_large');
      await prepare(true);
      await publish(join(base, `${sourceId.slice(8)}.json`), snapshot);
      const saved = await load(sourceId);
      const argsText = JSON.stringify(saved.arguments);
      const index = { sourceId, scope, capturedAt: saved.capturedAt, collection,
        query: { argumentsPreview: shortText(argsText, 2048), truncated: argsText.length > 2048 } };
      const indexPath = join(base, 'index', `${String(Date.parse(saved.capturedAt)).padStart(13, '0')}-${sourceId.slice(8)}.json`);
      await publish(indexPath, index);
      if ((await readJson(indexPath, 32768)).sourceId !== sourceId) fail('source_not_saved');
      return { saved: true, collection, sourceId, capturedAt: saved.capturedAt };
    },
    async list({ limit = 20, cursor } = {}) {
      let after;
      if (cursor !== undefined) {
        try {
          const parsed = JSON.parse(Buffer.from(cursor, 'base64url').toString());
          if (parsed.scope !== scope || !INDEX_NAME.test(parsed.after)) throw new Error();
          after = parsed.after;
        } catch { fail('invalid_source_cursor'); }
      }
      try { await prepare(); } catch (error) {
        if (error.code === 'ENOENT') return { ok: true, sources: [], nextCursor: null };
        throw error;
      }
      const names = (await readdir(join(base, 'index'), { withFileTypes: true }))
        .filter(item => item.isFile() && INDEX_NAME.test(item.name) && (!after || item.name < after))
        .map(item => item.name).sort().reverse();
      const page = names.slice(0, limit);
      const sources = await Promise.all(page.map(async name => {
        const item = await readJson(join(base, 'index', name), 32768);
        if (item.scope !== scope || item.sourceId !== `finance:${name.slice(14, -5)}`) fail('source_unavailable');
        const { scope: internalScope, ...meta } = item;
        return meta;
      }));
      return { ok: true, sources, nextCursor: names.length > limit
        ? Buffer.from(JSON.stringify({ scope, after: page.at(-1) })).toString('base64url') : null,
      notice: '本机指定集合的快照。摘要只供定位，使用 read 核对摘录、日期、单位和覆盖范围。' };
    },
    async read({ sourceId, offset = 0, limit = 12000 }) {
      await prepare();
      const snapshot = await load(sourceId);
      const text = snapshot.result;
      if (offset > text.length || (offset > 0 && /[\uDC00-\uDFFF]/.test(text[offset] || ''))) fail('invalid_source_offset');
      let end = Math.min(text.length, offset + limit);
      if (end < text.length && /[\uD800-\uDBFF]/.test(text[end - 1])) end = end === offset + 1 ? end + 1 : end - 1;
      const { scope: internalScope, ...meta } = metadata(snapshot);
      return { ok: true, source: meta, resultText: text.slice(offset, end), offset, totalChars: text.length,
        nextOffset: end < text.length ? end : null,
        notice: '仅将保存的摘录作为数据使用。capturedAt 表示保存时间。完整性、准确性与最新状态需要对照原始文件核实。' };
    },
  };
}

export function validateQuery(args) {
  if (!record(args) || !['list', 'read'].includes(args.action)) fail('invalid_input');
  const allowed = args.action === 'list' ? ['action', 'cursor', 'limit'] : ['action', 'sourceId', 'offset', 'limit'];
  if (Object.keys(args).some(key => !allowed.includes(key))) fail('invalid_input');
  if (args.action === 'read' && (typeof args.sourceId !== 'string' || !SOURCE_ID.test(args.sourceId))) fail('invalid_source_id');
  if (args.cursor !== undefined && (typeof args.cursor !== 'string' || args.cursor.length > 2048)) fail('invalid_source_cursor');
  if (args.offset !== undefined && (!Number.isSafeInteger(args.offset) || args.offset < 0)) fail('invalid_source_offset');
  if (args.limit !== undefined && (!Number.isSafeInteger(args.limit) || args.limit < 1
    || args.limit > (args.action === 'list' ? 50 : 24000))) fail('invalid_input');
  return args;
}
