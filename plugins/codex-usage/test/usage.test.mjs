import { test } from "node:test";
import assert from "node:assert/strict";
import { appendFileSync, copyFileSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, unlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { compact, counters, selectRange, shiftDate, trendSeries, weekCells } from "../metrics.mjs";
import { createReader } from "../usage.mjs";

function fixture(t) {
  const home = mkdtempSync(join(tmpdir(), "usage-test-"));
  t.after(() => rmSync(home, { recursive: true, force: true }));
  mkdirSync(join(home, "sessions", "2026"), { recursive: true });
  mkdirSync(join(home, "archived_sessions"));
  const log = join(home, "sessions", "2026", "part1.jsonl");
  const archive = join(home, "archived_sessions", "part2.jsonl");
  return { home, log, archive, read: createReader(home) };
}

const now = new Date();
const date = offset => new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset, 0, 0, 0).toISOString();
const line = (type, payload, offset = 0) => JSON.stringify({ timestamp: date(offset), type, payload }) + "\n";
const usage = (input = 100, cached = 60, output = 10) => ({
  total_tokens: input + output, input_tokens: input, cached_input_tokens: cached, output_tokens: output,
  reasoning_output_tokens: 5, cache_write_input_tokens: 2,
});
const record = (id, offset = 0, model = "A", value = usage()) => line("token_usage_record", {
  response_id: id, turn_id: id, usage: value, model,
}, offset);
const tokenCount = (total, last) => line("event_msg", {
  type: "token_count", info: { total_token_usage: total, last_token_usage: last },
});

test("formats decimal units without trailing zeroes and promotes rounded boundaries", () => {
  assert.deepEqual([0, 999, 1000, 1234, 999999, 1234567, 3e9, 4.25e12, 1e15].map(compact),
    ["0", "999", "1K", "1.23K", "1M", "1.23M", "3B", "4.25T", "1P"]);
  assert.equal(shiftDate("2024-03-01", -1), "2024-02-29");
});

test("weekly columns retain inactive and future days and aggregate only this week", () => {
  const day = total => ({ ...counters(), total, requests: 1 });
  const dates = new Map([["2026-12-20", day(10)], ["2026-12-21", day(2000)],
    ["2026-12-23", day(500)], ["2026-12-26", day(8000)]]);
  const week = weekCells("2026-12-21", "2026-12-24", dates);
  assert.equal(week.cells.length, 7);
  assert.equal(week.activeDays, 2);
  assert.equal(week.end, "2026-12-24");
  assert.equal(compact(week.data.total), "2.5K");
  assert.equal(week.cells[1].day, undefined);
  assert.deepEqual(week.cells.map(c => c.future), [false, false, false, false, true, true, true]);
});

test("modern and archived rollouts, forks, repeated snapshots and per-model weighted hits", async t => {
  const { log, archive, read } = fixture(t);
  writeFileSync(log, line("session_meta", { id: "same" }, -1) +
    line("event_msg", { type: "task_started", turn_id: "a" }, -1) +
    record("a", -1) + tokenCount(usage()) + record("a", -1) +
    line("event_msg", { type: "task_complete", duration_ms: 60123 }, -1) +
    line("token_usage_record", { usage: usage(), thread_id: "parent", response_id: "copy" }));
  writeFileSync(archive, line("session_meta", { id: "same" }) + record("b", 0, "B", usage(400, 200, 20)));
  const result = await read();
  const { summary } = result;
  assert.equal(summary.sessionCount, 1);
  assert.equal(summary.currentStreak, 2);
  assert.equal(summary.longestChatMs, 60123);
  assert.deepEqual(summary.peak, { date: result.today, total: 420 });
  assert.deepEqual(summary.totals, {
    total: 530, input: 500, output: 30, cached: 260, uncached: 240, hitRate: .52,
    reasoning: 10, cacheWrite: 4, unknownCache: 0, requests: 2,
  });
  assert.equal(selectRange(result, 1).totals.total, 420);
  assert.deepEqual(selectRange(result, 7).models.map(m => m.name), ["B", "A"]);
});

test("legacy cumulative deltas, repeated limits, resets and missing cache coverage", async t => {
  const { log, read } = fixture(t);
  writeFileSync(log, line("turn_context", { model: "old" }) +
    tokenCount(usage()) + tokenCount(usage()) + tokenCount(usage(200, 100, 50)) +
    tokenCount(usage(80, 20, 10), usage(80, 20, 10)) +
    tokenCount(null, { input_tokens: 30, output_tokens: 6 }));
  const { days, summary } = await read();
  assert.equal(days[0].models[0].name, "old");
  assert.equal(summary.totals.requests, 4);
  assert.equal(summary.totals.total, 376);
  assert.equal(summary.totals.cached, 120);
  assert.equal(summary.totals.uncached, 160);
  assert.equal(summary.totals.unknownCache, 30);
  assert.equal(summary.totals.hitRate, null);
});

test("calendar boundaries, streaks, and bounded view history", async t => {
  const { log, read } = fixture(t);
  writeFileSync(log, [-400, -30, -29, -28, -7, -6].map(day => record("d" + day, day)).join(""));
  const data = await read();
  assert.equal(data.summary.currentStreak, 0);
  assert.equal(data.summary.longestStreak, 3);
  assert.equal(selectRange(data, 7).totals.requests, 1);
  assert.equal(selectRange(data, 30).totals.requests, 4);
  assert.equal(selectRange(data, 0).totals.requests, 6);
  const view = await read.view(true);
  assert.equal(view.days.length, 5);
  assert.deepEqual(view.days[0].models, []);
  assert.equal(view.summary.totals.requests, 6);
});

