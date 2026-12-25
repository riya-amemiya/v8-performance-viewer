#!/usr/bin/env node

import { mkdirSync, rmSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

import { arg } from './lib/args.mjs';
import { loadStyleBenches, readBuildOutputs, readToolVersions } from './lib/builds.mjs';
import { openDb, recordComparisons, recordRun } from './lib/db.mjs';
import { loadDailyBenches, suiteConfig } from './lib/suite.mjs';

const dbPath = resolve(arg('--db', 'data/sample.sqlite'));
const dayCount = Number(arg('--days', '90'));

function fraction(text) {
  const hash = [...text].reduce((state, character) => Math.imul(state ^ character.charCodeAt(0), 16777619), 2166136261);
  return (Math.imul(hash ^ (hash >>> 15), 2246822519) >>> 0) / 2 ** 32;
}

function sampleVersion({ id }, day) {
  const sha = Math.floor(fraction(`${id}${day}`) * 2 ** 32)
    .toString(16)
    .padStart(8, '0')
    .repeat(5);
  const patch = Math.floor(day / 14);
  const version = {
    v8: `16.${2 + Math.floor(day / 28)}.${day}`,
    node26: `node 26.${10 + patch}.0`,
    node24: `node 24.${18 + patch}.0`,
    bun15: `bun 1.5.${patch}`,
    bun14: 'bun 1.4.5',
    chrome: `chrome ${150 + Math.floor(day / 28)}.0.${day}.1`,
  }[id];
  return { sha, version, resolved: id === 'v8' ? `main@${sha.slice(0, 10)}` : version.split(' ')[1] };
}

function sampleResult({ name, group, variant, category }, runtime, day) {
  const built = category === 'build' || category === 'style';
  const typical = built
    ? 10 ** (3 + 2 * fraction(group)) * (variant === 'source' ? 1 : 0.5 + 0.8 * fraction(name + runtime.id))
    : 10 ** (3 + 4 * fraction(name)) * (0.6 + fraction(name + runtime.id));
  const shiftDay = Math.floor(fraction(`${runtime.id}${name}shift`) * dayCount * 4);
  const shift = day >= shiftDay ? 0.7 + 0.7 * fraction(`${name}${runtime.id}size`) : 1;
  const median = typical * shift * (0.97 + 0.06 * fraction(`${name}${runtime.id}${day}`));
  const megabytes = (runtime.id.startsWith('node') ? 55 : 30) * (1 + 0.4 * fraction(`${name}rss`) + 0.02 * fraction(`${name}${day}rss`));
  return {
    bench: name,
    runtime: runtime.id,
    version: sampleVersion(runtime, day).version,
    stats: { median, stddev: median * 0.02 },
    peakRssBytes: Math.round(megabytes * 2 ** 20),
  };
}

function sampleComparison({ name }) {
  const versions = ['15.1', '15.5', 'bun@1.5.0'].map((spec) => {
    const median = 1000 + 1000 * fraction(name + spec);
    return {
      spec,
      resolved: spec,
      kind: 'sample',
      sha: '0'.repeat(40),
      d8Version: spec,
      innerIterations: 128,
      samples: Array(30).fill(median),
      stats: { median, mean: median, stddev: 20, min: median, max: median, cv: 0.02 },
      reference: spec === '15.1',
    };
  });
  return {
    name,
    dir: `bench/${name}`,
    bench: `./${name}.js`,
    reference: '15.1',
    versions: versions.map((version) => ({
      ...version,
      percentVsReference: (version.stats.median / versions[0].stats.median - 1) * 100,
    })),
    meta: { generatedAt: new Date().toISOString() },
  };
}

mkdirSync(dirname(dbPath), { recursive: true });
rmSync(dbPath, { force: true });
const db = openDb(dbPath);
db.prepare("INSERT INTO meta VALUES ('sample', 'true')").run();

const benches = loadDailyBenches('');
const styleBenches = loadStyleBenches();
const outputs = readBuildOutputs();
for (const day of Array(dayCount).keys()) {
  recordRun(db, {
    plan: {
      startedAt: new Date(Date.now() - (dayCount - 1 - day) * 86_400_000).toISOString(),
      runtimes: suiteConfig.runtimes.map((runtime) => ({ ...runtime, version: sampleVersion(runtime, day) })),
    },
    tools: readToolVersions(),
    outputs,
    shards: [
      {
        cpu: 'Sample CPU',
        runtimes: [{ ...suiteConfig.browser, version: sampleVersion(suiteConfig.browser, day) }],
        results: styleBenches.map((bench) => ({ ...sampleResult(bench, suiteConfig.browser, day), peakRssBytes: null })),
      },
      {
        cpu: 'Sample CPU',
        results: benches.flatMap((bench) => suiteConfig.runtimes.map((runtime) => sampleResult(bench, runtime, day))),
      },
    ],
  });
}
recordComparisons(
  db,
  benches
    .filter(({ category }) => category === 'patches')
    .slice(0, 6)
    .map(sampleComparison),
);
db.close();
console.log(`wrote ${dayCount} days of sample data to ${dbPath}`);
