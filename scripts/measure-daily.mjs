#!/usr/bin/env node

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { cpus } from 'node:os';
import { join, resolve } from 'node:path';

import { arg } from './lib/args.mjs';
import { flagsFor, measurePeakRss, repoRoot, runHarness, shuffled, stats } from './lib/runner.mjs';
import { preludePath, suiteConfig } from './lib/suite.mjs';

const plan = JSON.parse(readFileSync(arg('--plan'), 'utf8'));
const d8Root = resolve(arg('--d8-root'));
const outDir = resolve(arg('--out'));
const shard = Number(arg('--shard', '0'));

const runtimes = plan.runtimes.filter(({ label, version }) => {
  const available = existsSync(join(d8Root, `d8-${version.key}`));
  if (!available) {
    console.log(`::warning::${label} ${version.resolved} has no binary and is left out`);
  }
  return available;
});

function jobFor(bench) {
  return {
    config: suiteConfig.sampling,
    ...(bench.caseName ? { prelude: preludePath, caseName: bench.caseName } : {}),
  };
}

function warnFailure(bench, runtime, stage, error) {
  console.log(`::warning::${bench.name}; ${runtime.label}; ${stage} failed; ${String(error).split('\n')[0].slice(0, 300)}`);
}

function measureTime(bench) {
  const collected = new Map(runtimes.map(({ id }) => [id, { samples: [], inners: [], version: null }]));
  for (const _round of Array(suiteConfig.rounds).keys()) {
    for (const runtime of shuffled(runtimes.filter(({ id }) => collected.has(id)))) {
      try {
        const result = runHarness(
          d8Root,
          runtime.version,
          flagsFor(runtime.version, bench.d8Flags),
          resolve(repoRoot, bench.file),
          jobFor(bench),
        );
        const entry = collected.get(runtime.id);
        entry.samples.push(...result.samples);
        entry.inners.push(result.innerIterations);
        entry.version = result.version;
      } catch (error) {
        warnFailure(bench, runtime, 'timing', error);
        collected.delete(runtime.id);
      }
    }
  }
  return collected;
}

async function measureMemory(bench, timed) {
  const peaks = new Map([...timed.keys()].map((id) => [id, []]));
  if (process.platform !== 'linux' || peaks.size === 0) return peaks;
  const memoryIterations = Math.min(...[...timed.values()].flatMap(({ inners }) => inners));
  for (const _round of Array(suiteConfig.rounds).keys()) {
    for (const runtime of shuffled(runtimes.filter(({ id }) => peaks.has(id)))) {
      try {
        peaks.get(runtime.id).push(
          await measurePeakRss(d8Root, runtime.version, resolve(repoRoot, bench.file), { ...jobFor(bench), memoryIterations }),
        );
      } catch (error) {
        warnFailure(bench, runtime, 'memory', error);
        peaks.delete(runtime.id);
      }
    }
  }
  return peaks;
}

const results = [];
const benches = plan.shards[shard];
for (const [index, bench] of benches.entries()) {
  const timed = measureTime(bench);
  const peaks = await measureMemory(bench, timed);
  for (const [runtimeId, { samples, inners, version }] of timed) {
    results.push({
      bench: bench.name,
      runtime: runtimeId,
      version,
      samples: samples.length,
      innerIterations: stats(inners).median,
      stats: stats(samples),
      peakRssBytes: peaks.get(runtimeId)?.length ? stats(peaks.get(runtimeId)).median : null,
    });
  }
  console.log(
    `${index + 1}/${benches.length} ${bench.name}; ${[...timed]
      .map(([id, { samples }]) => `${id} ${(1e9 / stats(samples).median).toPrecision(4)} ns`)
      .join(', ')}`,
  );
}

if (results.length === 0) {
  throw new Error(`shard ${shard} produced no measurements`);
}

mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, `shard-${shard}.json`), JSON.stringify({ cpu: cpus()[0]?.model ?? null, results }));
