#!/usr/bin/env node

import { loadSuiteCases } from './lib/suite.mjs';

const cases = loadSuiteCases();
const failures = cases.flatMap(({ name, create }) => {
  try {
    const run = create();
    run();
    return run() === undefined ? [`${name} returns undefined`] : [];
  } catch (error) {
    return [`${name} throws ${error}`];
  }
});

for (const failure of failures) {
  console.error(failure);
}
for (const [group, members] of Object.entries(Object.groupBy(cases, ({ category, group }) => `${category}/${group}`))) {
  console.log(`${group} ${members.length}`);
}
console.log(`${cases.length} suite cases, ${failures.length} failures`);
process.exitCode = failures.length > 0 ? 1 : 0;
