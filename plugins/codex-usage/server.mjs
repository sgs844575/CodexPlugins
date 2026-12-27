import { createInterface } from "node:readline";
import { readFile } from "node:fs/promises";
import { dashboard, launchBrowser, serve } from "./browser.mjs";
import { compact, convertQuota, quotaPercents, quotaRange, remainingForecast, selectRange, shiftDate } from "./metrics.mjs";
import { createReader } from "./usage.mjs";
import { createLimitsClient } from "./limits.mjs";

const { name, version } = JSON.parse(await readFile(new URL("./plugin.json", import.meta.url)));
const serverInfo = { name, version, title: "Codex 使用统计" };
const resource = {
  uri: `ui://codex-usage/dashboard-${version}.html`,
  name: "Codex 使用统计",
  mimeType: "text/html;profile=mcp-app",
  _meta: {
    ui: { prefersBorder: false, csp: { connectDomains: [], resourceDomains: [] } },
    "openai/ui": { availableDisplayModes: ["fullscreen", "inline"], preferredDisplayMode: "fullscreen" },
  },
};
const capabilities = {
  tools: {}, resources: {},
  extensions: { "io.modelcontextprotocol/ui": { mimeTypes: [resource.mimeType] } },
};
const schema = properties => ({ type: "object", properties, additionalProperties: false });
const annotations = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false };
const groups = ["model", "day", "day_model", "hour", "hour_model"];
const dashboardDays = [1, 7, 30];
const refreshOptions = [0, 10, 30, 60, 300];
const tools = [
  {
    name: "show_usage_dashboard", title: serverInfo.title,
    description: "显示本机全部项目和归档的 Codex 统计大屏，使用已登录的 Codex CLI 读取实时额度。今日按小时显示，近 7 日和近 30 日按天显示。",
    inputSchema: schema({ days: { type: "integer", enum: dashboardDays, default: 7 } }),
    annotations: { ...annotations, openWorldHint: true },
    _meta: {
      ui: { resourceUri: resource.uri, visibility: ["model", "app"] },
      "openai/ui": { entrypoints: [{ type: "global" }, { type: "thread" }] },
      "openai/outputTemplate": resource.uri,
    },
  },
  {
    name: "refresh_usage_dashboard", title: "刷新统计面板",
    description: "供面板刷新本机统计与账号实时额度，或查询后台索引进度。",
    inputSchema: schema({ poll: { type: "boolean" } }),
    annotations: { ...annotations, openWorldHint: true },
    _meta: { ui: { visibility: ["app"] } },
  },
  {
    name: "get_remaining_tokens", title: "估算当前剩余额度可用的 Token",
    description: "通过已登录的 Codex CLI 读取账号实时额度，按匹配窗口、所选模型和时段命中率估算可用 Token。days 为 1（今日）、7 或 30。不同窗口分开报告，估算不可相加。",
    inputSchema: schema({
      days: { type: "integer", enum: dashboardDays, default: 7 },
      model: { type: "string", description: "模型名。省略时列出匹配的全部模型。" },
    }),
    annotations: { ...annotations, openWorldHint: true },
  },
  {
    name: "get_quota_stats", title: "查询套餐额度变化",
    description: "按窗口查询今日、近 7 天或近 30 天的套餐额度变化，也可指定单日。points 为观测消耗的百分点。指定 model 和 percent 可按所选时段内该模型的缓存命中率和单模型样本估算可用 Token，含缓存，样本不足为 null。",
    inputSchema: schema({
      days: { type: "integer", enum: dashboardDays, default: 7 },
      date: { type: "string", description: "指定最近 30 天内的某个本机日期 YYYY-MM-DD，仅用于单日查询。" },
      percent: { type: "integer", enum: quotaPercents, default: 1 },
      model: { type: "string", description: "模型名称。不填则返回全部有额度快照的模型。" },
    }),
    annotations,
  },
  {
    name: "get_usage_stats", title: "查询 Codex 用量",
    description: "查询本机 Codex 用量。days 含今天，0 表示全部。按小时分组 hour 或 hour_model 仅限今天（days=1），hour 为本地小时 0 至 23。hitRate 是 0 到 1 的输入缓存命中率，分母为零或命中量不明时为 null。",
    inputSchema: schema({
      days: { type: "integer", minimum: 0, maximum: 3660, default: 7 },
      groupBy: { type: "string", enum: groups, default: "model" },
    }),
    annotations,
  },
  {
    name: "open_usage_browser", title: "在浏览器查看用量",
    description: "生成本机临时只读统计链接。用户明确要求在默认浏览器打开时传 launch=true。可传 refreshSeconds 设置刷新间隔，0 表示手动。空闲 30 分钟后关闭。",
    inputSchema: schema({
      days: { type: "integer", enum: dashboardDays, default: 7 },
      launch: { type: "boolean", default: false },
      refreshSeconds: { type: "integer", enum: refreshOptions },
    }),
    annotations: { ...annotations, readOnlyHint: false, idempotentHint: false },
  },
];

