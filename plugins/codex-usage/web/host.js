const embedded = window.parent !== window;
const refresh = $("#refresh");
const browser = $("#browser");
const pending = new Map();
let messageId = 1;
let displayMode;
let ready = false;
let lastRefresh = 0;

function notify(method, params) {
  window.parent.postMessage({ jsonrpc: "2.0", method, params }, "*");
}
function rpc(method, params) {
  return new Promise((resolve, reject) => {
    const id = messageId++;
    const timer = setTimeout(() => {
      pending.delete(id);
      reject(new Error("连接超时"));
    }, 30000);
    pending.set(id, message => {
      clearTimeout(timer);
      if (message.error) reject(new Error("宿主未能处理请求"));
      else resolve(message.result);
    });
    window.parent.postMessage({ jsonrpc: "2.0", id, method, params }, "*");
  });
}
function context(host) {
  if (!host) return;
  if (host.displayMode) displayMode = host.displayMode;
  for (const [side, value] of Object.entries(host.safeAreaInsets ?? {})) {
    if (["left", "right", "top", "bottom"].includes(side) && Number.isFinite(value)) {
      document.body.style.setProperty("--safe-" + side, value + "px");
    }
  }
}
function notice(text) {
  set("#notice", text);
  $("#notice").hidden = !text;
}
function render(data, initialDays) {
  if (!data?.days || !data.summary) throw new Error("未收到统计数据");
  if (!snapshot && [1, 7, 30].includes(initialDays)) days = initialDays;
  snapshot = data;
  byDate = new Map(snapshot.days.map(day => [day.date, day]));
  const { diagnostics, summary } = data;
  const warnings = [];
  if (!summary.totals.requests) warnings.push("还没有可统计的请求。请确认本机 Codex 保留了会话日志，然后刷新。");
  if (diagnostics.unreadable) warnings.push("无法读取 " + diagnostics.unreadable + " 项，统计可能不完整。");
  if (diagnostics.invalidLines) warnings.push("已跳过 " + diagnostics.invalidLines + " 条格式异常或尚未写完的记录。");
  if (diagnostics.temporary) warnings.push("本地索引暂不可写，本次使用临时缓存。");
  if (summary.totals.unknownCache) warnings.push("有 " + exact(summary.totals.unknownCache) + " 个输入 Token 缺少缓存信息，未计入命中或未命中。");
  notice(warnings.join(" "));
  $("#report").hidden = false;
  press("#range", days);
  renderOverview();
  renderCalendar();
  renderRange();
  renderQuota();
  renderRemaining();
  lastRefresh = Date.now();
  const updated = new Date(data.current?.checkedAt ?? data.generatedAt).toLocaleTimeString("zh-CN", { hour12: false });
  set("#scope", `本机全部项目 · 含归档 · ${compact(summary.sessionCount)} 个会话`);
  set("#status", updated + " 更新");
}
function useResult(result) {
  if (result?.isError) throw new Error("工具返回错误");
  const { snapshot: data, days: initialDays } = result?._meta ?? {};
  if (data?.loading) {
    if ([1, 7, 30].includes(initialDays)) days = initialDays;
    reload(true);
    return true;
  }
  if (data) {
    render(data, initialDays);
    return true;
  }
  return false;
}
async function call(name, args) {
  if (!ready && window.openai?.callTool) return window.openai.callTool(name, args);
  return rpc("tools/call", { name, arguments: args });
}
async function reload(poll = false) {
  if (refresh.disabled) return;
  refresh.disabled = true;
  set("#status", "正在读取本机记录…");
  try {
    for (;;) {
      let data;
      if (embedded) {
        const result = await call("refresh_usage_dashboard", { poll });
        data = result?.structuredContent;
      } else {
        const response = await fetch(poll ? "usage.json?poll=1" : "usage.json", {
          cache: "no-store", signal: AbortSignal.timeout(15000),
        });
        if (!response.ok) throw new Error("服务不可用");
        data = await response.json();
      }
      if (!data?.loading) {
        render(data);
        break;
      }
      const progress = data.readingLimits ? "正在查询账号额度…" :
        "正在后台汇总 · " + exact(data.files) + " 个文件 · " + Math.round(data.bytes / 1048576) + " MB";
      if (snapshot) set("#status", progress);
      else notice(progress);
      poll = true;
      await new Promise(resolve => setTimeout(resolve, 350));
    }
  } catch {
    if (snapshot) {
      snapshot.current = { status: "unavailable", windows: [] };
      renderRemaining();
    }
    set("#status", snapshot ? "刷新失败，保留上一次结果" : "读取失败");
    notice(embedded ? "无法连接统计工具。请重新打开插件，或在对话里请求浏览器链接。" :
      "无法连接本机统计服务。若链接已过期，请从 Codex 或命令行重新打开。");
  } finally {
    refresh.disabled = false;
  }
}
refresh.onclick = () => reload();

