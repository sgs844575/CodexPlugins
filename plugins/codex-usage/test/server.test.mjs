import { test } from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { createInterface } from "node:readline";
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

test("stdio discovery, view, refresh, read-only browser and path rejection", { timeout: 15000 }, async t => {
  const home = mkdtempSync(join(tmpdir(), "codex-usage-rpc-"));
  const server = spawn(process.execPath, [fileURLToPath(new URL("../server.mjs", import.meta.url))], {
    env: { ...process.env, CODEX_HOME: home, CODEX_USAGE_OFFLINE: "1" }, windowsHide: true,
  });
  const lines = createInterface({ input: server.stdout, crlfDelay: Infinity })[Symbol.asyncIterator]();
  const exit = once(server, "exit");
  t.after(async () => {
    server.stdin.end();
    await exit;
    rmSync(home, { recursive: true, force: true });
  });
  let id = 0;
  async function request(method, params = {}) {
    server.stdin.write(JSON.stringify({ jsonrpc: "2.0", id: ++id, method, params }) + "\n");
    const reply = JSON.parse((await lines.next()).value);
    assert.equal(reply.id, id);
    assert.equal(reply.error, undefined);
    return reply.result;
  }
  const call = (name, args = {}) => request("tools/call", { name, arguments: args });
  const init = await request("initialize", { protocolVersion: "2025-11-25", capabilities: {} });
  assert.equal(init.serverInfo.name, "codex-usage");
  server.stdin.write('{"jsonrpc":"2.0","method":"notifications/initialized"}\n');
  const { tools } = await request("tools/list");
  const view = tools.find(tool => tool.name === "show_usage_dashboard");
  assert.equal(view._meta["openai/ui"].entrypoints[0].type, "global");
  const { resources } = await request("resources/list");
  assert.equal(resources[0].uri, view._meta.ui.resourceUri);
  const { contents } = await request("resources/read", { uri: resources[0].uri });
  assert.equal(contents[0].mimeType, "text/html;profile=mcp-app");
  assert.match(contents[0].text, /ui\/initialize/);
  assert.match(contents[0].text, /缓存命中率/);
  assert.match(contents[0].text, /<section class="card quota"[\s\S]*?<section class="card remaining"[\s\S]*?<section class="card details"/);
  assert.match(contents[0].text, /id="quota-range"[^>]*>\s*<button data-value="1"[^>]*>今日/);
  assert.doesNotMatch(contents[0].text, /quota-date|quotaDate|<input[^>]+type="date"/);
  assert.match(contents[0].text, /id="remaining-model"/);
  assert.match(contents[0].text, /data-value="1"[^>]*>今日/);
  assert.match(contents[0].text, /option value="10" selected>每 10 秒/);
  assert.doesNotMatch(contents[0].text, /经典视图|id="mode"|isMonitor\(/);
  assert.deepEqual(view.inputSchema.properties.days.enum, [1, 7, 30]);
  assert.ok((await call("get_usage_stats", { days: 1.5 })).isError);
  assert.ok((await call("open_usage_browser", { path: "../" })).isError);
  assert.ok((await call("open_usage_browser", { refreshSeconds: 5 })).isError);
  assert.ok((await call("open_usage_browser", { launch: "yes" })).isError);
  assert.equal((await call("get_usage_stats")).structuredContent.totals.total, 0);
  assert.deepEqual((await call("get_quota_stats")).structuredContent.windows, []);
  assert.ok(tools.some(tool => tool.name === "get_remaining_tokens"));
  assert.ok((await call("get_remaining_tokens", { days: 4 })).isError);
  assert.ok((await call("get_remaining_tokens", { percent: 50 })).isError);
  const offline = (await call("get_remaining_tokens", { days: 7 })).structuredContent;
  assert.equal(offline.status, "offline");
  assert.deepEqual(offline.windows, []);
  assert.ok((await call("get_quota_stats", { percent: 15 })).isError);
  assert.ok((await call("get_quota_stats", { date: "2025-02-31" })).isError);
  assert.ok((await call("get_quota_stats", { days: 30, date: "2026-12-20" })).isError);

  mkdirSync(join(home, "sessions"));
  writeFileSync(join(home, "sessions", "rollout.jsonl"), JSON.stringify({
    type: "token_usage_record", timestamp: new Date().toISOString(),
    payload: { response_id: "internal-only", model: "test", usage: { input_tokens: 900, cached_input_tokens: 800, output_tokens: 100 } },
  }));
  const result = await call("show_usage_dashboard", { days: 30 });
  assert.equal(result._meta.days, 30);
  assert.equal(result._meta.snapshot.summary.totals.total, 1000);
  assert.ok(!JSON.stringify(result).includes("internal-only"));
  const refreshed = (await call("refresh_usage_dashboard")).structuredContent;
  assert.equal(refreshed.days[0].cached, 800);
  const daily = (await call("get_usage_stats", { days: 0, groupBy: "day" })).structuredContent;
  assert.equal(daily.rows.length, 1);
  assert.equal(daily.rows[0].uncached, 100);
  assert.equal(daily.rows[0].models, undefined);
  const today = await call("show_usage_dashboard", { days: 1 });
  assert.equal(today._meta.days, 1);
  assert.equal(today._meta.snapshot.hours[0].models[0].cached, 800);
  const hours = (await call("get_usage_stats", { groupBy: "hour" })).structuredContent;
  assert.equal(hours.rows.length, 1);
  assert.equal(hours.rows[0].total, 1000);
  assert.equal(hours.rows[0].models, undefined);
  assert.ok((await call("get_usage_stats", { days: 7, groupBy: "hour_model" })).isError);

  const { url } = (await call("open_usage_browser")).structuredContent;
  assert.equal((await call("open_usage_browser", { days: 1 })).structuredContent.url, url + "#today");
  assert.deepEqual((await call("open_usage_browser", { days: 1, refreshSeconds: 10 })).structuredContent,
    { url: url + "#today&refresh=10", launched: false });
  assert.match(url, /^http:\/\/127\.0\.0\.1:\d+\/[a-f0-9]{48}\/$/);
  const html = await fetch(url);
  assert.equal(html.headers.get("cache-control"), "no-store");
  assert.equal(await html.text(), contents[0].text);
  const data = await (await fetch(url + "usage.json")).json();
  assert.deepEqual(data.summary, refreshed.summary);
  assert.equal((await fetch(new URL("/usage.json", url))).status, 404);
  assert.equal((await fetch(url + "usage.json", { method: "POST" })).status, 404);
  assert.equal((await fetch(url + "sessions/rollout.jsonl")).status, 404);

  const time = new Date();
  time.setHours(0, 0, 0, 0);
  const log = [1, 2, 3].flatMap((used, i) => [
    { type: "token_usage_record", timestamp: new Date(+time + i * 10).toISOString(),
      payload: { model: "demo", response_id: "unique-" + i,
        usage: { input_tokens: 800, cached_input_tokens: 600, output_tokens: 200 } } },
    { type: "event_msg", timestamp: new Date(+time + i * 10 + 1).toISOString(), payload: {
      type: "token_count", rate_limits: { primary: { used_percent: used, window_minutes: 300 } },
    } },
  ]);
  writeFileSync(join(home, "sessions", "limits.jsonl"), log.map(item => JSON.stringify(item)).join("\n"));
  const quota = (await call("get_quota_stats", { days: 1, model: "demo", percent: 50 })).structuredContent.windows[0];
  assert.equal(quota.latest.remainingPercent, 97);
  assert.equal(quota.points, 2);
  assert.equal(quota.estimates[0].totalTokens, 50000);
  assert.equal(quota.estimates[0].cachedTokens, 30000);
  assert.equal(quota.rows.length, 1);
  assert.equal(quota.rows[0].hour, 0);
  const yesterday = new Date(time);
  yesterday.setDate(time.getDate() - 1);
  const selected = [yesterday.getFullYear(), yesterday.getMonth() + 1, yesterday.getDate()]
    .map(value => String(value).padStart(2, "0")).join("-");
  const past = (await call("get_quota_stats", { date: selected, model: "demo" })).structuredContent.windows[0];
  assert.deepEqual(past.estimates, []);
  assert.equal(past.latest.weekEstimates, undefined);
  const week = (await call("get_quota_stats", { days: 7, percent: 10 })).structuredContent.windows[0];
  assert.equal(week.estimates[0].totalTokens, 10000);
  assert.equal(week.estimates[0].hitRate, .75);
  assert.equal(week.rows[0].estimates, undefined);
  const page = await (await fetch(url + "usage.json")).json();
  assert.equal(page.quota[0].estimates[0].tokensPerPercent, 1000);
  assert.equal(page.current.status, "offline");
  assert.equal(page.current.windows.length, 0);
  assert.equal((await call("get_remaining_tokens", { model: "demo" })).structuredContent.windows.length, 0);
});