const limits = createLimitsClient();
const readUsage = createReader(undefined, limits.read);
let browser;
async function browserURL() {
  if (!(await browser)?.server.listening) browser = serve(readUsage).catch(error => {
    browser = undefined;
    throw error;
  });
  const page = await browser;
  page.touch();
  return page.url;
}

const content = text => [{ type: "text", text }];
const fail = text => ({ isError: true, content: content(text) });

async function callTool({ name, arguments: args = {} }) {
  const tool = tools.find(tool => tool.name === name);
  if (!tool || !args || Array.isArray(args) || typeof args !== "object" ||
      Object.keys(args).some(key => !Object.hasOwn(tool.inputSchema.properties, key))) {
    return fail("工具名或参数无效。");
  }
  if (name === "open_usage_browser") {
    const { days = 7, launch = false, refreshSeconds } = args;
    if (!dashboardDays.includes(days)) return fail("请选择今日、近 7 日或近 30 日。");
    if (typeof launch !== "boolean" || (refreshSeconds !== undefined && !refreshOptions.includes(refreshSeconds))) {
      return fail("浏览器启动参数或刷新间隔无效。");
    }
    const parts = [];
    if (days !== 7) parts.push(days === 1 ? "today" : "30");
    if (refreshSeconds !== undefined) parts.push("refresh=" + refreshSeconds);
    const url = await browserURL() + (parts.length ? "#" + parts.join("&") : "");
    const launched = launch && await launchBrowser(url);
    return { content: content("本机统计面板 " + url), structuredContent: { url, launched } };
  }
  if (name === "refresh_usage_dashboard") {
    const data = await readUsage.view(args.poll === true);
    return { content: content(data.loading ? "正在汇总本机记录" : "统计已刷新"), structuredContent: data };
  }
  if (name === "get_remaining_tokens") {
    const { days = 7, model } = args;
    if (!dashboardDays.includes(days) || (model !== undefined && (typeof model !== "string" || !model.trim()))) {
      return fail("请选择今日、近 7 天或近 30 天，并使用有效的模型名称。");
    }
    const snapshot = await readUsage.current();
    const { status, checkedAt, windows } = snapshot.current;
    const result = windows.map(balance => {
      const { historyIndex, ...limit } = balance;
      const history = snapshot.quota[historyIndex];
      const names = model ? [model] : history?.estimates.map(m => m.name) ?? [];
      return {
        ...limit, matched: Boolean(history),
        estimates: names.map(name => remainingForecast(snapshot, balance, days, name)),
      };
    });
    const message = status === "live" ? "已读取账号额度。预计 Token 含缓存输入，不同额度窗口的结果不可相加。" :
      "暂时无法读取实时额度，未用历史快照推算当前余额。";
    return { content: content(message), structuredContent: {
      status, checkedAt: checkedAt ?? null, start: shiftDate(snapshot.today, 1 - days), end: snapshot.today,
      windows: result, diagnostics: snapshot.diagnostics,
    } };
  }
  if (name === "get_quota_stats") {
    const { days = args.date ? 1 : 7, date } = args;
    const { percent = 1, model } = args;
    if (!quotaPercents.includes(percent) || (model !== undefined && typeof model !== "string")) {
      return fail("请指定模型名称，并选择 1% 或 10% 至 100% 的整十档位。");
    }
    if (!dashboardDays.includes(days) || (date !== undefined && (days !== 1 ||
        typeof date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
        !Number.isFinite(Date.parse(date)) || shiftDate(date, 0) !== date))) {
      return fail("请选择单日、近 7 天或近 30 天。指定日期时请使用 YYYY-MM-DD。");
    }
    const snapshot = await readUsage();
    if (date && (date > snapshot.today || date < shiftDate(snapshot.today, -29))) {
      return fail("只能选择最近 30 天内的日期。");
    }
    const windows = snapshot.quota.map(window => {
      const { days: history, estimates: all, weekEstimates, ...latest } = window;
      const { estimates, ...period } = quotaRange(window, date ?? snapshot.today, days);
      return {
        latest, ...period,
        estimates: estimates.filter(m => !model || m.name === model).map(m => convertQuota(m, percent)),
      };
    });
    const text = windows.length ? "额度来自本机快照，按窗口分别统计。模型估算含缓存输入，受任务和其他设备用量影响。" :
      "最近 30 天没有可用的套餐额度快照。";
    return { content: content(text), structuredContent: {
      windows, generatedAt: snapshot.generatedAt, diagnostics: snapshot.diagnostics,
    } };
  }
  const { groupBy = "model" } = args;
  const hourly = groupBy === "hour" || groupBy === "hour_model";
  const { days = hourly ? 1 : 7 } = args;
  const show = name === "show_usage_dashboard";
  if (hourly && days !== 1) return fail("按小时查询仅支持今日，请将 days 设为 1。");
  if (!Number.isInteger(days) || days < 0 || days > 3660 || (show && !dashboardDays.includes(days)) || !groups.includes(groupBy)) {
    return fail("请选择有效的统计天数和分组方式。");
  }
  const snapshot = show ? await readUsage.view() : await readUsage();
  if (snapshot.loading) {
    return { content: content("正在后台汇总本机记录，进度和结果会显示在统计面板。"), _meta: { snapshot, days } };
  }
  const { start, end, totals, models, rows } = selectRange(snapshot, days);
  const periods = hourly ? snapshot.hours : rows;
  const grouped = groupBy === "model" ? models :
    groupBy.endsWith("_model") ? periods : periods.map(({ models, ...period }) => period);
  const structuredContent = {
    start, end, totals, groupBy, rows: grouped, allTime: snapshot.summary,
    generatedAt: snapshot.generatedAt, diagnostics: snapshot.diagnostics,
  };
  const rate = totals.hitRate == null ? "暂无" : (100 * totals.hitRate).toFixed(2) + "%";
  const summary = `${start} 至 ${end} 共 ${compact(totals.total)} Token，输入 ${compact(totals.input)}，缓存命中 ${compact(totals.cached)}，未命中 ${compact(totals.uncached)}，命中率 ${rate}，输出 ${compact(totals.output)}，其中推理 ${compact(totals.reasoning)}，缓存写入 ${compact(totals.cacheWrite)}。`;
  return {
    content: content(summary), structuredContent,
    ...(show ? { _meta: { snapshot, days } } : {}),
  };
}

