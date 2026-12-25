#!/usr/bin/env node

import { loadSuiteCases } from './lib/suite.mjs';

const cases = loadSuiteCases();
const failures = [];
for (const { name, create, async } of cases) {
  try {
    const run = create();
    await run();
    const result = run();
    if ((typeof result?.then === 'function') !== async) failures.push(`${name} has the wrong async setting`);
    if ((await result) === undefined) failures.push(`${name} returns undefined`);
  } catch (error) {
    failures.push(`${name} throws ${error}`);
  }
}

for (const failure of failures) {
  console.error(failure);
}
for (const [group, members] of Object.entries(Object.groupBy(cases, ({ category, group }) => `${category}/${group}`))) {
  console.log(`${group} ${members.length}`);
}
console.log(`${cases.length} suite cases, ${failures.length} failures`);
process.exitCode = failures.length > 0 ? 1 : 0;
