#!/usr/bin/env node
// Measure one bench across all of its versions on this machine, interleaved.
//
// CI runs one job per bench. Inside the job every version runs as its own
// fresh d8 process (no JIT/GC state can leak between versions), the versions
// are interleaved round-robin (A B C, A B C, ...) so slow machine drift hits
// every version equally, and because all versions share the runner, the
// comparison is never polluted by hardware differences between hosted
// runners. scripts/merge-results.mjs later combines the per-version files.
//
// Usage:
//   node scripts/measure.mjs --plan plan.json --bench <name> --d8-root <dir> --out <dir> [--sample]
//
// <dir given to --d8-root> is expected to contain a directory named
// "d8-<version.key>" per version, each holding a d8 executable.
//
// --sample marks the measurements as sample data; the viewer shows a banner
// for results merged from them. Used to produce committed placeholder data
// for local dev.

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { cpus } from 'node:os';
import { join, resolve } from 'node:path';

import { arg } from './lib/args.mjs';
import { flagsFor, repoRoot, runHarness, shuffled, stats } from './lib/runner.mjs';

// Interleaved rounds per version. The reported stats pool the samples of all
// rounds, so a disturbance during one round is outvoted by the others.
const ROUNDS = 3;

const planPath = arg('--plan');
const benchName = arg('--bench');
const d8Root = resolve(arg('--d8-root'));
const outDir = resolve(arg('--out'));
const sample = process.argv.includes('--sample');

const plan = JSON.parse(readFileSync(planPath, 'utf8'));
const bench = plan.benches.find((b) => b.name === benchName);
if (!bench) {
  throw new Error(`plan has no bench named "${benchName}"`);
}
const versions = bench.versions.map((spec) => {
  const version = plan.versions.find((v) => v.spec === spec);
  if (!version) {
    throw new Error(`plan is missing resolved version for spec "${spec}"`);
  }
  return version;
});

const benchFile = resolve(repoRoot, bench.dir, bench.bench);
// Default flags plus any per-bench "d8Flags" from the config, passed before
// the harness script.
const d8Flags = Array.isArray(bench.d8Flags) ? bench.d8Flags : [];

const meta = {
  measuredAt: new Date().toISOString(),
  runnerOs: process.env.RUNNER_OS ?? null,
  runnerCpu: cpus()[0]?.model ?? null,
  sample,
};

mkdirSync(outDir, { recursive: true });

// Interleave: one full harness run per version per round. The order inside a
// round is shuffled per round; with a fixed rotation, machine-performance
// drift that happens to be in phase with the rotation hands one version all
// the fast slots (a CI run read one version +12% on array-fill; the same
// binaries on constant hardware measured 1.7% apart), and shuffling breaks
// that correlation.
const collected = new Map(versions.map((v) => [v.spec, { samples: [], inners: [], roundMedians: [], d8Version: null }]));
const failed = new Map();
for (let round = 1; round <= ROUNDS; round++) {
  const order = shuffled(versions);
  console.log(`${bench.name}; round ${round} order; ${order.map((v) => v.spec).join(' -> ')}`);
  for (const version of order) {
    if (failed.has(version.spec)) continue;
    try {
      const result = runHarness(d8Root, version, flagsFor(version, d8Flags), benchFile);
      const entry = collected.get(version.spec);
      entry.samples.push(...result.samples);
      entry.inners.push(result.innerIterations);
      entry.roundMedians.push(result.stats.median);
      entry.d8Version = result.version;
      console.log(`${bench.name}; ${version.spec}; round ${round}/${ROUNDS}; median ${result.stats.median.toFixed(0)} ops/s`);
    } catch (error) {
      failed.set(version.spec, String(error));
      console.error(`${bench.name}; ${version.spec}; round ${round} failed; ${error}`);
    }
  }
}

for (const version of versions) {
  if (failed.has(version.spec)) continue;
  const entry = collected.get(version.spec);
  const pooled = stats(entry.samples);
  // The median inner-iteration count across rounds; per-round values are kept
  // alongside since calibration may differ between rounds.
  const innerSorted = entry.inners.slice().sort((a, b) => a - b);
  const measurement = {
    bench: bench.name,
    spec: version.spec,
    resolved: version.resolved,
    kind: version.kind,
    source: version.source,
    sha: version.sha,
    d8Version: entry.d8Version,
    d8Flags: flagsFor(version, d8Flags),
    rounds: ROUNDS,
    innerIterations: innerSorted[Math.floor(innerSorted.length / 2)],
    innerIterationsPerRound: entry.inners,
    roundMedians: entry.roundMedians,
    samples: entry.samples,
    stats: pooled,
    meta,
  };
  writeFileSync(join(outDir, `${version.key}.json`), JSON.stringify(measurement, null, 2));
  console.log(
    `${bench.name}; ${version.spec}; pooled median ${pooled.median.toFixed(0)} ops/s over ${ROUNDS} rounds ` +
      `(round medians ${entry.roundMedians.map((m) => m.toFixed(0)).join(', ')})`,
  );
}

if (failed.size > 0) {
  process.exitCode = 1;
}
