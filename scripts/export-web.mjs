#!/usr/bin/env node

import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

import { pipelines, stylePipelines } from '../builds/pipelines.mjs';
import { arg } from './lib/args.mjs';
import { describePipelines, loadStyleBenches, readSource, SOURCE } from './lib/builds.mjs';
import { openDb } from './lib/db.mjs';
import { repoRoot } from './lib/runner.mjs';
import { loadDailyBenches, suiteConfig } from './lib/suite.mjs';

const MOVER_WINDOW = 7;
const MOVER_MIN_HISTORY = 3;
const MOVER_THRESHOLD = 0.1;
const MOVER_LIMIT = 24;

const db = openDb(resolve(arg('--db', 'data/history.sqlite')));
const outDir = resolve(arg('--out', join(repoRoot, 'web', 'public', 'data')));

const rounded = (value) => Number(value.toPrecision(4));
const middle = (values) => values.toSorted((a, b) => a - b)[Math.floor(values.length / 2)];
const lastOf = (values) => values.at(-1) ?? null;

const runs = db
  .prepare(
    `SELECT id, measured_on, commit_sha, github_run_id FROM runs
     WHERE id IN (SELECT MAX(id) FROM runs GROUP BY measured_on) ORDER BY measured_on`,
  )
  .all();
const versionsByRun = Map.groupBy(
  db.prepare('SELECT run_id, slug, resolved, sha, version FROM run_runtimes JOIN runtimes ON runtimes.id = runtime_id').all(),
  ({ run_id }) => run_id,
);
const cpus = db.prepare('SELECT id, model FROM cpus ORDER BY id').all();
const cpuIndex = new Map(cpus.map(({ id }, index) => [id, index]));
const dayIndex = new Map(runs.map(({ id }, index) => [id, index]));
const measurementsOf = db.prepare(
  `SELECT run_id, slug, ops_median, peak_rss_bytes, cpu_id FROM measurements
   JOIN benches ON benches.id = bench_id JOIN runtimes ON runtimes.id = runtime_id WHERE benches.name = ?`,
);

const indexOf = (runtimes) => new Map(runtimes.map(({ id }, index) => [id, index]));
const runtimeIndex = indexOf(suiteConfig.runtimes);

function seriesOf(name, runtimes = suiteConfig.runtimes) {
  const positions = indexOf(runtimes);
  const empty = () => runtimes.map(() => runs.map(() => null));
  const series = { time: empty(), memory: empty(), cpu: runs.map(() => null) };
  for (const { run_id, slug, ops_median, peak_rss_bytes, cpu_id } of measurementsOf.all(name)) {
    const day = dayIndex.get(run_id);
    const runtime = positions.get(slug);
    if (day === undefined || runtime === undefined) continue;
    series.time[runtime][day] = rounded(1e9 / ops_median);
    series.memory[runtime][day] = peak_rss_bytes === null ? null : rounded(peak_rss_bytes);
    series.cpu[day] = cpuIndex.get(cpu_id) ?? null;
  }
  return series;
}

function moversOf(name, { time }) {
  const baseline = time[runtimeIndex.get(suiteConfig.baseline)];
  return suiteConfig.runtimes.flatMap(({ id }, runtime) => {
    const ratios = time[runtime].map((value, day) => (value === null || baseline[day] === null ? null : value / baseline[day]));
    const latest = lastOf(ratios);
    const history = ratios.slice(-1 - MOVER_WINDOW, -1).filter((ratio) => ratio !== null);
    if (id === suiteConfig.baseline || latest === null || history.length < MOVER_MIN_HISTORY) return [];
    return [{ bench: name, runtime, change: rounded(latest / middle(history) - 1) }];
  });
}

const magnitude = (change) => Math.abs(Math.log1p(change));

const recorded = new Set(db.prepare('SELECT name FROM benches').all().map(({ name }) => name));
const { build: buildBenches = [], ...others } = Object.groupBy(
  loadDailyBenches('')
    .filter(({ name }) => recorded.has(name))
    .map((bench) => ({ ...bench, series: seriesOf(bench.name) })),
  ({ category }) => category,
);
const benches = Object.values(others).flat();
const styleBenches = loadStyleBenches()
  .filter(({ name }) => recorded.has(name))
  .map((bench) => ({ ...bench, series: seriesOf(bench.name, [suiteConfig.browser]) }));