// A host may disable storage inside its sandbox. The controls still work for
// the current view even in that case.
function preference(name, value) {
  try {
    const key = "codex-usage-" + name;
    if (value !== undefined) localStorage.setItem(key, value);
    return localStorage.getItem(key);
  } catch { return null; }
}
const interval = $("#interval");
let timer;
function schedule() {
  clearInterval(timer);
  if (interval.value === "0") return;
  timer = setInterval(() => {
    if (!document.hidden && !refresh.disabled && (!embedded || ready || window.openai?.callTool)) reload();
  }, Number(interval.value) * 1000);
}
const savedInterval = options.get("refresh") ?? preference("interval");
if ([...interval.options].some(item => item.value === savedInterval)) interval.value = savedInterval;
interval.onchange = () => { preference("interval", interval.value); schedule(); };
schedule();
document.addEventListener("visibilitychange", () => {
  if (!document.hidden && snapshot && interval.value !== "0" &&
      Date.now() - lastRefresh >= Number(interval.value) * 1000) reload();
});

browser.onclick = async () => {
  browser.disabled = true;
  const link = $("#link");
  link.hidden = true;
  link.removeAttribute("href");
  try {
    const result = await call("open_usage_browser", { days, launch: true, refreshSeconds: Number(interval.value) });
    const { url, launched } = result?.structuredContent ?? {};
    if (!/^http:\/\/127\.0\.0\.1:\d+\/[0-9a-f]{48}\/(?:#(?:today|30)?&?refresh=\d+|#today|#30)?$/.test(url)) throw new Error("无效地址");
    link.href = url;
    link.textContent = url;
    link.hidden = Boolean(launched);
  } catch {
    if (link.getAttribute("href")) link.hidden = false;
    else notice("无法打开浏览器。可在对话里请求本机统计链接。");
  } finally {
    browser.disabled = false;
  }
};

async function connect() {
  browser.hidden = false;
  window.addEventListener("message", event => {
    if (event.source !== window.parent || event.data?.jsonrpc !== "2.0") return;
    const message = event.data;
    const callback = pending.get(message.id);
    if (callback && !message.method) {
      pending.delete(message.id);
      callback(message);
    } else if (message.method === "ui/notifications/tool-result") {
      try {
        if (!useResult(message.params) && !snapshot) reload();
      } catch {
        notice("无法加载用量，请刷新重试。");
      }
    } else if (message.method === "ui/notifications/host-context-changed") {
      context(message.params);
    } else if (message.method === "ui/resource-teardown") {
      window.parent.postMessage({ jsonrpc: "2.0", id: message.id, result: {} }, "*");
    }
  });
  new ResizeObserver(() => {
    if (ready && displayMode === "inline") notify("ui/notifications/size-changed", { height: document.body.scrollHeight });
  }).observe(document.body);
  try {
    const init = await rpc("ui/initialize", {
      protocolVersion: "2026-01-26", appInfo: { name: "codex-usage", version: "0.5.1" },
      appCapabilities: { availableDisplayModes: ["fullscreen", "inline"] },
    });
    context(init.hostContext);
    ready = true;
    notify("ui/notifications/initialized", {});
    setTimeout(() => { if (!snapshot) reload(); }, 1200);
  } catch {
    if (!snapshot && !window.openai?.callTool) notice("无法连接 Codex。请重新打开面板或在对话中请求浏览器链接。");
  }
}

if (embedded) {
  connect();
  if (window.openai?.toolResponseMetadata?.snapshot) useResult({ _meta: window.openai.toolResponseMetadata });
  else if (window.openai?.callTool) setTimeout(() => { if (!snapshot && !ready) reload(); }, 700);
} else {
  reload();
}
