// This module runs exclusively in the worker. Even an initial multi-GB import
// leaves the host's event loop free to serve the page and report progress.
import { closeSync, lstatSync, mkdirSync, openSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { parentPort, workerData } from "node:worker_threads";
import { accumulate, counters, overview } from "./metrics.mjs";
import { durationMs, fingerprint, localDate, parseLog, stamp } from "./parser.mjs";
import { quotaIndex } from "./quota.mjs";

const { home } = workerData;
const diagnostics = { files: 0, unreadable: 0, invalidLines: 0, reused: 0, appended: 0, bytes: 0 };
let lastReport = 0;
function progress(bytes) {
  diagnostics.bytes += bytes;
  const now = Date.now();
  if (now - lastReport > 250) {
    parentPort.postMessage({ progress: { files: diagnostics.files, bytes: diagnostics.bytes } });
    lastReport = now;
  }
}

function* logs(dir) {
  let entries;
  try {
    if (!lstatSync(dir).isDirectory()) return;
    entries = readdirSync(dir, { withFileTypes: true });
  } catch (error) {
    if (error.code !== "ENOENT") diagnostics.unreadable++;
    return;
  }
  for (const entry of entries) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) yield* logs(path);
    else if (entry.isFile() && entry.name.endsWith(".jsonl")) yield path;
  }
}

function openIndex() {
  const dir = join(home, "cache", "codex-usage");
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  let db;
  try {
    mkdirSync(dir, { recursive: true, mode: 0o700 });
    db = new DatabaseSync(join(dir, "v5-" + fingerprint(zone) + ".sqlite"));
    db.exec("PRAGMA busy_timeout = 5000; PRAGMA journal_mode = WAL; PRAGMA synchronous = NORMAL; PRAGMA cache_size = -32768; BEGIN IMMEDIATE");
    return db;
  } catch {
    db?.close();
    diagnostics.temporary = true;
    const fallback = new DatabaseSync(":memory:");
    fallback.exec("BEGIN");
    return fallback;
  }
}

