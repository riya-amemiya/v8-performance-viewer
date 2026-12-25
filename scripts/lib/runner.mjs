import { execFileSync, spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';

export const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const harnessPath = join(repoRoot, 'scripts', 'harness.js');
const hostHarnessPath = join(repoRoot, 'scripts', 'harness-host.js');

// Applied to every bench, so every version of every bench is measured under
// the same deterministic memory behavior; performance.now still reports real
// wall-clock time, so the measurement itself is not distorted.
//
// The fixed 64MB young generation, fixed heap growth, and disabled memory
// reducer make the GC schedule deterministic (the same determinism
// --predictable-gc-schedule provides, spelled out because V8 fatals when an
// explicit flag contradicts that flag's implied 4MB semi-space). The 64MB
// young generation is the load-bearing part: under the 4MB pin, an
// allocation-heavy bench scavenges every couple of run() calls and scavenge
// scheduling dominates the samples — array-alloc read 24-25% CV with a heavy
// tail; at 64MB it reads 2.0-3.3% CV with mean and median aligned, and the
// array-grow / array-fill / copy-within controls all sit at 0.9-3.3% CV
// (measured on a real 15.2 d8, three runs per condition).
//
// --no-allocation-site-pretenuring pins allocations to the young generation.
// Allocation-site feedback otherwise flips constructor allocations between
// young and old space mid-measurement, which is bimodal by nature: run-to-run
// medians spread 23% with pretenuring enabled and 1.5% without.
const DEFAULT_D8_FLAGS = [
  '--min-semi-space-size=64',
  '--max-semi-space-size=64',
  '--heap-growing-percent=30',
  '--no-memory-reducer',
  '--no-allocation-site-pretenuring',
];

const REMOVED_AT_HEAD = ['--no-allocation-site-pretenuring'];

export function flagsFor(version, extraFlags = []) {
  if (version.kind === 'bun') return [];
  const supported = DEFAULT_D8_FLAGS.filter((flag) => version.kind !== 'head' || !REMOVED_AT_HEAD.includes(flag));
  return [...supported, ...extraFlags];
}

export function commandFor(d8Root, version) {
  const binary = version.kind === 'bun' || version.kind === 'node' ? version.kind : 'd8';
  return {
    bin: join(d8Root, `d8-${version.key}`, binary),
    harness: binary === 'd8' ? harnessPath : hostHarnessPath,
  };
}

export function runHarness(d8Root, version, flags, benchFile, job = {}) {
  const { bin, harness } = commandFor(d8Root, version);
  const output = execFileSync(bin, [...flags, harness, '--', benchFile, JSON.stringify(job)], {
    encoding: 'utf8',
    timeout: 15 * 60_000,
    maxBuffer: 16 * 1024 * 1024,
  });
  const line = output
    .split('\n')
    .reverse()
    .find((l) => l.startsWith('V8BENCH_RESULT '));
  if (!line) {
    throw new Error(`no V8BENCH_RESULT line in d8 output:\n${output}`);
  }
  const result = JSON.parse(line.slice('V8BENCH_RESULT '.length));
  if (result.error) {
    throw new Error(`harness reported an error; ${result.error}`);
  }
  return result;
}

function peakRssBytes(pid) {
  const match = /^VmHWM:\s+(\d+) kB$/m.exec(readFileSync(`/proc/${pid}/status`, 'utf8'));
  if (!match) {
    throw new Error(`no VmHWM in /proc/${pid}/status`);
  }
  return Number(match[1]) * 1024;
}

export function measurePeakRss(d8Root, version, flags, benchFile, job) {
  const { bin, harness } = commandFor(d8Root, version);
  return new Promise((resolvePeak, reject) => {
    const child = spawn(bin, [...flags, harness, '--', benchFile, JSON.stringify(job)], {
      stdio: ['pipe', 'pipe', 'ignore'],
      timeout: 5 * 60_000,
    });
    child.on('error', reject);
    child.stdin.on('error', () => {});
    child.on('close', (code) => reject(new Error(`memory run ended with exit code ${code} before reporting`)));
    createInterface({ input: child.stdout }).on('line', (line) => {
      if (line.startsWith('V8BENCH_RESULT ')) {
        reject(new Error(line.slice('V8BENCH_RESULT '.length)));
      }
      if (line === 'V8BENCH_MEMORY_READY') {
        try {
          resolvePeak(peakRssBytes(child.pid));
        } catch (error) {
          reject(error);
        }
        child.stdin.end('\n');
      }
    });
  });
}

export function stats(values) {
  const sorted = values.slice().sort((a, b) => a - b);
  const mean = sorted.reduce((sum, v) => sum + v, 0) / sorted.length;
  const half = Math.floor(sorted.length / 2);
  const median = sorted.length % 2 === 0 ? (sorted[half - 1] + sorted[half]) / 2 : sorted[half];
  const variance = sorted.reduce((sum, v) => sum + (v - mean) ** 2, 0) / sorted.length;
  const stddev = Math.sqrt(variance);
  return {
    mean,
    median,
    stddev,
    min: sorted[0],
    max: sorted[sorted.length - 1],
    cv: mean === 0 ? 0 : stddev / mean,
  };
}

export function shuffled(items) {
  const order = items.slice();
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  return order;
}