async function handle(method, params = {}) {
  switch (method) {
    case "initialize": {
      const versions = ["2025-11-25", "2025-06-18", "2025-03-26", "2024-11-05"];
      const protocolVersion = versions.includes(params.protocolVersion) ? params.protocolVersion : versions[0];
      return { protocolVersion, capabilities, serverInfo };
    }
    case "server/discover":
      return { supportedVersions: ["2026-07-28"], capabilities, ttlMs: 0, cacheScope: "private" };
    case "ping": return {};
    case "tools/list": return { tools };
    case "resources/list": return { resources: [resource] };
    case "resources/templates/list": return { resourceTemplates: [] };
    case "resources/read":
      if (params.uri !== resource.uri) throw { code: -32002, message: "未找到资源。" };
      return { contents: [{ ...resource, text: await dashboard() }] };
    case "tools/call": return callTool(params);
    default: throw { code: -32601, message: "Method not found" };
  }
}

async function stdio() {
  const lines = createInterface({ input: process.stdin, crlfDelay: Infinity });
  for await (const line of lines) {
    let request;
    try {
      request = JSON.parse(line);
      if (!request || !request.method || request.jsonrpc !== "2.0") throw { code: -32600, message: "Invalid request" };
      if (request.id === undefined) continue;
      const result = await handle(request.method, request.params);
      if (request.method === "server/discover" || request.params?._meta?.["io.modelcontextprotocol/protocolVersion"] === "2026-07-28") {
        result.resultType = "complete";
        result._meta = { ...result._meta, "io.modelcontextprotocol/serverInfo": serverInfo };
      }
      console.log(JSON.stringify({ jsonrpc: "2.0", id: request.id, result }));
    } catch (e) {
      const error = Number.isInteger(e.code) ? { code: e.code, message: e.message } :
        request === undefined ? { code: -32700, message: "Parse error" } : { code: -32603, message: "无法读取本机数据或打开面板。" };
      console.log(JSON.stringify({ jsonrpc: "2.0", id: request?.id ?? null, error }));
    }
  }
  limits.close();
  (await browser)?.server.close();
}

if (process.argv.includes("--serve") || process.argv.includes("--browser")) {
  const url = await browserURL();
  (await browser).server.once("close", limits.close);
  console.log(url);
  if (process.argv.includes("--browser") && !await launchBrowser(url)) console.error("请复制上方链接到本机浏览器。");
} else {
  await stdio();
}
