import { spawn } from "node:child_process";
import { homedir } from "node:os";
import { createInterface } from "node:readline";
import { fingerprint } from "./parser.mjs";

function startServer() {
  return spawn("codex", ["app-server", "--stdio"], {
    cwd: homedir(), windowsHide: true, stdio: ["pipe", "pipe", "ignore"],
  });
}

// Only ask the user's installed CLI for its account limits. The CLI handles
// authentication. No credentials, session content or project paths are sent.
export function createLimitsClient({ start = startServer, timeout = 6000, idle = 60000,
  offline = process.env.CODEX_USAGE_OFFLINE === "1" } = {}) {
  let connection, pending, idleTimer, nextId = 1;

  function close() {
    clearTimeout(idleTimer);
    connection?.close();
  }

  function connect() {
    const child = start();
    const lines = createInterface({ input: child.stdout, crlfDelay: Infinity });
    let active, closed = false;
    function shutdown() {
      if (closed) return;
      closed = true;
      if (connection === client) connection = undefined;
      if (active) {
        clearTimeout(active.timer);
        active.reject(new Error("Codex CLI unavailable"));
        active = null;
      }
      lines.close();
      child.stdin.end();
      if (child.exitCode == null && child.pid) {
        const killTimer = setTimeout(() => child.kill(), 1000);
        killTimer.unref();
        child.once("exit", () => clearTimeout(killTimer));
      }
    }
    function send(data) {
      child.stdin.write(JSON.stringify(data) + "\n");
    }
    function request(method, params) {
      return new Promise((resolve, reject) => {
        if (closed) return reject(new Error("Codex CLI closed"));
        const id = nextId++;
        active = { id, resolve, reject, timer: setTimeout(shutdown, timeout) };
        send({ id, method, params });
      });
    }
    const client = { close: shutdown, request, initialized: () => send({ method: "initialized", params: {} }) };
    child.once("error", shutdown);
    child.once("exit", shutdown);
    child.stdin.on("error", shutdown);
    lines.on("error", shutdown);
    lines.on("line", line => {
      if (!active) return;
      let message;
      try { message = JSON.parse(line); } catch { return; }
      if (message.id !== active.id || message.method) return;
      const done = active;
      active = null;
      clearTimeout(done.timer);
      if (message.error || !message.result) done.reject(new Error("Codex request failed"));
      else done.resolve(message.result);
    });
    return client;
  }

  async function fetchLimits() {
    if (offline) return { status: "offline", windows: [] };
    clearTimeout(idleTimer);
    try {
      if (!connection) {
        const client = connection = connect();
        await client.request("initialize", {
          clientInfo: { name: "codex-usage", title: "Codex Usage", version: "0.5.1" },
          capabilities: { experimentalApi: false, requestAttestation: false },
        });
        client.initialized();
      }
      const result = await connection.request("account/rateLimits/read", null);
      idleTimer = setTimeout(close, idle);
      idleTimer.unref();
      return normalizeLimits(result);
    } catch {
      close();
      return { status: "unavailable", windows: [] };
    }
  }

  function read() {
    return pending ??= fetchLimits().finally(() => { pending = undefined; });
  }
  return { read, close };
}

const label = value => typeof value === "string" && /^[\w.:-]{1,80}$/.test(value) ? value : null;

export function normalizeLimits(result, checkedAt = Date.now()) {
  const buckets = Object.entries(result?.rateLimitsByLimitId ?? {});
  if (!buckets.length && result?.rateLimits) buckets.push(["codex", result.rateLimits]);
  const windows = [];
  for (const [key, bucket] of buckets) {
    const limit = label(bucket?.limitId) ?? label(key);
    if (!limit) continue;
    for (const slot of ["primary", "secondary"]) {
      const w = bucket?.[slot];
      if (!Number.isFinite(w?.usedPercent)) continue;
      const { windowDurationMins, resetsAt } = w;
      const minutes = Number.isSafeInteger(windowDurationMins) && windowDurationMins > 0 ? windowDurationMins : null;
      const reset = Number.isSafeInteger(resetsAt) && resetsAt > 0 ?
        (resetsAt < 1e11 ? resetsAt * 1000 : resetsAt) : null;
      const usedPercent = Math.max(0, Math.min(100, w.usedPercent));
      windows.push({
        limit, slot, minutes, plan: label(bucket.planType), resetsAt: reset, usedPercent,
        remainingPercent: reset && reset <= checkedAt ? null : Number((100 - usedPercent).toFixed(6)),
      });
    }
  }
  windows.sort((a, b) => Number(b.limit === "codex") - Number(a.limit === "codex") ||
    a.limit.localeCompare(b.limit) || a.slot.localeCompare(b.slot));
  return {
    status: windows.length ? "live" : "unavailable", checkedAt, windows,
    accountKey: result?.accountId ? fingerprint(String(result.accountId)) : null,
    allowed: result?.ordinaryUsageAllowed !== false,
  };
}

// Keep account keys inside the process. Expose only the index of the matched
// local window, never a raw identifier, account hash or the CLI response.
export function matchLimits(live, histories, accountKeys) {
  const { accountKey, windows, ...status } = live;
  return {
    ...status,
    windows: windows.map(w => ({
      ...w, historyIndex: histories.findIndex((h, i) =>
        accountKey && accountKeys[i] === accountKey && w.limit === h.limit &&
        w.slot === h.slot && w.minutes === h.minutes && (!w.plan || !h.plan || w.plan === h.plan)),
    })),
  };
}
