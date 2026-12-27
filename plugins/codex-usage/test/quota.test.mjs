import { test } from "node:test";
import assert from "node:assert/strict";
import { appendFileSync, copyFileSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, unlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { convertQuota, quotaPercents, quotaRange, shiftDate } from "../metrics.mjs";
import { createReader } from "../usage.mjs";

function fixture(t) {
  const home = mkdtempSync(join(tmpdir(), "quota-test-"));
  t.after(() => rmSync(home, { recursive: true, force: true, maxRetries: 3 }));
  mkdirSync(join(home, "sessions"));
  mkdirSync(join(home, "archived_sessions"));
  return {
    home, read: createReader(home),
    log: join(home, "sessions", "thread.jsonl"), archive: join(home, "archived_sessions", "thread.jsonl"),
  };
}

const clock = new Date();
const time = (minute, daysAgo = 1) =>
  new Date(clock.getFullYear(), clock.getMonth(), clock.getDate() - daysAgo, 9, minute).getTime();
const reset = Math.floor(time(0, -4) / 1000);
const stamp = (type, ms, payload) => JSON.stringify({ type, timestamp: new Date(ms).toISOString(), payload }) + "\n";
function entry(i, used, { name = "A", input = 900, cached = 450, output = 100, end = reset,
    plan = "pro", ago = 1, secondary = null, id = i } = {}) {
  const ms = time(i, ago);
  const usage = { total_tokens: input + output, input_tokens: input, cached_input_tokens: cached, output_tokens: output };
  const record = stamp("token_usage_record", ms, { model: name, response_id: "response" + id, usage });
  const limits = {
    limit_id: "codex", plan_type: plan, credits: { balance: "must-not-persist" },
    primary: used === null ? null : { used_percent: used, window_minutes: 10080, resets_at: end },
    secondary: secondary == null ? null : { used_percent: secondary, window_minutes: 300, resets_at: end },
  };
  return record + stamp("event_msg", ms + 20, { type: "token_count", rate_limits: limits });
}

test("primary and secondary windows, jitter, interleaved stale reports and resets", async t => {
  const { read, log } = fixture(t);
  const sequence = [10, 11, 10, 11, 12];
  writeFileSync(log, sequence.map((n, i) => entry(i, n, { end: reset + i, secondary: 20 + i })).join("") +
    entry(5, 2, { end: reset + 50000 }) + entry(6, 3, { end: reset + 50000 }));
  const { quota, today, summary } = await read();
  assert.equal(quota.length, 2);
  const [a, b] = quota;
  assert.equal(summary.totals.requests, 7);
  assert.equal(a.remainingPercent, 97);
  assert.equal(quotaRange(a, today, 7).points, 3);
  assert.equal(quotaRange(a, today, 7).resets, 1);
  assert.equal(quotaRange(a, today, 7).daysWithReadings, 1);
  assert.equal(b.minutes, 300);
  assert.equal(quotaRange(b, today, 7).points, 4);
  const daily = quotaRange(a, a.days[0].date, 1);
  assert.equal(daily.rows[0].hour, 9);
  assert.equal(daily.rows[0].points, 3);
  assert.equal(daily.rows[0].readings, 7);
  assert.equal(quotaRange(a, today, 1).points, null);
});

test("model-specific conversion prefers intervals near the selected cache rate", async t => {
  const { read, log } = fixture(t);
  writeFileSync(log, entry(0, 10) + entry(1, 11) + entry(2, 12, { cached: 0 }) +
    entry(3, 13, { input: 4900, cached: 4900 }) + entry(4, 13, { input: 100000, cached: 100000 }));
  const first = (await read()).quota[0];
  const model = first.estimates[0];
  assert.equal(model.samples, 2);
  assert.ok(model.tokensPerPercent > 4500);
  assert.equal(model.hitRateDate, first.days[0].date);
  for (const pct of quotaPercents) {
    const result = convertQuota(model, pct);
    assert.equal(result.totalTokens, Math.round(pct * model.tokensPerPercent));
    assert.equal(result.cachedTokens + result.uncachedTokens, result.inputTokens);
    assert.equal(result.cachedTokens, Math.round(result.inputTokens * model.hitRate));
  }
  assert.throws(() => convertQuota(model, 3));
  appendFileSync(log, entry(5, 13, { input: 1000000, cached: 0 }));
  const later = (await read()).quota[0].estimates[0];
  assert.ok(later.tokensPerPercent < 1500);
  assert.equal(later.samples, 2);
});

test("date selection and refresh recalculate both cache mix and conversion from matching days", async t => {
  const { log, read } = fixture(t);
  const records = [[29, 900, 900], [7, 900, 900], [6, 300, 300], [1, 900, 0]];
  const fromDay = (ago, input, cached, i) => entry(i, i, {
    ago, input, cached, id: ago + "-" + i, end: reset - ago * 86400,
  });
  writeFileSync(log, records.flatMap(([ago, input, cached]) =>
    [0, 1, 2].map(i => fromDay(ago, input, cached, i))).join(""));
  const { quota: [window], today } = await read();
  const yesterday = shiftDate(today, -1);
  const daily = quotaRange(window, yesterday, 1).estimates[0];
  const week = quotaRange(window, today, 7).estimates[0];
  const month = quotaRange(window, today, 30).estimates[0];
  assert.deepEqual([daily.samples, week.samples, month.samples], [1, 2, 4]);
  assert.deepEqual([daily.hitRate, week.hitRate, month.hitRate], [0, .25, .7]);
  assert.deepEqual(quotaRange(window, today, 1).estimates, []);
  assert.equal(convertQuota(daily, 50).totalTokens, 50000);
  assert.ok(week.tokensPerPercent < daily.tokensPerPercent);
  assert.ok(month.tokensPerPercent < week.tokensPerPercent);
  assert.equal(quotaRange(window, shiftDate(today, -6), 1).estimates[0].hitRate, 1);
  assert.equal(quotaRange(window, today, 7).rows[0].estimates, undefined);

  appendFileSync(log, fromDay(1, 2100, 2100, 3));
  const refreshed = await read();
  assert.equal(refreshed.diagnostics.appended, 1);
  const after = quotaRange(refreshed.quota[0], yesterday, 1).estimates[0];
  assert.equal(after.samples, 2);
  assert.equal(after.hitRate, 2100 / 4800);
  assert.notEqual(convertQuota(after, 50).totalTokens, convertQuota(daily, 50).totalTokens);
  assert.equal(quotaRange(refreshed.quota[0], today, 7).estimates[0].hitRate, 3000 / 5700);
});

test("mixed models, long gaps, big jumps and incomplete initial intervals cannot supply a rate", async t => {
  const { read, log } = fixture(t);
  writeFileSync(log, entry(0, 20) + entry(1, 21) + entry(2, 21, { name: "B" }) +
    entry(3, 22) + entry(40, 23) + entry(41, 27));
  const { quota } = await read();
  assert.equal(quota[0].estimates.length, 2);
  for (const model of quota[0].estimates) {
    assert.equal(convertQuota(model, 100).totalTokens, null);
    assert.equal(model.samples, 0);
  }
});

test("modern response paired across append, duplicates in archives and out-of-order correction", async t => {
  const { read, home, log, archive } = fixture(t);
  const header = stamp("session_meta", time(0), { id: "hidden-id", creator_account_id: "private-account" });
  const [r, limits] = entry(3, 6).trim().split("\n");
  writeFileSync(log, header + entry(0, 3) + entry(1, 4) + r + "\n");
  const initial = await read();
  assert.equal(initial.quota[0].days[0].readings, 2);
  appendFileSync(log, limits + "\n");
  const after = await read();
  assert.equal(after.diagnostics.appended, 1);
  assert.equal(after.quota[0].days[0].readings, 3);
  copyFileSync(log, archive);
  assert.deepEqual((await read()).quota, after.quota);
  writeFileSync(archive, header + entry(2, 5));
  const corrected = (await read()).quota;
  assert.equal(corrected[0].days[0].readings, 4);
  assert.equal(corrected[0].estimates[0].samples, 2);
  assert.equal(corrected[0].estimates[0].tokensPerPercent, 1000);
  assert.deepEqual(await createReader(home)().then(s => s.quota), corrected);
  const dir = join(home, "cache", "codex-usage");
  for (const file of readdirSync(dir)) {
    const bytes = readFileSync(join(dir, file));
    for (const text of ["private-account", "hidden-id", "must-not-persist"]) assert.equal(bytes.includes(text), false);
  }
  unlinkSync(archive);
  assert.deepEqual((await read()).quota, after.quota);
  unlinkSync(log);
  assert.deepEqual((await read()).quota, []);
});

test("no snapshots, unavailable amounts, expired windows and distinct account histories", async t => {
  const { read, log, archive } = fixture(t);
  writeFileSync(log, entry(0, null) + entry(1, 120));
  assert.deepEqual((await read()).quota, []);
  const header = id => stamp("session_meta", time(0), { id, creator_account_id: id });
  writeFileSync(log, header("first") + entry(0, 100, { end: Math.floor(time(60) / 1000) }));
  writeFileSync(archive, header("second") + entry(1, 5) + entry(2, 6));
  const results = (await read()).quota;
  assert.equal(results.length, 2);
  assert.equal(results[0].remainingPercent, 94);
  assert.equal(results[1].expired, true);
  assert.equal(results[1].remainingPercent, null);
  assert.notEqual(results[0].accountIndex, results[1].accountIndex);
});

test("legacy snapshots and plan changes preserve history but discard obsolete conversions", async t => {
  const { log, read } = fixture(t);
  const legacy = [1, 2, 3].map((pct, i) => stamp("event_msg", time(i), {
    type: "token_count", info: { last_token_usage: { input_tokens: 800, cached_input_tokens: 400, output_tokens: 200 } },
    rate_limits: { plan_type: "pro", primary: { used_percent: pct, window_minutes: 10080, resets_at: reset } },
  }));
  writeFileSync(log, stamp("turn_context", time(0), { model: "old" }) + legacy.join(""));
  assert.equal((await read()).quota[0].estimates[0].tokensPerPercent, 1000);
  appendFileSync(log, entry(5, 0, { plan: "plus" }));
  const q = (await read()).quota[0];
  assert.equal(q.days[0].resets, 1);
  assert.equal(q.estimates.length, 1);
  assert.equal(q.estimates[0].name, "A");
  assert.equal(q.estimates[0].tokensPerPercent, null);
});
