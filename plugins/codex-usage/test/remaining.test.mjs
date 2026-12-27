import { test } from "node:test";
import assert from "node:assert/strict";
import { EventEmitter } from "node:events";
import { PassThrough } from "node:stream";
import { mkdtempSync, mkdirSync, rmSync, writeFileSync, appendFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createLimitsClient, matchLimits, normalizeLimits } from "../limits.mjs";
import { convertQuota, remainingForecast, shiftDate } from "../metrics.mjs";
import { fingerprint } from "../parser.mjs";
import { createReader } from "../usage.mjs";

const account = "test-only-account";
const now = Date.now();
const later = Math.floor(now / 1000) + 86400;
const windowInfo = (usedPercent, windowDurationMins = 10080, resetsAt = later) =>
  ({ usedPercent, windowDurationMins, resetsAt });
const limits = used => ({
  accountId: account, ordinaryUsageAllowed: true,
  rateLimits: { primary: windowInfo(99) },
  rateLimitsByLimitId: { codex: {
    limitId: "codex", planType: "pro", primary: windowInfo(used),
    secondary: windowInfo(80, 300), credits: { balance: "private" },
  } },
});
const model = { name: "A", samples: 2, hitRate: .7, tokensPerPercent: 1000,
  inputPerPercent: 900, outputPerPercent: 100 };
const history = {
  limit: "codex", slot: "primary", minutes: 10080, plan: "pro",
  days: [{ date: "2026-12-01", hours: {}, estimates: [{ ...model, hitRate: .25 }] }],
  weekEstimates: [model], estimates: [{ ...model, hitRate: .75 }],
};

test("prefer live buckets, separate accounts, durations and plans, and never expose account keys", () => {
  const live = normalizeLimits(limits(36.25), now);
  const rows = [history, { ...history, plan: "plus" }, { ...history, minutes: 5 },
    { ...history, limit: "other" }, history];
  const keys = rows.map((_, i) => i ? fingerprint(account) : "another-account");
  const current = matchLimits(live, rows, keys);
  assert.equal(current.windows.length, 2);
  assert.equal(current.windows[0].historyIndex, 4);
  assert.equal(current.windows[0].remainingPercent, 63.75);
  assert.equal(current.windows[0].resetsAt, later * 1000);
  assert.equal(current.windows[1].historyIndex, -1);
  assert.equal(current.windows[1].remainingPercent, 20);
  assert.equal(matchLimits({ ...live, accountKey: null }, rows, keys).windows[0].historyIndex, -1);
  assert.doesNotMatch(JSON.stringify(current), /private|test-only-account|accountKey/);
  assert.equal(JSON.stringify(current).includes(fingerprint(account)), false);
  assert.equal(normalizeLimits({ rateLimits: { primary: windowInfo(7) } }).windows[0].remainingPercent, 93);
  assert.equal(normalizeLimits({ rateLimits: { primary: windowInfo(null) } }).status, "unavailable");
});

test("use exact live percentage with selected-period mix and leave fixed percentages untouched", () => {
  const snapshot = { today: "2026-12-01", quota: [history], current: { allowed: true } };
  const balance = { historyIndex: 0, remainingPercent: 63.75, resetsAt: now + 500 };
  for (const [days, rate] of [[1, .25], [7, .7], [30, .75]]) {
    const result = remainingForecast(snapshot, balance, days, "A", now);
    assert.equal(result.status, "ok");
    assert.equal(result.totalTokens, 63750);
    assert.equal(result.hitRate, rate);
    assert.equal(result.inputTokens + result.outputTokens, result.totalTokens);
    assert.equal(result.cachedTokens, Math.round(result.inputTokens * rate));
    assert.equal(result.cachedTokens + result.uncachedTokens, result.inputTokens);
  }
  assert.throws(() => convertQuota(model, 63.75));
  assert.equal(convertQuota(model, 10).totalTokens, 10000);
  assert.equal(remainingForecast(snapshot, balance, 7, "other", now).status, "insufficient");
  assert.equal(remainingForecast(snapshot, balance, 7, "A", now + 500).status, "expired");
  assert.equal(remainingForecast(snapshot, balance, 7, "A", now + 500).totalTokens, null);
  for (const remainingPercent of [null, -1, NaN, 115]) {
    assert.equal(remainingForecast(snapshot, { ...balance, remainingPercent }, 7, "A", now).totalTokens, null);
  }
  assert.equal(remainingForecast(snapshot, { ...balance, remainingPercent: 0 }, 7, "other", now).totalTokens, 0);
  snapshot.current.allowed = false;
  assert.equal(remainingForecast(snapshot, balance, 7, "A", now).status, "blocked");
  assert.equal(remainingForecast(snapshot, balance, 7, "A", now).totalTokens, null);
});