const grouped = Map.groupBy(benches, ({ group }) => group);
const builtGroups = Map.groupBy([...buildBenches, ...styleBenches], ({ group }) => group);

rmSync(outDir, { recursive: true, force: true });
mkdirSync(join(outDir, 'series'), { recursive: true });
mkdirSync(join(outDir, 'outputs'), { recursive: true });
for (const [group, members] of [...grouped, ...builtGroups]) {
  writeFileSync(
    join(outDir, 'series', `${group}.json`),
    JSON.stringify(Object.fromEntries(members.map(({ name, series }) => [name, series]))),
  );
}

const outputOf = db.prepare(
  `SELECT code FROM run_outputs JOIN outputs ON outputs.id = output_id JOIN benches ON benches.id = bench_id
   WHERE benches.name = ? ORDER BY run_id DESC LIMIT 1`,
);
for (const [group, members] of builtGroups) {
  writeFileSync(
    join(outDir, 'outputs', `${group}.json`),
    JSON.stringify(
      Object.fromEntries(members.map((bench) => [bench.variant, bench.variant === SOURCE ? readSource(bench) : (outputOf.get(bench.name)?.code ?? null)])),
    ),
  );
}

const sample = db.prepare("SELECT value FROM meta WHERE key = 'sample'").get() !== undefined;
const describeBench = ({ name, group, label, method, kind, variant, size, file, series }) => ({
  name,
  group,
  label,
  method,
  kind,
  variant,
  size,
  file,
  time: series.time.map(lastOf),
  memory: series.memory.map(lastOf),
});
const describeDays = (runtimes) =>
  runs.map(({ id, measured_on, commit_sha, github_run_id }) => ({
    date: measured_on,
    commit: commit_sha,
    run: github_run_id,
    versions: runtimes.map((runtime) => {
      const found = versionsByRun.get(id)?.find(({ slug }) => slug === runtime.id);
      return found ? { resolved: found.resolved, sha: found.sha, version: found.version } : null;
    }),
  }));
const toolsByRun = Map.groupBy(db.prepare('SELECT run_id, name, version FROM run_tools').all(), ({ run_id }) => run_id);
const describeBuilds = (runtimes, members, known) => ({
  runtimes: runtimes.map(({ id, label }) => ({ id, label })),
  days: describeDays(runtimes),
  pipelines: describePipelines(known),
  benches: members.map(describeBench),
});

writeFileSync(
  join(outDir, 'builds.json'),
  JSON.stringify({
    sample,
    cpus: cpus.map(({ model }) => model),
    tools: runs.map(({ id }) => Object.fromEntries((toolsByRun.get(id) ?? []).map(({ name, version }) => [name, version]))),
    scripts: describeBuilds(suiteConfig.runtimes, buildBenches, pipelines),
    styles: describeBuilds([suiteConfig.browser], styleBenches, stylePipelines),
  }),
);
writeFileSync(
  join(outDir, 'site.json'),
  JSON.stringify({
    sample,
    baseline: runtimeIndex.get(suiteConfig.baseline),
    runtimes: suiteConfig.runtimes.map(({ id, label }) => ({ id, label })),
    cpus: cpus.map(({ model }) => model),
    days: describeDays(suiteConfig.runtimes),
    groups: [...grouped].map(([id, [{ category, title }]]) => ({ id, category, title })),
    benches: benches.map(describeBench),
    movers: benches
      .flatMap(({ name, series }) => moversOf(name, series))
      .filter(({ change }) => magnitude(change) >= magnitude(MOVER_THRESHOLD))
      .sort((a, b) => magnitude(b.change) - magnitude(a.change))
      .slice(0, MOVER_LIMIT),
  }),
);
writeFileSync(
  join(outDir, 'comparisons.json'),
  JSON.stringify(
    db
      .prepare('SELECT bench, MAX(generated_at), result FROM comparisons GROUP BY bench ORDER BY bench')
      .all()
      .map(({ result }) => JSON.parse(result)),
  ),
);
db.close();
console.log(`exported ${benches.length + buildBenches.length + styleBenches.length} benches over ${runs.length} days to ${outDir}`);
