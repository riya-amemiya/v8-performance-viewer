#!/usr/bin/env node

import { readFileSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { resolve } from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

import { arg } from './lib/args.mjs';
import { commandFor, flagsFor, repoRoot } from './lib/runner.mjs';
import { loadDailyBenches, preludePath } from './lib/suite.mjs';

const { runtimes } = JSON.parse(readFileSync(arg('--plan'), 'utf8'));
const d8Root = resolve(arg('--d8-root'));
const benches = loadDailyBenches(arg('--filter', ''));
const config = { samples: 1, warmupSamples: 0, minSampleMs: 0 };
const pending = benches.flatMap((bench) => runtimes.map((runtime) => ({ bench, runtime })));
const failures = [];

async function drain() {
  for (let next = pending.pop(); next; next = pending.pop()) {
    const { bench, runtime } = next;
    const { bin, harness } = commandFor(d8Root, runtime.version);
    const job = { config, ...(bench.caseName ? { prelude: preludePath, caseName: bench.caseName } : {}) };
    try {
      await promisify(execFile)(bin, [
        ...flagsFor(runtime.version, bench.d8Flags),
        harness,
        '--',
        resolve(repoRoot, bench.file),
        JSON.stringify(job),
      ], { timeout: 60_000 });
    } catch (error) {
      const output = `${error.stdout ?? ''}${error.stderr ?? ''}`.trim() || String(error);
      failures.push(`${bench.name}; ${runtime.label}; ${output.split('\n')[0].slice(0, 200)}`);
    }
  }
}

await Promise.all(Array.from({ length: availableParallelism() }, drain));
for (const failure of failures.sort()) {
  console.error(failure);
}
console.log(`${benches.length} benches on ${runtimes.length} runtimes, ${failures.length} failures`);
process.exitCode = failures.length > 0 ? 1 : 0;
