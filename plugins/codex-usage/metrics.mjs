// Pure calculations shared by the stdio tools and the two dashboard views.
const units = ["", "K", "M", "B", "T", "P"];

export function compact(n) {
  if (n == null) return "—";
  if (n < 1000) return String(n);
  let scale = 1000, index = 1;
  // Carry a value that rounds to 1000 into the next unit.
  while (index < units.length - 1 && Math.round(n * 100 / scale) >= 100000) {
    scale *= 1000;
    index++;
  }
  return Math.round(n * 100 / scale) / 100 + units[index];
}

// Calendar arithmetic uses UTC *dates* so DST cannot skip or repeat a day.
export function shiftDate(date, offset) {
  const stamp = new Date(date + "T00:00:00Z");
  stamp.setUTCDate(stamp.getUTCDate() + offset);
  return stamp.toISOString().slice(0, 10);
}

export function counters() {
  return {
    total: 0, input: 0, cached: 0, uncached: 0, cacheWrite: 0, output: 0,
    reasoning: 0, requests: 0, unknownCache: 0, hitRate: null,
  };
}

const fields = Object.keys(counters()).filter(key => key !== "hitRate");

export function accumulate(target, usage) {
  for (const key of fields) target[key] += usage[key];
  target.hitRate = target.input && !target.unknownCache ? target.cached / target.input : null;
  return target;
}

// One square per calendar day in every mode. Weekly intensity is shared by
// the active days in a column, with gaps left intact on inactive dates.
export function weekCells(monday, today, byDate) {
  const data = counters();
  const cells = [];
  let activeDays = 0;
  for (let row = 0; row < 7; row++) {
    const date = shiftDate(monday, row);
    const day = byDate.get(date);
    if (day && date <= today) {
      accumulate(data, day);
      activeDays++;
    }
    cells.push({ date, day, future: date > today });
  }
  const end = cells[6].date > today ? today : cells[6].date;
  return { cells, data, activeDays, end };
}

export function selectRange(snapshot, days) {
  const start = days ? shiftDate(snapshot.today, 1 - days) : snapshot.days[0]?.date ?? snapshot.today;
  const rows = snapshot.days.filter(row => row.date >= start);
  const totals = counters();
  const models = new Map();
  for (const day of rows) {
    accumulate(totals, day);
    for (const row of day.models) {
      if (!models.has(row.name)) models.set(row.name, { name: row.name, ...counters() });
      accumulate(models.get(row.name), row);
    }
  }
  const ranked = [...models.values()].sort((a, b) => b.total - a.total || a.name.localeCompare(b.name));
  return { start, end: snapshot.today, totals, models: ranked, rows };
}

// Keep a fixed 24-hour axis for today. Build only elapsed data points so
// future hours never show a misleading fall to zero.
export function trendSeries(snapshot, range, days, metric) {
  const hourly = days === 1;
  const slots = hourly ? 24 : days;
  const last = hourly ? snapshot.currentHour : days - 1;
  const buckets = new Map((hourly ? snapshot.hours : range.rows).map(row => [
    hourly ? row.hour : row.date, new Map(row.models.map(m => [m.name, m])),
  ]));
  const keys = Array.from({ length: slots }, (_, i) => hourly ? i : shiftDate(range.start, i));
  const elapsed = keys.slice(0, last + 1);
  const series = range.models.map(({ name }) => ({
    name,
    values: elapsed.map(key => buckets.get(key)?.get(name)?.[metric] ?? (metric === "hitRate" ? null : 0)),
  }));
  return { hourly, keys, last, series };
}

export function overview(days, today) {
  const totals = counters();
  let currentStreak = 0, longestStreak = 0, prev, peak = null;
  for (const day of days) {
    accumulate(totals, day);
    if (!peak || peak.total < day.total) peak = { date: day.date, total: day.total };
    currentStreak = prev === shiftDate(day.date, -1) ? currentStreak + 1 : 1;
    longestStreak = Math.max(longestStreak, currentStreak);
    prev = day.date;
  }
  if (prev !== today) currentStreak = 0;
  return { totals, peak, currentStreak, longestStreak, activeDays: days.length };
}

export const quotaPercents = [1, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100];

export function convertQuota(model, percent) {
  if (!quotaPercents.includes(percent)) throw new RangeError("不支持的额度比例");
  return scaleQuota(model, percent);
}

function scaleQuota(model, percent) {
  const scale = value => percent === 0 ? 0 : value == null || percent == null ? null : Math.round(value * percent);
  const totalTokens = scale(model.tokensPerPercent);
  const inputTokens = scale(model.inputPerPercent);
  const cachedTokens = inputTokens === 0 ? 0 :
    inputTokens == null || model.hitRate == null ? null : Math.round(inputTokens * model.hitRate);
  // If the source reports total = input + output, keep that identity after rounding.
  const split = model.tokensPerPercent != null && model.inputPerPercent != null && model.outputPerPercent != null &&
    Math.abs(model.tokensPerPercent - model.inputPerPercent - model.outputPerPercent) < 1e-5;
  return {
    ...model, percent, totalTokens, inputTokens, cachedTokens,
    uncachedTokens: cachedTokens == null ? null : inputTokens - cachedTokens,
    outputTokens: split && totalTokens != null ? totalTokens - inputTokens : scale(model.outputPerPercent),
  };
}

// Live percentages can include fractions and zero. Never round them to a
// preset, borrow another account's usage, or project an expired balance.
export function remainingForecast(snapshot, balance, days, modelName, now = Date.now()) {
  const history = snapshot.quota[balance.historyIndex];
  const range = history && quotaRange(history, snapshot.today, days);
  const model = range?.estimates.find(m => m.name === modelName);
  const percent = balance.remainingPercent;
  const status = balance.resetsAt && balance.resetsAt <= now ? "expired" :
    !Number.isFinite(percent) || percent < 0 || percent > 100 ? "unavailable" :
    percent === 0 ? "exhausted" : snapshot.current.allowed === false ? "blocked" :
    !history ? "unmatched" : !model || model.hitRate == null || !(model.tokensPerPercent > 0) ? "insufficient" : "ok";
  const usable = status === "ok" || status === "exhausted";
  return { status, ...scaleQuota(model ?? { name: modelName, samples: 0, hitRate: null }, usable ? percent : null) };
}

// A quota point is one percentage point of one allowance window.
export function quotaRange(window, end, days) {
  const start = shiftDate(end, 1 - days);
  const included = window.days.filter(row => row.date >= start && row.date <= end);
  const estimates = days === 1 ? included[0]?.estimates : days === 7 ? window.weekEstimates : window.estimates;
  let points = null, resets = 0, readings = 0;
  for (const day of included) {
    if (day.points != null) points = (points ?? 0) + day.points;
    resets += day.resets;
    readings += day.readings;
  }
  const rows = days === 1 ?
    Object.entries(included[0]?.hours ?? {}).map(([hour, values]) => ({ hour: Number(hour), ...values })) :
    included.map(({ hours, estimates, ...day }) => day);
  return { start, end, daysWithReadings: included.length, readings, resets,
    points: points == null ? null : Number(points.toFixed(6)), rows, estimates: estimates ?? [] };
}
