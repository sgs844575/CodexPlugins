import { Worker } from "node:worker_threads";
import { homedir } from "node:os";
import { join } from "node:path";
import { shiftDate } from "./metrics.mjs";
import { matchLimits } from "./limits.mjs";

// The UI needs one year's heatmap and at most 30 days of model breakdowns.
// Older usage is rolled up for the cumulative heatmap instead of sent in full.
function forDisplay(snapshot) {
  const start = shiftDate(snapshot.today, -370);
  const detail = shiftDate(snapshot.today, -29);
  const days = snapshot.days.filter(day => day.date >= start)
    .map(day => day.date >= detail ? day : { ...day, models: [] });
  return { ...snapshot, days };
}

export function createReader(home = process.env.CODEX_HOME || join(homedir(), ".codex"), readLimits) {
  let pending, progress, current, view;
  const accountKeys = new WeakMap();
  function read() {
    if (pending) return pending;
    progress = { files: 0, bytes: 0 };
    pending = new Promise((resolve, reject) => {
      const worker = new Worker(new URL("./indexer.mjs", import.meta.url), {
        workerData: { home }, execArgv: ["--disable-warning=ExperimentalWarning"],
      });
      let snapshot;
      worker.on("message", message => {
        if (message.progress) progress = message.progress;
        else snapshot = message;
      });
      worker.on("error", reject);
      worker.on("exit", code => {
        if (code || !snapshot) return reject(new Error("统计进程退出"));
        accountKeys.set(snapshot, snapshot.quota.map(window => {
          const key = window.accountKey;
          delete window.accountKey;
          return key;
        }));
        resolve(snapshot);
      });
    }).finally(() => { pending = undefined; });
    return pending;
  }
  // Only a live dashboard or an explicit remaining-balance request queries
  // the CLI. Local history queries and progress polls never start a new one.
  read.current = () => current ??= Promise.all([
    read(), readLimits ? readLimits() : { status: "offline", windows: [] },
  ]).then(([snapshot, limits]) => ({
    ...snapshot, current: matchLimits(limits, snapshot.quota, accountKeys.get(snapshot)),
  })).finally(() => { current = undefined; });
  read.view = async (poll = false) => {
    if (!poll || !view) view = read.current();
    let timer;
    try {
      const snapshot = await Promise.race([
        view, new Promise(resolve => { timer = setTimeout(resolve, 450); }),
      ]);
      return snapshot ? forDisplay(snapshot) : { loading: true, ...progress, readingLimits: !pending };
    } finally {
      clearTimeout(timer);
    }
  };
  return read;
}
