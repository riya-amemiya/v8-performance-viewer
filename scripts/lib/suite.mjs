import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import vm from 'node:vm';

import { loadBenches } from '../plan.mjs';
import { loadBuildBenches } from './builds.mjs';
import { repoRoot } from './runner.mjs';

const suiteRoot = join(repoRoot, 'suite');
export const preludePath = join(suiteRoot, 'lib.js');
export const suiteConfig = JSON.parse(readFileSync(join(suiteRoot, 'config.json'), 'utf8'));

function suiteFiles() {
  return readdirSync(suiteRoot, { withFileTypes: true, recursive: true })
    .filter((entry) => entry.isFile() && entry.name.endsWith('.js'))
    .map((entry) => join(entry.parentPath, entry.name))
    .filter((file) => file !== preludePath)
    .sort();
}

export function loadSuiteCases() {
  const cases = suiteFiles().flatMap((file) => {
    const context = vm.createContext({});
    vm.runInContext(readFileSync(preludePath, 'utf8'), context, { filename: preludePath });
    vm.runInContext(readFileSync(file, 'utf8'), context, { filename: file });
    return vm.runInContext('suiteCases', context).map((entry) => ({
      ...JSON.parse(JSON.stringify(entry)),
      file: relative(repoRoot, file),
      caseName: entry.name,
      create: entry.create,
    }));
  });
  const names = new Set();
  for (const { name } of cases) {
    if (names.has(name)) {
      throw new Error(`suite case "${name}" is defined twice`);
    }
    names.add(name);
  }
  return cases;
}

export function targetOf(bench) {
  return join(repoRoot, bench.module ?? bench.file);
}

export function jobFor(bench, config) {
  return {
    config,
    ...(bench.caseName ? { prelude: preludePath, caseName: bench.caseName } : {}),
    ...(bench.module ? { module: true } : {}),
  };
}

export function loadDailyBenches(filter) {
  const suiteBenches = loadSuiteCases().map(({ create, ...bench }) => bench);
  const patchBenches = loadBenches('').map((bench) => ({
    name: bench.name,
    category: 'patches',
    group: 'patches',
    title: 'V8 patch benches',
    label: bench.name.replace(/-[0-9a-f]{8}$/, ''),
    file: join(bench.dir, bench.bench),
    d8Flags: bench.d8Flags,
  }));
  return [...suiteBenches, ...patchBenches, ...loadBuildBenches()].filter((bench) => bench.name.includes(filter));
}
