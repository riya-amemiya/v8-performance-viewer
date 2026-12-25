#!/usr/bin/env node

import { mkdirSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';

import { arg } from './lib/args.mjs';
import { readBuildOutputs, readToolVersions } from './lib/builds.mjs';
import { openDb, recordComparisons, recordRun } from './lib/db.mjs';

function readJsonFiles(root) {
  return readdirSync(root, { withFileTypes: true, recursive: true })
    .filter((entry) => entry.isFile() && entry.name.endsWith('.json'))
    .map((entry) => JSON.parse(readFileSync(join(entry.parentPath, entry.name), 'utf8')));
}

const dbPath = resolve(arg('--db', 'data/history.sqlite'));
mkdirSync(dirname(dbPath), { recursive: true });
const db = openDb(dbPath);

if (process.argv.includes('--comparisons')) {
  const results = readJsonFiles(resolve(arg('--comparisons')));
  recordComparisons(db, results);
  console.log(`recorded ${results.length} comparisons`);
}
if (process.argv.includes('--measurements')) {
  const count = recordRun(db, {
    plan: JSON.parse(readFileSync(arg('--plan'), 'utf8')),
    shards: readJsonFiles(resolve(arg('--measurements'))),
    tools: readToolVersions(),
    outputs: readBuildOutputs(),
    commit: process.env.GITHUB_SHA,
    githubRunId: process.env.GITHUB_RUN_ID,
  });
  console.log(`recorded ${count} measurements`);
}
db.close();
