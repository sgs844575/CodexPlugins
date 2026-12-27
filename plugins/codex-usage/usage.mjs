import { Worker } from "node:worker_threads";
import { homedir } from "node:os";
import { join } from "node:path";
import { shiftDate } from "./metrics.mjs";

// The UI needs one year's heatmap and at most 30 days of model breakdowns.
// Older usage is rolled up for the cumulative heatmap instead of sent in full.
function forDisplay(snapshot) {
  const start = shiftDate(snapshot.today, -370);
  const detail = shiftDate(snapshot.today, -29);
  const days = snapshot.days.filter(day => day.date >= start)
    .map(day => day.date >= detail ? day : { ...day, models: [] });
  return { ...snapshot, days };
}

export function createReader(home = process.env.CODEX_HOME || join(homedir(), ".codex")) {
  let pending, latest, progress, failure;
  function read() {
    if (pending) return pending;
    progress = { files: 0, bytes: 0 };
    latest = undefined;
    failure = undefined;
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
        latest = snapshot;
        resolve(snapshot);
      });
    }).catch(error => {
      failure = error;
      throw error;
    }).finally(() => { pending = undefined; });
    return pending;
  }
  read.view = async (poll = false) => {
    if (poll && latest) return forDisplay(latest);
    if (poll && failure) throw failure;
    let timer;
    try {
      const snapshot = await Promise.race([
        read(), new Promise(resolve => { timer = setTimeout(resolve, 450); }),
      ]);
      return snapshot ? forDisplay(snapshot) : { loading: true, ...progress };
    } finally {
      clearTimeout(timer);
    }
  };
  return read;
}
