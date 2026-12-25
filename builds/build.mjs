#!/usr/bin/env node

import { existsSync } from 'node:fs';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import { pathToFileURL } from 'node:url';

import { caseNames, entryOf, outputOf, outputRoot, sourceOf, styleNames } from './cases.mjs';
import { pipelinesFor, stylePipelines } from './pipelines.mjs';

const built = [];
const failures = [];

async function resultOf(file) {
  delete globalThis.run;
  await import(pathToFileURL(file));
  globalThis.run();
  return globalThis.run();
}

async function emit(name, id, language, create) {
  const file = outputOf(name, id, language);
  try {
    await mkdir(dirname(file), { recursive: true });
    await writeFile(file, await create());
    built.push(file);
  } catch (error) {
    failures.push(`${name}; ${id}; ${error}`);
  }
}

await rm(outputRoot, { recursive: true, force: true });
for (const name of caseNames) {
  await Promise.all(pipelinesFor(name).map(({ id, build }) => emit(name, id, 'js', () => build(entryOf(name)))));
}
for (const name of styleNames) {
  const css = await readFile(sourceOf(name, 'css'), 'utf8');
  await Promise.all(stylePipelines.map(({ id, build }) => emit(name, id, 'css', () => build(css))));
}

for (const name of caseNames) {
  const expected = await resultOf(sourceOf(name));
  for (const { id } of pipelinesFor(name).filter((pipeline) => existsSync(outputOf(name, pipeline.id)))) {
    const actual = await resultOf(outputOf(name, id)).catch(String);
    if (actual !== expected) {
      failures.push(`${name}; ${id}; returned ${actual} instead of ${expected}`);
      await rm(outputOf(name, id));
    }
  }
}

for (const failure of failures) {
  console.error(failure);
}
console.log(`${built.length} outputs, ${failures.length} failures`);
process.exitCode = failures.length > 0 ? 1 : 0;
