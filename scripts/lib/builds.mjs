import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, extname, join, relative } from 'node:path';

import { caseNames, outputOf, sourceOf, styleNames } from '../../builds/cases.mjs';
import { pipelinesFor, stylePipelines } from '../../builds/pipelines.mjs';
import { repoRoot } from './runner.mjs';

export const SOURCE = 'source';
export const STYLE_MEASURES = ['parse', 'match'];

const withSource = (pipelines) => [{ id: SOURCE, label: 'Source', stage: SOURCE, tools: [] }, ...pipelines];
const fromRoot = (file) => relative(repoRoot, file);

export function loadBuildBenches() {
  return caseNames.flatMap((name) =>
    withSource(pipelinesFor(name)).map(({ id, label }) => ({
      name: `build-${name}-${id}`,
      category: 'build',
      group: `build-${name}`,
      title: name,
      label: `${name}, ${label}`,
      method: name,
      variant: id,
      file: fromRoot(sourceOf(name)),
      module: fromRoot(id === SOURCE ? sourceOf(name) : outputOf(name, id)),
    })),
  );
}

export function loadStyleBenches() {
  return styleNames.flatMap((name) =>
    withSource(stylePipelines).flatMap(({ id, label }) =>
      STYLE_MEASURES.map((measure) => ({
        name: `style-${name}-${id}-${measure}`,
        category: 'style',
        group: `style-${name}`,
        title: name,
        label: `${name}, ${label}, ${measure}`,
        method: name,
        kind: measure,
        variant: id,
        file: fromRoot(sourceOf(name, 'css')),
        css: fromRoot(id === SOURCE ? sourceOf(name, 'css') : outputOf(name, id, 'css')),
      })),
    ),
  );
}

export function describePipelines(pipelines) {
  return withSource(pipelines).map(({ id, label, stage, tools }) => ({ id, label, stage, tools }));
}

export function readToolVersions() {
  return Object.entries(JSON.parse(readFileSync(join(repoRoot, 'builds', 'package.json'), 'utf8')).dependencies).map(([name, version]) => ({
    name,
    version,
  }));
}

export function readSource({ file }) {
  const directory = join(repoRoot, dirname(file));
  const extensions = extname(file) === '.css' ? ['.css'] : ['.js', '.cjs'];
  return readdirSync(directory)
    .filter((name) => extensions.includes(extname(name)))
    .map((name) => `/* ${name} */\n${readFileSync(join(directory, name), 'utf8')}`)
    .join('\n');
}

export function readBuildOutputs() {
  return [...loadBuildBenches(), ...loadStyleBenches()].flatMap(({ name, variant, module, css }) => {
    const file = join(repoRoot, module ?? css);
    return variant !== SOURCE && existsSync(file) ? [{ bench: name, code: readFileSync(file, 'utf8') }] : [];
  });
}
