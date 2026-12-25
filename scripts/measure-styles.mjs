#!/usr/bin/env node

import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { cpus, tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { createInterface } from 'node:readline';
import { pathToFileURL } from 'node:url';

import { pageOf } from '../builds/cases.mjs';
import { arg } from './lib/args.mjs';
import { loadStyleBenches } from './lib/builds.mjs';
import { repoRoot, shuffled, stats } from './lib/runner.mjs';
import { suiteConfig } from './lib/suite.mjs';

const outDir = resolve(arg('--out'));
const profile = mkdtempSync(join(tmpdir(), 'chrome-'));

async function connect(url) {
  const socket = new WebSocket(url);
  const pending = new Map();
  socket.addEventListener('message', ({ data }) => {
    const { id, result, error } = JSON.parse(data);
    const settle = pending.get(id);
    if (!settle) return;
    pending.delete(id);
    if (error) settle.reject(new Error(error.message));
    else settle.resolve(result);
  });
  socket.addEventListener('close', () => {
    for (const { reject } of pending.values()) reject(new Error('Chrome closed the connection'));
  });
  await once(socket, 'open');
  return (method, params = {}, sessionId = undefined) =>
    new Promise((resolveCall, reject) => {
      const id = pending.size === 0 ? 1 : Math.max(...pending.keys()) + 1;
      pending.set(id, { resolve: resolveCall, reject });
      socket.send(JSON.stringify({ id, method, params, sessionId }));
    });
}

function measureInPage(html, css, { samples, warmupSamples, minSampleMs }) {
  document.body.innerHTML = html;
  const sheets = Array.from({ length: 2 }, () => new CSSStyleSheet());
  for (const sheet of sheets) sheet.replaceSync(css);
  const last = [...document.body.querySelectorAll('*')].at(-1);
  const operations = {
    parse: () => {
      const fresh = new CSSStyleSheet();
      fresh.replaceSync(css);
      return fresh.cssRules.length;
    },
    match: () => {
      sheets.reverse();
      document.adoptedStyleSheets = [sheets[0]];
      return getComputedStyle(last).color;
    },
  };
  const sampleOf = (operation, iterations) => {
    const start = performance.now();
    for (let i = 0; i < iterations; i++) operation();
    return performance.now() - start;
  };
  const iterationsFor = (operation, iterations = 1) =>
    sampleOf(operation, iterations) >= minSampleMs ? iterations : iterationsFor(operation, iterations * 2);
  return Object.fromEntries(
    Object.entries(operations).map(([measure, operation]) => {
      const iterations = iterationsFor(operation);
      for (let i = 0; i < warmupSamples; i++) sampleOf(operation, iterations);
      return [measure, Array.from({ length: samples }, () => (iterations * 1000) / sampleOf(operation, iterations))];
    }),
  );
}

async function measureSheet(call, html, css) {
  const { targetId } = await call('Target.createTarget', { url: 'about:blank' });
  const { sessionId } = await call('Target.attachToTarget', { targetId, flatten: true });
  const expression = `(${measureInPage})(${[html, css, suiteConfig.sampling].map((value) => JSON.stringify(value)).join(', ')})`;
  const { result, exceptionDetails } = await call('Runtime.evaluate', { expression, returnByValue: true }, sessionId);
  await call('Target.closeTarget', { targetId });
  if (exceptionDetails) throw new Error(exceptionDetails.exception?.description ?? exceptionDetails.text);
  return result.value;
}

const chrome = spawn(
  arg('--chrome', 'google-chrome'),
  ['--headless=new', '--no-sandbox', '--no-first-run', '--remote-debugging-port=0', `--user-data-dir=${profile}`, 'about:blank'],
  { stdio: ['ignore', 'ignore', 'pipe'] },
);
const collected = new Map(loadStyleBenches().map((bench) => [bench.name, { bench, samples: [] }]));
const sheets = [...Map.groupBy([...collected.values()], ({ bench }) => bench.css).values()];

try {
  const endpoint = await new Promise((resolveEndpoint, reject) => {
    chrome.on('error', reject);
    chrome.on('exit', (code) => reject(new Error(`Chrome ended with exit code ${code}`)));
    createInterface({ input: chrome.stderr }).on('line', (line) => {
      const match = /DevTools listening on (\S+)/.exec(line);
      if (match) resolveEndpoint(match[1]);
    });
  });
  const call = await connect(endpoint);
  const version = (await call('Browser.getVersion')).product.split('/')[1];
  const pages = new Map();
  for (const { bench } of collected.values()) {
    if (!pages.has(bench.method)) {
      pages.set(bench.method, (await import(pathToFileURL(pageOf(bench.method)))).default());
    }
  }
  for (const _round of Array(suiteConfig.rounds).keys()) {
    for (const entries of shuffled(sheets)) {
      const [{ bench }] = entries;
      const measured = await measureSheet(call, pages.get(bench.method), readFileSync(join(repoRoot, bench.css), 'utf8'));
      for (const entry of entries) entry.samples.push(...measured[entry.bench.kind]);
    }
  }
  const { id, label, spec } = suiteConfig.browser;
  const results = [...collected.values()].map(({ bench, samples }) => ({
    bench: bench.name,
    runtime: id,
    version: `chrome ${version}`,
    samples: samples.length,
    stats: stats(samples),
    peakRssBytes: null,
  }));
  for (const { bench, stats: { median } } of results) {
    console.log(`${bench}; ${(1e6 / median).toPrecision(4)} µs`);
  }
  mkdirSync(outDir, { recursive: true });
  writeFileSync(
    join(outDir, 'styles.json'),
    JSON.stringify({
      cpu: cpus()[0]?.model ?? null,
      runtimes: [{ id, label, spec, version: { resolved: version, sha: '' } }],
      results,
    }),
  );
} finally {
  chrome.removeAllListeners('exit');
  if (chrome.exitCode === null && chrome.pid !== undefined) {
    const exited = once(chrome, 'exit');
    chrome.kill();
    await exited;
  }
  rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
}
process.exit();
