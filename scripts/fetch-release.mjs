#!/usr/bin/env node

import { execFileSync } from 'node:child_process';
import { chmodSync, copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

import { arg } from './lib/args.mjs';

const RELEASES = {
  node: ({ resolved }) => {
    const name = `node-${resolved}-${process.platform}-${process.arch}`;
    return { url: `https://nodejs.org/dist/${resolved}/${name}.tar.gz`, binary: join(name, 'bin', 'node') };
  },
  bun: ({ resolved }) => {
    const name = `bun-${process.platform}-${process.arch === 'arm64' ? 'aarch64' : process.arch}`;
    return {
      url: `https://github.com/oven-sh/bun/releases/download/${resolved}/${name}.zip`,
      binary: join(name, 'bun'),
    };
  },
};

function fetchRelease(version, outDir) {
  const { url, binary } = RELEASES[version.kind](version);
  const workDir = mkdtempSync(join(tmpdir(), 'release-'));
  const archive = join(workDir, 'archive');
  try {
    execFileSync('curl', ['-fsSL', '--retry', '3', '-o', archive, url], { stdio: 'inherit' });
    if (url.endsWith('.zip')) {
      execFileSync('unzip', ['-q', archive, '-d', workDir], { stdio: 'inherit' });
    } else {
      execFileSync('tar', ['-xzf', archive, '-C', workDir], { stdio: 'inherit' });
    }
    mkdirSync(outDir, { recursive: true });
    copyFileSync(join(workDir, binary), join(outDir, version.kind));
    chmodSync(join(outDir, version.kind), 0o755);
    execFileSync(join(outDir, version.kind), ['--version'], { stdio: 'inherit' });
  } finally {
    rmSync(workDir, { recursive: true });
  }
}

if (process.argv.includes('--plan')) {
  const { runtimes } = JSON.parse(readFileSync(arg('--plan'), 'utf8'));
  for (const { version } of runtimes.filter((runtime) => runtime.version.kind in RELEASES)) {
    fetchRelease(version, resolve(arg('--d8-root'), `d8-${version.key}`));
  }
} else {
  fetchRelease({ kind: arg('--kind'), resolved: arg('--resolved') }, resolve(arg('--out')));
}
