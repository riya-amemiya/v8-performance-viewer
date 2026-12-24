import { expect, test } from 'bun:test';

import type { Bench, BenchSeries, Site } from './data';
import { trendSpec } from './trend';

const dates = ['2026-12-01', '2026-12-20', '2026-12-23', '2026-12-24'];
const site: Site = {
  sample: false,
  baseline: 1,
  runtimes: [
    { id: 'v8', label: 'V8 HEAD' },
    { id: 'node24', label: 'Node 24.x' },
  ],
  cpus: ['Test CPU'],
  days: dates.map((date, i) => ({
    date,
    commit: null,
    run: null,
    versions: [
      { resolved: 'main@abcdef0123', sha: 'abcdef0123456789', version: `16.3.${i}` },
      i === 0 ? null : { resolved: 'v24.24.0', sha: '1', version: 'node 24.24.0 (V8 13.6)' },
    ],
  })),
  groups: [],
  benches: [],
  movers: [],
};
const bench: Bench = { name: 'a', group: 'g', label: 'indexOf', file: 'f.js', time: [], memory: [] };
const series: BenchSeries = {
  time: [
    [10, 20, 30, 40],
    [null, 10, null, 20],
  ],
  memory: [
    [1, 2, 3, 4],
    [1, 1, 1, 2],
  ],
  cpu: [null, 0, 0, 0],
};
const options = { metric: 'time', relative: false, range: 7, hidden: new Set<string>(), height: 170 } as const;

test('keeps the days of the range that ends at the latest run', () => {
  const spec = trendSpec(site, bench, series, options);
  expect(spec.titles).toEqual(['Dec 20, 2026', 'Dec 23, 2026', 'Dec 24, 2026']);
  expect(spec.xDomain[1] - spec.xDomain[0]).toBe(6);
  expect(spec.reference).toBeUndefined();
});

test('spans every recorded day without a range', () => {
  expect(trendSpec(site, bench, series, { ...options, range: null }).series[0].values).toEqual([10, 20, 30, 40]);
});

test('names the version and CPU of every point', () => {
  const spec = trendSpec(site, bench, series, { ...options, range: null });
  expect(spec.series[0].details[3]).toBe('16.3.3 at abcdef0');
  expect(spec.series[1].details).toEqual(['not measured', '24.24.0 (V8 13.6)', '24.24.0 (V8 13.6)', '24.24.0 (V8 13.6)']);
  expect(spec.notes).toEqual(['', 'Test CPU', 'Test CPU', 'Test CPU']);
});

test('divides by the baseline and skips days without one', () => {
  const spec = trendSpec(site, bench, series, { ...options, relative: true });
  expect(spec.series[0].values).toEqual([2, null, 2]);
  expect(spec.series[1].values).toEqual([1, null, 1]);
  expect(spec.reference).toEqual({ value: 1, label: 'Node 24.x = 1.00×' });
});

test('leaves out hidden runtimes and reads the chosen metric', () => {
  const spec = trendSpec(site, bench, series, { ...options, metric: 'memory', hidden: new Set(['v8']) });
  expect(spec.series.map(({ label }) => label)).toEqual(['Node 24.x']);
  expect(spec.series[0].values).toEqual([1, 1, 2]);
});

test('a single recorded day has one tick', () => {
  const spec = trendSpec(site, bench, series, { ...options, range: 1, height: 260 });
  expect(spec.xTicks).toHaveLength(1);
  expect(spec.xs).toHaveLength(1);
});
