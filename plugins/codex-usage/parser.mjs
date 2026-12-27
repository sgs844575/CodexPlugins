import { createHash } from "node:crypto";
import { readSync } from "node:fs";

export const fingerprint = value => createHash("sha256").update(value).digest("hex").slice(0, 32);
export function localDate(ms) {
  const d = new Date(ms);
  return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map(n => String(n).padStart(2, "0")).join("-");
}
const count = n => Number.isSafeInteger(n) && n >= 0 ? n : 0;
const modelName = name => typeof name === "string" && name.trim()
  ? name.trim().replace(/[\u0000-\u001f\u007f]/g, "").slice(0, 160) : "未知模型";

// Explicitly whitelist the only fields allowed into the incremental index.
function tokens(raw) {
  if (!raw) return null;
  const input = count(raw.input_tokens);
  const output = count(raw.output_tokens);
  const total = count(raw.total_tokens) || input + output;
  if (!total) return null;
  const validCache = Number.isSafeInteger(raw.cached_input_tokens) &&
    raw.cached_input_tokens >= 0 && raw.cached_input_tokens <= input;
  const cached = validCache ? raw.cached_input_tokens : 0;
  const unknownCache = validCache ? 0 : input;
  return {
    total, input, output, cached, unknownCache, uncached: input - cached - unknownCache,
    reasoning: count(raw.reasoning_output_tokens),
    cacheWrite: count(raw.cache_write_input_tokens), requests: 1,
  };
}

function legacyDelta(info, state) {
  const total = tokens(info?.total_token_usage);
  const last = tokens(info?.last_token_usage);
  if (!total) return last;
  const previous = state.previous;
  state.previous = total;
  if (!previous) return total;
  if (total.total === previous.total) return null; // repeated rate-limit snapshot
  if (total.total < previous.total) return last ?? total;
  const increase = total.total - previous.total;
  const input = total.input - previous.input;
  const output = total.output - previous.output;
  // A missing optional counter is not a reset of the entire conversation.
  // Prefer the per-request breakdown only when it matches the increment.
  if (last?.total === increase && !last.unknownCache && last.input + last.output === increase) return last;
  if (input < 0 || output < 0 || input + output > increase) {
    return last?.total === increase ? last : tokens({ total_tokens: increase });
  }
  return tokens({
    total_tokens: increase, input_tokens: input, output_tokens: output,
    cached_input_tokens: total.unknownCache || previous.unknownCache ? null : total.cached - previous.cached,
    cache_write_input_tokens: total.cacheWrite - previous.cacheWrite,
    reasoning_output_tokens: total.reasoning - previous.reasoning,
  });
}

function quotaSnapshot(limits, ms, state, request, recordQuota) {
  if (!limits || !Number.isFinite(ms)) return;
  const windows = [];
  for (const slot of ["primary", "secondary"]) {
    const w = limits[slot];
    const used = w?.used_percent ?? w?.usedPercent;
    if (!Number.isFinite(used) || used < 0 || used > 100) continue;
    const minutes = count(w.window_minutes ?? w.windowDurationMins) || null;
    const reset = count(w.resets_at ?? w.resetsAt);
    windows.push({ slot, used, minutes, reset: reset && reset < 1e11 ? reset * 1000 : reset || null });
  }
  if (!windows.length) return;
  const label = value => typeof value === "string" && /^[\w.:-]{1,80}$/.test(value) ? value : null;
  recordQuota(ms, {
    account: state.account ?? "local", limit: label(limits.limit_id ?? limits.limitId) ?? "codex",
    plan: label(limits.plan_type ?? limits.planType), windows, request,
  });
}

