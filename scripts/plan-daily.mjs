#!/usr/bin/env node

import { appendFileSync, writeFileSync } from 'node:fs';

import { arg } from './lib/args.mjs';
import { loadDailyBenches, suiteConfig } from './lib/suite.mjs';
import { resolveVersion } from './plan.mjs';

const filter = (process.env.BENCH_FILTER ?? '').trim();
const benches = loadDailyBenches(filter);
if (benches.length === 0) {
  throw new Error(`no bench matches filter "${filter}"`);
}

const runtimes = suiteConfig.runtimes.map((runtime) => ({ ...runtime, version: resolveVersion(runtime.spec) }));
const shardCount = Math.min(suiteConfig.shards, benches.length);
const plan = {
  startedAt: new Date().toISOString(),
  runtimes,
  shards: Array.from({ length: shardCount }, (_, shard) => benches.filter((_bench, index) => index % shardCount === shard)),
};

writeFileSync(arg('--out'), JSON.stringify(plan, null, 2));
console.log(`${benches.length} benches in ${shardCount} shards`);
for (const { label, version } of runtimes) {
  console.log(`${label} ${version.resolved}`);
}
if (process.env.GITHUB_OUTPUT) {
  appendFileSync(
    process.env.GITHUB_OUTPUT,
    `versions=${JSON.stringify(runtimes.map(({ version }) => version))}\nshards=${JSON.stringify([...plan.shards.keys()])}\n`,
  );
}