function indexFiles(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS files(
      id INTEGER PRIMARY KEY, key TEXT UNIQUE, size INTEGER, mtime REAL, identity TEXT,
      stamp TEXT, state TEXT
    );
    CREATE TABLE IF NOT EXISTS events(
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      file INTEGER REFERENCES files(id) ON DELETE CASCADE,
      response TEXT, day TEXT, hour INTEGER, turn TEXT, model TEXT, usage TEXT
    );
    CREATE INDEX IF NOT EXISTS event_files ON events(file, day);
    CREATE INDEX IF NOT EXISTS event_dates ON events(day, response);
    CREATE TABLE IF NOT EXISTS days(day TEXT PRIMARY KEY, data TEXT, turns TEXT, hours TEXT);
  `);
  const quota = quotaIndex(db);
  const find = db.prepare("SELECT * FROM files WHERE key=?");
  const add = db.prepare("INSERT INTO files(key) VALUES (?)");
  const update = db.prepare("UPDATE files SET size=?,mtime=?,identity=?,stamp=?,state=? WHERE id=?");
  const insert = db.prepare("INSERT INTO events(file,response,day,hour,turn,model,usage) VALUES (?,?,?,?,?,?,?)");
  const dates = db.prepare("SELECT DISTINCT day FROM events WHERE file=?");
  const remove = db.prepare("DELETE FROM files WHERE id=?");
  const cursor = db.prepare("SELECT coalesce(max(id),0) AS id FROM events").get().id;
  const rebuild = new Set();
  const missing = new Set(db.prepare("SELECT id FROM files").all().map(row => row.id));
  function forget(id) {
    quota.forget(id);
    for (const { day } of dates.iterate(id)) rebuild.add(day);
    remove.run(id);
  }

  function visit(path) {
    const stat = lstatSync(path);
    if (!stat.isFile()) return;
    const key = fingerprint(path);
    const old = find.get(key);
    const identity = stat.ino + "-" + stat.birthtimeMs;
    const sameFile = old?.identity === identity;
    if (sameFile && old.size === stat.size && old.mtime === stat.mtimeMs) {
      missing.delete(old.id);
      diagnostics.reused++;
      return;
    }
    const fd = openSync(path, "r");
    try {
      const resume = sameFile && stat.size > old.size && stamp(fd, old.size) === old.stamp;
      let state, id;
      if (resume) {
        state = JSON.parse(old.state);
        id = old.id;
        diagnostics.appended++;
      } else {
        if (old) forget(old.id);
        id = add.run(key).lastInsertRowid;
        state = { offset: 0, activeMs: 0, invalid: 0 };
      }
      parseLog(fd, stat.size, state, (date, hour, response, turn, model, usage) => {
        const turnKey = turn ? fingerprint((state.thread ?? key) + turn) : null;
        insert.run(id, response, date, hour, turnKey, model, JSON.stringify(usage));
      }, progress, (ms, reading) => quota.add(id, ms, reading));
      update.run(stat.size, stat.mtimeMs, identity, stamp(fd, stat.size), JSON.stringify(state), id);
      missing.delete(id);
      if (old) missing.delete(old.id);
    } finally {
      closeSync(fd);
    }
  }
  for (const folder of ["sessions", "archived_sessions"]) {
    for (const path of logs(join(home, folder))) {
      db.exec("SAVEPOINT one_file");
      try {
        visit(path);
        diagnostics.files++;
      } catch (error) {
        db.exec("ROLLBACK TO one_file");
        if (error.code === "ERR_SQLITE_ERROR") throw error;
        diagnostics.unreadable++;
      }
      db.exec("RELEASE one_file");
      progress(0);
    }
  }
  for (const id of missing) forget(id);
  return { cursor, rebuild, quota };
}

function rollup(db, { cursor, rebuild }, today) {
  // The first surviving copy owns the response, even if its original file
  // moves into the archive. The (day, response) index includes the row id.
  const unique = `SELECT day,hour,file,turn,model,usage FROM events e WHERE NOT EXISTS (
    SELECT 1 FROM events prior WHERE prior.day=e.day AND
    prior.response=e.response AND prior.id<e.id
  )`;
  const get = db.prepare("SELECT data,turns,hours FROM days WHERE day=?");
  const put = db.prepare("INSERT OR REPLACE INTO days VALUES (?,?,?,?)");
  const drop = db.prepare("DELETE FROM days WHERE day=?");
  const updated = new Map();
  function bucket(totals) {
    return { ...totals, models: new Map(totals.models?.map(m => [m.name, m])) };
  }
  function addUsage(target, name, usage) {
    if (!target.models.has(name)) target.models.set(name, { name, ...counters() });
    accumulate(target.models.get(name), usage);
    accumulate(target, usage);
  }
  function finish(target) {
    return { ...target, models: [...target.models.values()].sort((a, b) => b.total - a.total) };
  }
  function add(row) {
    const date = row.day;
    if (!updated.has(date)) {
      const prev = get.get(date);
      const saved = prev && JSON.parse(prev.data);
      updated.set(date, {
        day: bucket(saved?.day ?? { date, ...counters() }),
        owners: new Set(saved?.owners),
        turns: new Set(prev && JSON.parse(prev.turns)),
        hours: new Map(prev?.hours ? JSON.parse(prev.hours).map(h => [h.hour, bucket(h)]) : []),
      });
    }
    const { day, turns, owners, hours } = updated.get(date);
    owners.add(row.file);
    if (row.turn) turns.add(row.turn);
    const usage = JSON.parse(row.usage);
    addUsage(day, row.model, usage);
    // Only today's chart needs hourly detail. Reuse the same deduplicated
    // events as the daily chart and never rescan a busy day on append.
    if (date >= today) {
      const hour = row.hour;
      if (!hours.has(hour)) hours.set(hour, bucket({ hour, ...counters() }));
      addUsage(hours.get(hour), row.model, usage);
    }
  }
  const fullDay = db.prepare(unique + " AND e.day=?");
  for (const date of rebuild) {
    drop.run(date);
    for (const row of fullDay.iterate(date)) add(row);
  }
  for (const row of db.prepare(unique + " AND e.id>?").iterate(cursor)) {
    if (!rebuild.has(row.day)) add(row);
  }
  for (const [date, { day, hours, turns, owners }] of updated) {
    day.turns = turns.size;
    const hourly = date >= today ? [...hours.values()].map(finish).sort((a, b) => a.hour - b.hour) : null;
    put.run(date, JSON.stringify({ day: finish(day), owners: [...owners] }), JSON.stringify([...turns]),
      hourly && JSON.stringify(hourly));
  }
}

function snapshot(db, now) {
  const today = localDate(now);
  const days = [], owners = new Set(), durations = new Map();
  for (const row of db.prepare("SELECT data FROM days WHERE day<=? ORDER BY day").iterate(today)) {
    const record = JSON.parse(row.data);
    days.push(record.day);
    for (const id of record.owners) owners.add(id);
  }
  let longestChatMs = 0;
  for (const { id, state } of db.prepare("SELECT id,state FROM files").iterate()) {
    const session = JSON.parse(state);
    diagnostics.invalidLines += session.invalid;
    if (!owners.has(id)) continue;
    const key = session.thread ?? id;
    // Resuming an archived thread can create a new file with the same thread id.
    durations.set(key, (durations.get(key) || 0) + durationMs(session));
    longestChatMs = Math.max(longestChatMs, durations.get(key));
  }
  const summary = { ...overview(days, today), longestChatMs, sessionCount: durations.size };
  const hours = JSON.parse(db.prepare("SELECT hours FROM days WHERE day=?").get(today)?.hours ?? "[]");
  return { today, currentHour: now.getHours(), generatedAt: now.toISOString(), summary, days, hours, diagnostics };
}

const db = openIndex();
let result;
try {
  const changes = indexFiles(db);
  const now = new Date();
  rollup(db, changes, localDate(now));
  result = snapshot(db, now);
  result.quota = changes.quota.snapshot(now);
  db.exec("COMMIT");
} finally {
  db.close();
}
parentPort.postMessage(result);