function fakeCLI(used, calls) {
  const child = new EventEmitter();
  child.stdout = new PassThrough();
  child.stdin = new PassThrough();
  child.stdin.on("data", bytes => {
    const data = JSON.parse(bytes);
    calls.push(data.method);
    if (!data.id) return;
    if (used === "timeout" && data.method === "account/rateLimits/read") return;
    const result = data.method === "initialize" ? { userAgent: "mock" } : limits(used);
    child.stdout.write(JSON.stringify({ method: "unrelated" }) + "\n");
    child.stdout.write(JSON.stringify({ id: data.id, result }) + "\n");
  });
  return child;
}

test("read-only client coalesces requests, retries after timeout, reuses the connection and supports offline mode", async t => {
  let starts = 0;
  const calls = [];
  const client = createLimitsClient({
    start: () => fakeCLI(++starts === 1 ? "timeout" : 39, calls), offline: false, timeout: 100,
  });
  t.after(client.close);
  assert.equal((await client.read()).status, "unavailable");
  const first = client.read();
  assert.equal(first, client.read());
  assert.equal((await first).windows[0].remainingPercent, 61);
  await client.read();
  assert.equal(starts, 2);
  assert.deepEqual(calls, ["initialize", "initialized", "account/rateLimits/read",
    "initialize", "initialized", "account/rateLimits/read", "account/rateLimits/read"]);
  const disabled = createLimitsClient({ offline: true, start: () => assert.fail("offline mode launched a process") });
  assert.equal((await disabled.read()).status, "offline");
});

test("refresh replaces live balance and appends samples without adding CLI readings to history", async t => {
  const home = mkdtempSync(join(tmpdir(), "usage-live-test-"));
  t.after(() => rmSync(home, { recursive: true, force: true, maxRetries: 3 }));
  mkdirSync(join(home, "sessions"));
  const log = join(home, "sessions", "rollout.jsonl");
  const date = new Date();
  date.setDate(date.getDate() - 1);
  date.setHours(10, 0, 0, 0);
  const line = (type, payload, delta) => JSON.stringify({ type, timestamp: new Date(+date + delta).toISOString(), payload }) + "\n";
  writeFileSync(log, line("session_meta", { id: "thread", creator_account_id: account }, 0));
  function append(i, cached) {
    const usage = { input_tokens: 900, cached_input_tokens: cached, output_tokens: 100 };
    const rate_limits = { limit_id: "codex", plan_type: "pro", primary: { used_percent: i, window_minutes: 10080, resets_at: later } };
    appendFileSync(log, line("token_usage_record", { usage, model: "A", response_id: String(i) }, i * 1000) +
      line("event_msg", { type: "token_count", rate_limits }, i * 1000 + 1));
  }
  for (const i of [1, 2, 3]) append(i, 450);
  let n = 0;
  const read = createReader(home, async () => normalizeLimits(limits(++n === 1 ? 37 : 56)));
  const local = await read();
  assert.equal(n, 0);
  assert.equal(local.quota[0].days[0].date, shiftDate(local.today, -1));
  async function view() {
    let result = await read.view();
    while (result.loading) result = await read.view(true);
    return result;
  }
  const a = await view();
  assert.equal((await read.view(true)).current.windows[0].remainingPercent, 63);
  assert.equal(n, 1);
  assert.equal(remainingForecast(a, a.current.windows[0], 7, "A").totalTokens, 63000);
  assert.equal(remainingForecast(a, a.current.windows[0], 1, "A").totalTokens, null);
  append(4, 900);
  const b = await view();
  assert.equal(n, 2);
  assert.equal(b.diagnostics.appended, 1);
  assert.equal(b.quota[0].usedPercent, 4);
  assert.equal(b.quota[0].days[0].readings, 4);
  const after = remainingForecast(b, b.current.windows[0], 7, "A");
  assert.equal(after.totalTokens, 44000);
  assert.equal(after.hitRate, .625);
  assert.equal(JSON.stringify(b).includes(fingerprint(account)), false);
  assert.equal(JSON.stringify(b).includes(account), false);
});
