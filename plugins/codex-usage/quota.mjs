import { fingerprint, localDate } from "./parser.mjs";
import { shiftDate } from "./metrics.mjs";

const MAX_SAMPLE_GAP = 30 * 60_000;
const RESET_TOLERANCE = 60_000;
const rounded = n => Math.round(n * 1e6) / 1e6;

function period() {
  return { firstUsed: null, lastUsed: null, points: null, readings: 0, resets: 0 };
}

function observe(target, used, delta, reset) {
  target.firstUsed ??= used;
  target.lastUsed = used;
  target.readings++;
  if (reset) target.resets++;
  if (delta != null) target.points = rounded((target.points ?? 0) + delta);
}

function modelStats(name) {
  return { name, samples: 0, points: 0, total: 0, input: 0, output: 0, cached: 0, unknownCache: 0 };
}

const tokenFields = ["total", "input", "output", "cached", "unknownCache"];

// Start at an observed increase, never at a possibly partial first reading.
// Count completed intervals only. A quota change on its own cannot tell us
// how to divide a shared allowance between simultaneous models.
function measure(state, day, request, delta, gap) {
  const valid = request?.model && request.model !== "未知模型";
  let model;
  if (valid) {
    model = day.models.find(m => m.name === request.model && m.generation === state.generation);
    if (!model) {
      model = { name: request.model, generation: state.generation, input: 0, cached: 0, unknownCache: 0, bins: {} };
      day.models.push(model);
    }
    for (const key of ["input", "cached", "unknownCache"]) model[key] += request[key];
  }
  if (delta == null || gap > MAX_SAMPLE_GAP || delta > 1 || state.day !== day.date) state.sample = null;
  const sample = state.sample;
  if (sample && request) {
    if (!valid || (sample.name && sample.name !== request.model)) sample.mixed = true;
    sample.name ??= request.model;
    for (const key of tokenFields) sample[key] += request[key];
  }
  if (!(delta > 0)) return;
  if (sample) {
    sample.points = rounded(sample.points + delta);
    if (sample.points < 1) return;
    if (!sample.mixed && sample.total > 0 && sample.input > 0 && !sample.unknownCache && valid) {
      // Bin at 0.1 percentage point resolution to keep checkpoints bounded.
      const bin = Math.round(1000 * sample.cached / sample.input);
      const bucket = model.bins[bin] ??= modelStats(request.model);
      bucket.samples++;
      bucket.points = rounded(bucket.points + sample.points);
      for (const key of tokenFields) bucket[key] += sample[key];
    }
  }
  state.sample = modelStats(null);
}

function record(states, reports, date, at, reading) {
  const { limit, account, plan, windows, request } = reading;
  for (const { slot, minutes, used, reset } of windows) {
    const key = JSON.stringify([account, limit, slot, minutes]);
    if (!states.has(key)) states.set(key, { account, limit, slot, minutes, generation: 0 });
    const state = states.get(key);
    if (!reports.has(key)) reports.set(key, { date, ...period(), hours: {}, models: [] });
    const day = reports.get(key);
    const hour = new Date(at).getHours();
    const gap = at - state.at;
    const changedPlan = Boolean(state.plan && plan && state.plan !== plan);
    if (changedPlan) state.generation++;
    const changedReset = state.reset && reset && Math.abs(state.reset - reset) > RESET_TOLERANCE;
    const rollover = Boolean(state.at != null && (changedPlan || changedReset ||
      (state.reset && at >= state.reset && state.at < state.reset) ||
      (!state.reset && minutes && gap >= minutes * 60_000)));
    // Concurrent sessions sometimes repeat a lower reading before catching up.
    // The maximum within one reset window avoids counting that increase twice.
    const delta = state.at == null || rollover ? null : Math.max(0, rounded(used - state.high));
    state.high = delta == null ? used : Math.max(state.high, used);
    observe(day, used, delta, rollover);
    observe(day.hours[hour] ??= period(), used, delta, rollover);
    measure(state, day, request, delta, gap);
    state.used = used;
    state.reset = reset ?? (rollover ? null : state.reset);
    state.plan = plan ?? state.plan ?? null;
    state.at = at;
    state.day = date;
  }
}

// Compute the cache mix and the conversion from the same set of days.
// Weight by input tokens, not by the number of days or snapshots.
function calibrate(history, generation) {
  const models = new Map();
  for (const day of history) {
    for (const row of day.models) {
      if (row.generation !== generation) continue;
      if (!models.has(row.name)) models.set(row.name, {
        name: row.name, bins: [], input: 0, cached: 0, unknownCache: 0, hitRateDate: day.date,
      });
      const model = models.get(row.name);
      model.input += row.input;
      model.cached += row.cached;
      model.unknownCache += row.unknownCache;
      if (day.date !== model.hitRateDate) model.hitRateDate = null;
      model.bins.push(...Object.values(row.bins));
    }
  }
  const estimates = [];
  for (const model of models.values()) {
    const { name, hitRateDate, bins } = model;
    const hitRate = model.input && !model.unknownCache ? model.cached / model.input : null;
    let samples = 0, samplePoints = 0, weight = 0, total = 0, input = 0, output = 0;
    for (const bin of bins) {
      samples += bin.samples;
      samplePoints += bin.points;
      if (hitRate == null) continue;
      // A one-percentage-point difference halves an interval's weight.
      const distance = (bin.cached / bin.input - hitRate) * 100;
      const w = 1 / (1 + distance * distance);
      weight += w * bin.points;
      total += w * bin.total;
      input += w * bin.input;
      output += w * bin.output;
    }
    const perPoint = n => weight && hitRate != null ? n / weight : null;
    estimates.push({ name, hitRate, hitRateDate, samples, samplePoints: rounded(samplePoints),
      tokensPerPercent: perPoint(total), inputPerPercent: perPoint(input), outputPerPercent: perPoint(output) });
  }
  return estimates.sort((a, b) => b.samples - a.samples || a.name.localeCompare(b.name));
}

