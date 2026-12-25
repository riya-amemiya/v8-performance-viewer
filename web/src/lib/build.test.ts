import { expect, test } from 'bun:test';

import { buildTrendSpec, ratioToSource, slowdowns, sourceOf, toolList } from './build';
import type { Bench, Builds, BuildSet } from './data';

const bench = (variant: string, time: (number | null)[], kind?: string): Bench => ({
  name: `build-guards-${variant}`,
  group: 'build-guards',
  label: `guards, ${variant}`,
  method: 'guards',
  kind,
  variant,
  file: 'f.js',
  time,
  memory: [null, 5],
});
const source = bench('source', [100, 200]);
const slow = bench('slow', [150, 500]);
const even = bench('even', [101, null]);
const set: BuildSet = {
  runtimes: [
    { id: 'v8', label: 'V8 HEAD' },
    { id: 'node24', label: 'Node 24.x' },
  ],
  days: ['2026-12-23', '2026-12-24'].map((date) => ({ date, commit: null, run: null, versions: [null, null] })),
  pipelines: [
    { id: 'source', label: 'Source', stage: 'source', tools: [] },
    { id: 'slow', label: 'Slow', stage: 'minify', tools: ['rollup', 'terser'] },
  ],
  benches: [source, slow, even],
};
const builds: Builds = {
  sample: false,
  cpus: ['Test CPU'],
  tools: [{ rollup: '5.2.0', terser: '5.51.3' }, { rollup: '5.2.1' }],
  scripts: set,
  styles: set,
};

test('finds the source with the same group and measure', () => {
  const parse = bench('source', [1], 'parse');
  const match = bench('source', [1], 'match');
  expect(sourceOf({ ...set, benches: [parse, match] }, bench('less', [1], 'match'))).toBe(match);
  expect(sourceOf({ ...set, benches: [parse] }, bench('less', [1], 'match'))).toBeUndefined();
});

test('divides by the source on the same runtime', () => {
  expect(ratioToSource(set, slow, 'time', 1)).toBe(2.5);
  expect(ratioToSource(set, even, 'time', 1)).toBeNull();
  expect(ratioToSource(set, slow, 'memory', 0)).toBeNull();
  expect(ratioToSource({ ...set, benches: [slow] }, slow, 'time', 0)).toBeNull();
});

test('lists the worst runtime of every build at or over the threshold', () => {
  expect(slowdowns(set, 1.2)).toEqual([{ bench: slow, runtime: 1, ratio: 2.5 }]);
  expect(slowdowns(set, 1).map((entry) => entry.bench.variant)).toEqual(['slow', 'even']);
});

test('names tools with the versions of the day', () => {
  expect(toolList(set.pipelines[1], builds.tools[0])).toBe('rollup 5.2.0, terser 5.51.3');
  expect(toolList(set.pipelines[1], builds.tools[1])).toBe('rollup 5.2.1, terser unknown');
});

test('draws the ratio to the source for every day', () => {
  const memory = [
    [1, 1],
    [1, 1],
  ];
  const spec = buildTrendSpec(
    builds,
    set,
    slow,
    {
      built: { time: [[300, 150], [null, 500]], memory, cpu: [0, 0] },
      source: { time: [[100, 100], [200, null]], memory, cpu: [0, 0] },
    },
    { metric: 'time', height: 260 },
  );
  expect(spec.series.map(({ values }) => values)).toEqual([
    [3, 1.5],
    [null, null],
  ]);
  expect(spec.notes).toEqual(['rollup 5.2.0, terser 5.51.3', 'rollup 5.2.1, terser unknown']);
  expect(spec.reference).toEqual({ value: 1, label: 'Source = 1.00×' });
});