test("legacy fields disappearing or resetting cannot re-add cumulative totals", async t => {
  const { log, read } = fixture(t);
  writeFileSync(log, tokenCount(usage(100, 75, 10)) +
    tokenCount({ input_tokens: 180, output_tokens: 20, total_tokens: 200 }) +
    tokenCount(usage(205, 100, 30), usage(25, 15, 10)));
  const { summary } = await read();
  assert.equal(summary.totals.total, 235);
  assert.equal(summary.totals.input, 205);
  assert.equal(summary.totals.output, 30);
  assert.equal(summary.totals.unknownCache, 80);
  assert.equal(summary.totals.cached, 90);
  assert.equal(summary.totals.uncached, 35);
  assert.equal(summary.totals.hitRate, null);
});

test("hourly totals use local time and survive duplicate, incremental and archived records", async t => {
  const { log, archive, read } = fixture(t);
  const timed = (id, hour, model, value) => {
    const stamp = new Date(now.getFullYear(), now.getMonth(), now.getDate(), hour, 25);
    return record(id, 0, model, value).replace(date(0), stamp.toISOString());
  };
  const early = timed("a", 0, "one", usage(200, 50, 10));
  writeFileSync(log, timed("prior", -1, "yesterday", usage()) + early + early);
  writeFileSync(archive, timed("b", 3, "two", usage(800, 400, 20)));
  const first = await read();
  assert.deepEqual(first.hours.map(row => [row.hour, row.total]), [[0, 210], [3, 820]]);
  appendFileSync(log, timed("c", 3, "two", usage(200, 200, 5)) + timed("d", 3, "one", usage(100, 50, 10)));
  const data = await read();
  assert.equal(data.diagnostics.appended, 1);
  assert.equal(data.hours[1].models.find(m => m.name === "two").hitRate, .6);
  const day = selectRange(data, 1);
  const hourlyTotal = Object.keys(counters()).filter(k => k !== "hitRate");
  for (const key of hourlyTotal) {
    assert.equal(data.hours.reduce((sum, row) => sum + row[key], 0), day.totals[key], key);
  }
  const atFour = { ...data, currentHour: 4 };
  const { keys, series } = trendSeries(atFour, day, 1, "total");
  assert.equal(keys.length, 24);
  assert.deepEqual(series.find(m => m.name === "one").values, [210, 0, 0, 110, 0]);
  assert.deepEqual(trendSeries(atFour, day, 1, "hitRate").series.find(m => m.name === "two").values,
    [null, null, null, .6, null]);
  assert.equal(trendSeries({ ...data, currentHour: 0 }, day, 1, "total").series[0].values.length, 1);
  for (const n of [7, 30]) {
    const daily = trendSeries(data, selectRange(data, n), n, "total");
    assert.equal(daily.keys.length, n);
    assert.equal(daily.keys.at(-1), data.today);
    assert.equal(daily.series.find(m => m.name === "two").values.at(-1), 1025);
  }
  unlinkSync(archive);
  const rebuilt = await read();
  assert.equal(rebuilt.hours[1].total, 315);
  assert.equal(rebuilt.hours[1].models.length, 2);
});

test("streaming, incomplete tails, cache reuse across processes, truncation and archive moves", async t => {
  const { log, archive, home, read } = fixture(t);
  const privateText = "do-not-store-this-secret";
  const huge = line("response_item", { content: privateText + "x".repeat(10 * 1024 * 1024) });
  const second = record("b");
  writeFileSync(log, line("session_meta", { id: "session-" + privateText }) + huge + record("a") + second.slice(0, 24));
  const first = read();
  assert.equal(first, read());
  assert.equal((await first).summary.totals.requests, 1);
  const reused = await createReader(home)();
  assert.equal(reused.diagnostics.reused, 1);
  assert.equal(reused.diagnostics.bytes, 0);
  appendFileSync(log, second.slice(24));
  const more = await read();
  assert.equal(more.diagnostics.appended, 1);
  assert.equal(more.diagnostics.bytes, Buffer.byteLength(second));
  assert.equal(more.summary.totals.requests, 2);
  copyFileSync(log, archive);
  assert.equal((await read()).summary.totals.requests, 2);
  unlinkSync(log);
  assert.equal((await read()).summary.totals.requests, 2);
  writeFileSync(archive, "bad json\n" + record("d"));
  const changed = await read();
  assert.equal(changed.diagnostics.invalidLines, 1);
  assert.equal(changed.summary.totals.requests, 1);
  const cache = join(home, "cache", "codex-usage");
  for (const file of readdirSync(cache)) assert.equal(readFileSync(join(cache, file)).includes(privateText), false);
  unlinkSync(archive);
  assert.equal((await read()).summary.totals.total, 0);
});

test("growth after a rewrite must not be mistaken for an append", async t => {
  const { log, read } = fixture(t);
  writeFileSync(log, record("a"));
  await read();
  writeFileSync(log, record("b", 0, "B") + record("c", 0, "C"));
  const result = await read();
  assert.equal(result.diagnostics.appended, 0);
  assert.equal(result.summary.totals.requests, 2);
  assert.deepEqual(result.days[0].models.map(m => m.name).sort(), ["B", "C"]);
});

test("refreshing after midnight selects the new day without carrying the prior hours", () => {
  const data = {
    today: "2027-01-01", currentHour: 0, hours: [],
    days: [{ date: "2026-12-31", ...counters(), total: 500, models: [{ ...counters(), name: "prior", total: 500 }] }],
  };
  const midnight = selectRange(data, 1);
  assert.equal(midnight.totals.total, 0);
  assert.deepEqual(trendSeries(data, midnight, 1, "total").series, []);
  const week = selectRange(data, 7);
  assert.equal(week.totals.total, 500);
  assert.deepEqual(trendSeries(data, week, 7, "total").series[0].values, [0, 0, 0, 0, 0, 500, 0]);
});