// Store only numeric samples and grouping metadata, keyed to each source
// file for removal on archival, truncation or deletion. Daily checkpoints
// let normal refreshes process just new readings across all conversations.
export function quotaIndex(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS readings(
      id INTEGER PRIMARY KEY, file INTEGER REFERENCES files(id) ON DELETE CASCADE,
      at INTEGER, digest TEXT, data TEXT, UNIQUE(file,digest)
    );
    CREATE INDEX IF NOT EXISTS readings_time ON readings(at,digest);
    CREATE INDEX IF NOT EXISTS readings_file ON readings(file,at);
    CREATE TABLE IF NOT EXISTS quota_days(day TEXT PRIMARY KEY, lastAt INTEGER, states TEXT, reports TEXT);
  `);
  const insert = db.prepare("INSERT OR IGNORE INTO readings(file,at,digest,data) VALUES (?,?,?,?)");
  const first = db.prepare("SELECT min(at) AS at FROM readings WHERE file=?");
  const latest = db.prepare("SELECT * FROM quota_days ORDER BY day DESC LIMIT 1");
  const save = db.prepare("INSERT OR REPLACE INTO quota_days VALUES (?,?,?,?)");
  let changed = Infinity;

  function add(file, at, reading) {
    const data = JSON.stringify(reading);
    if (insert.run(file, at, fingerprint(at + data), data).changes) changed = Math.min(at, changed);
  }

  function forget(file) {
    changed = Math.min(first.get(file).at ?? Infinity, changed);
  }

  function snapshot(now) {
    let checkpoint = latest.get();
    if (checkpoint && changed <= checkpoint.lastAt) {
      // Out-of-order writes and moved files can affect subsequent windows.
      db.prepare("DELETE FROM quota_days WHERE day>=?").run(localDate(changed));
      checkpoint = latest.get();
    }
    const states = new Map(checkpoint && JSON.parse(checkpoint.states));
    let day = checkpoint?.day, lastAt = checkpoint?.lastAt ?? -1;
    let reports = new Map(checkpoint && JSON.parse(checkpoint.reports));
    const rows = db.prepare(`SELECT at,data FROM readings r WHERE at>? AND at<=?
      AND NOT EXISTS (SELECT 1 FROM readings p WHERE p.at=r.at AND p.digest=r.digest AND p.id<r.id)
      ORDER BY at,id`);
    const persist = () => save.run(day, lastAt, JSON.stringify([...states]), JSON.stringify([...reports]));
    for (const row of rows.iterate(lastAt, now.getTime())) {
      const date = localDate(row.at);
      if (date !== day) {
        if (day && lastAt !== checkpoint?.lastAt) persist();
        reports = new Map();
        day = date;
      }
      record(states, reports, date, row.at, JSON.parse(row.data));
      lastAt = row.at;
    }
    if (day && lastAt !== checkpoint?.lastAt) persist();

    const start = shiftDate(localDate(now), -29);
    const all = new Map();
    const accounts = new Map();
    for (const { reports } of db.prepare("SELECT reports FROM quota_days WHERE day>=? ORDER BY day").iterate(start)) {
      for (const [key, report] of JSON.parse(reports)) {
        if (!all.has(key)) {
          const { account, limit, plan, minutes, slot, at, reset, used } = states.get(key);
          if (!accounts.has(account)) accounts.set(account, accounts.size + 1);
          const expired = Boolean(reset && reset <= now.getTime());
          all.set(key, {
            accountIndex: accounts.get(account), accountKey: account, limit, plan, minutes, slot,
            observedAt: at, resetsAt: reset ?? null, usedPercent: used, expired,
            remainingPercent: expired ? null : rounded(100 - used), days: [],
          });
        }
        all.get(key).days.push(report);
      }
    }
    // Recompute from the indexed daily aggregates on every refresh. Only
    // send compact results to the view, never the individual cache bins.
    const weekStart = shiftDate(localDate(now), -6);
    for (const [key, window] of all) {
      const { generation } = states.get(key);
      window.estimates = calibrate(window.days, generation);
      window.weekEstimates = calibrate(window.days.filter(day => day.date >= weekStart), generation);
      for (const day of window.days) {
        day.estimates = calibrate([day], generation);
        delete day.models;
      }
    }
    return [...all.values()].sort((a, b) => Number(a.expired) - Number(b.expired) ||
      Number(b.limit === "codex") - Number(a.limit === "codex") ||
      b.observedAt - a.observedAt || a.slot.localeCompare(b.slot));
  }
  return { add, forget, snapshot };
}
