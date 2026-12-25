import { createHash } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';

const SCHEMA = `
  CREATE TABLE IF NOT EXISTS meta (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
  ) WITHOUT ROWID;
  CREATE TABLE IF NOT EXISTS runs (
    id INTEGER PRIMARY KEY,
    measured_on TEXT NOT NULL,
    started_at TEXT NOT NULL,
    commit_sha TEXT,
    github_run_id TEXT UNIQUE
  );
  CREATE INDEX IF NOT EXISTS runs_by_date ON runs (measured_on, id);
  CREATE TABLE IF NOT EXISTS runtimes (
    id INTEGER PRIMARY KEY,
    slug TEXT NOT NULL UNIQUE
  );
  CREATE TABLE IF NOT EXISTS run_runtimes (
    run_id INTEGER NOT NULL REFERENCES runs (id) ON DELETE CASCADE,
    runtime_id INTEGER NOT NULL REFERENCES runtimes (id),
    label TEXT NOT NULL,
    spec TEXT NOT NULL,
    resolved TEXT NOT NULL,
    sha TEXT NOT NULL,
    version TEXT,
    PRIMARY KEY (run_id, runtime_id)
  ) WITHOUT ROWID;
  CREATE TABLE IF NOT EXISTS benches (
    id INTEGER PRIMARY KEY,
    name TEXT NOT NULL UNIQUE
  );
  CREATE TABLE IF NOT EXISTS cpus (
    id INTEGER PRIMARY KEY,
    model TEXT NOT NULL UNIQUE
  );
  CREATE TABLE IF NOT EXISTS measurements (
    bench_id INTEGER NOT NULL REFERENCES benches (id),
    run_id INTEGER NOT NULL REFERENCES runs (id) ON DELETE CASCADE,
    runtime_id INTEGER NOT NULL REFERENCES runtimes (id),
    ops_median REAL NOT NULL,
    ops_stddev REAL NOT NULL,
    peak_rss_bytes INTEGER,
    cpu_id INTEGER REFERENCES cpus (id),
    PRIMARY KEY (bench_id, run_id, runtime_id)
  ) WITHOUT ROWID;
  CREATE TABLE IF NOT EXISTS run_tools (
    run_id INTEGER NOT NULL REFERENCES runs (id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    version TEXT NOT NULL,
    PRIMARY KEY (run_id, name)
  ) WITHOUT ROWID;
  CREATE TABLE IF NOT EXISTS outputs (
    id INTEGER PRIMARY KEY,
    sha256 TEXT NOT NULL UNIQUE,
    code TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS run_outputs (
    run_id INTEGER NOT NULL REFERENCES runs (id) ON DELETE CASCADE,
    bench_id INTEGER NOT NULL REFERENCES benches (id),
    output_id INTEGER NOT NULL REFERENCES outputs (id),
    PRIMARY KEY (run_id, bench_id)
  ) WITHOUT ROWID;
  CREATE TABLE IF NOT EXISTS comparisons (
    bench TEXT NOT NULL,
    generated_at TEXT NOT NULL,
    result TEXT NOT NULL,
    PRIMARY KEY (bench, generated_at)
  ) WITHOUT ROWID;
`;

const rounded = (value) => Number(value.toPrecision(5));

export function openDb(path) {
  const db = new DatabaseSync(path);
  db.exec('PRAGMA foreign_keys = ON');
  db.exec(SCHEMA);
  return db;
}

function transaction(db, action) {
  db.exec('BEGIN IMMEDIATE');
  try {
    action();
    db.exec('COMMIT');
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}

function idLookup(db, table, column) {
  const insert = db.prepare(`INSERT INTO ${table} (${column}) VALUES (?) ON CONFLICT DO NOTHING`);
  const select = db.prepare(`SELECT id FROM ${table} WHERE ${column} = ?`);
  const known = new Map();
  return (value) => {
    if (!known.has(value)) {
      insert.run(value);
      known.set(value, select.get(value).id);
    }
    return known.get(value);
  };
}

export function recordRun(db, { plan, shards, tools = [], outputs = [], commit = null, githubRunId = null }) {
  const measured = shards.flatMap(({ cpu, results }) => results.map((result) => ({ cpu, ...result })));
  if (measured.length === 0) {
    throw new Error('no measurements to record');
  }
  const runtimeId = idLookup(db, 'runtimes', 'slug');
  const benchId = idLookup(db, 'benches', 'name');
  const cpuId = idLookup(db, 'cpus', 'model');

  transaction(db, () => {
    const previous = db.prepare('SELECT id FROM runs WHERE github_run_id = ?').get(githubRunId);
    if (previous) {
      db.prepare('DELETE FROM measurements WHERE run_id = ?').run(previous.id);
      db.prepare('DELETE FROM runs WHERE id = ?').run(previous.id);
    }
    const { lastInsertRowid: runId } = db
      .prepare('INSERT INTO runs (measured_on, started_at, commit_sha, github_run_id) VALUES (?, ?, ?, ?)')
      .run(plan.startedAt.slice(0, 10), plan.startedAt, commit, githubRunId);

    const insertRuntime = db.prepare('INSERT INTO run_runtimes VALUES (?, ?, ?, ?, ?, ?, ?)');
    for (const { id, label, spec, version } of [...plan.runtimes, ...shards.flatMap(({ runtimes = [] }) => runtimes)]) {
      insertRuntime.run(
        runId,
        runtimeId(id),
        label,
        spec,
        version.resolved,
        version.sha,
        measured.find(({ runtime }) => runtime === id)?.version ?? null,
      );
    }

    const insertMeasurement = db.prepare('INSERT INTO measurements VALUES (?, ?, ?, ?, ?, ?, ?)');
    for (const { bench, runtime, cpu, stats, peakRssBytes } of measured) {
      insertMeasurement.run(
        benchId(bench),
        runId,
        runtimeId(runtime),
        rounded(stats.median),
        rounded(stats.stddev),
        peakRssBytes,
        cpu === null ? null : cpuId(cpu),
      );
    }

    const insertTool = db.prepare('INSERT INTO run_tools VALUES (?, ?, ?)');
    for (const { name, version } of tools) {
      insertTool.run(runId, name, version);
    }
    const insertOutput = db.prepare('INSERT INTO outputs (sha256, code) VALUES (?, ?) ON CONFLICT DO NOTHING');
    const linkOutput = db.prepare('INSERT INTO run_outputs SELECT ?, ?, id FROM outputs WHERE sha256 = ?');
    for (const { bench, code } of outputs) {
      const sha256 = createHash('sha256').update(code).digest('hex');
      insertOutput.run(sha256, code);
      linkOutput.run(runId, benchId(bench), sha256);
    }
  });
  return measured.length;
}

export function recordComparisons(db, results) {
  const insert = db.prepare('INSERT OR REPLACE INTO comparisons VALUES (?, ?, ?)');
  transaction(db, () => {
    for (const result of results) {
      insert.run(
        result.name,
        result.meta.generatedAt,
        JSON.stringify({
          ...result,
          versions: result.versions.map(({ samples, ...version }) => ({ ...version, sampleCount: samples.length })),
        }),
      );
    }
  });
}