function accept(entry, state, emit, recordQuota) {
  const { type, payload: p } = entry ?? {};
  if (!p) return;
  const ms = Date.parse(entry.timestamp);
  if (type === "session_meta") {
    // A fork can include earlier turns and a second, inherited session header.
    if (!state.thread) {
      const id = p.id || p.session_id;
      if (id) state.thread = fingerprint(String(id));
      const account = p.creator_account_id || p.creator_user_id;
      if (account) state.account = fingerprint(String(account));
      if (p.forked_from_id || p.parent_thread_id) state.forkTime = Date.parse(p.timestamp) || ms;
      if (p.model) state.model = modelName(p.model);
    }
    return;
  }
  if (ms < state.forkTime) return;
  if (type === "turn_context") {
    if (p.model) state.model = modelName(p.model);
    if (p.turn_id) state.turn = fingerprint(String(p.turn_id));
    return;
  }
  let usage;
  if (type === "token_usage_record") {
    if (state.thread && p.thread_id && fingerprint(String(p.thread_id)) !== state.thread) return;
    usage = tokens(p.usage);
    if (usage) {
      state.modern = true;
      if (p.model) state.model = modelName(p.model);
      if (p.turn_id) state.turn = fingerprint(String(p.turn_id));
    }
  } else if (type === "event_msg") {
    if (p.type === "task_started") {
      state.started = ms;
      state.turn = fingerprint(String(p.turn_id ?? ms));
    } else if (p.type === "task_complete" || p.type === "turn_aborted") {
      const elapsed = Number.isFinite(state.started) && ms >= state.started ? ms - state.started : 0;
      state.activeMs += count(p.duration_ms) || elapsed;
      delete state.started;
    } else if (p.type === "token_count") {
      // Modern logs report the quota in a second event. Pair it once with
      // the preceding response, even when a scan ends between the two.
      if (state.modern) {
        quotaSnapshot(p.rate_limits ?? p.rateLimits, ms, state, state.pending, recordQuota);
        delete state.pending;
        return;
      }
      usage = legacyDelta(p.info, state);
      if (!usage) quotaSnapshot(p.rate_limits ?? p.rateLimits, ms, state, null, recordQuota);
    }
  }
  if (!usage) return;
  if (!Number.isFinite(ms)) {
    state.invalid++;
    return;
  }
  state.firstUsage ??= ms;
  state.lastUsage = ms;
  const key = p.response_id ? "r:" + p.response_id :
    JSON.stringify([state.thread, ms, state.turn, state.model, usage]);
  const id = fingerprint(key);
  const model = state.model ?? "未知模型";
  emit(localDate(ms), new Date(ms).getHours(), id, state.turn, model, usage);
  const request = { id, model, total: usage.total, input: usage.input, cached: usage.cached,
    unknownCache: usage.unknownCache, output: usage.output };
  if (state.modern) state.pending = request;
  else quotaSnapshot(p.rate_limits ?? p.rateLimits, ms, state, request, recordQuota);
}

export function durationMs(state) {
  const active = state.activeMs + (state.lastUsage > state.started ? state.lastUsage - state.started : 0);
  return active || Math.max(0, (state.lastUsage - state.firstUsage) || 0);
}

// Recognize the outer type before decoding large messages or inline attachments.
function ignored(buffer) {
  const header = buffer.toString("utf8", 0, 200);
  const type = /"type"\s*:\s*"([^"]+)"/.exec(header)?.[1];
  return type && !["session_meta", "turn_context", "token_usage_record", "event_msg"].includes(type);
}

const block = Buffer.allocUnsafe(256 * 1024);
const lineLimit = 8 * 1024 * 1024;

export function parseLog(fd, end, state, emit, progress, recordQuota = () => {}) {
  let start = state.offset;
  let parts = [], length = 0, skip = false;
  for (let pos = start; pos < end;) {
    const n = readSync(fd, block, 0, Math.min(block.length, end - pos), pos);
    if (!n) throw new Error("日志在读取时被截断");
    const chunk = block.subarray(0, n);
    let from = 0;
    while (from < n) {
      const newline = chunk.indexOf(10, from);
      const part = chunk.subarray(from, newline === -1 ? n : newline);
      if (!length && ignored(part)) skip = true;
      length += part.length;
      if (length > lineLimit && !skip) {
        state.invalid++;
        skip = true;
      }
      if (newline < 0 && pos + n < end) {
        if (!skip) parts.push(Buffer.from(part));
        break;
      }
      const next = newline < 0 ? end : pos + newline + 1;
      if (!skip && length) {
        const bytes = parts.length ? Buffer.concat([...parts, part], length) : part;
        const text = bytes.toString("utf8").trim();
        if (text) {
          let event;
          try {
            event = JSON.parse(text);
          } catch {
            // Retry an unfinished final record from its first byte on the next scan.
            if (newline < 0) {
              state.offset = start;
              progress(n);
              return;
            }
            state.invalid++;
          }
          if (event) accept(event, state, emit, recordQuota);
        }
      }
      start = next;
      parts = [];
      length = 0;
      skip = false;
      from = newline + 1;
      if (newline < 0) break;
    }
    progress(n);
    pos += n;
  }
  state.offset = end;
}

// Check the file prefix and former tail before resuming an append. Truncated,
// replaced and rewritten logs are reindexed instead of reusing stale counters.
export function stamp(fd, size) {
  const sample = Buffer.alloc(Math.min(size, 512));
  const first = Math.min(256, size);
  readSync(fd, sample, 0, first, 0);
  const last = sample.length - first;
  if (last) readSync(fd, sample, first, last, size - last);
  return fingerprint(sample);
}
