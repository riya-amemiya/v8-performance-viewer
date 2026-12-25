import type { ChartSpec } from './chart';
import type { Bench, BenchSeries, Builds, BuildSet, Metric, Pipeline } from './data';
import { formatRatio } from './format';
import { trendSpec } from './trend';

export const SOURCE = 'source';

export interface Slowdown {
  bench: Bench;
  runtime: number;
  ratio: number;
}

export function sourceOf(set: BuildSet, bench: Bench): Bench | undefined {
  return set.benches.find(({ group, kind, variant }) => group === bench.group && kind === bench.kind && variant === SOURCE);
}

export function ratioToSource(set: BuildSet, bench: Bench, metric: Metric, runtime: number): number | null {
  const built = bench[metric][runtime] ?? null;
  const source = sourceOf(set, bench)?.[metric][runtime] ?? null;
  return built === null || source === null ? null : built / source;
}

export function slowdowns(set: BuildSet, threshold: number): Slowdown[] {
  return set.benches
    .flatMap((bench) => {
      const ratios = set.runtimes.flatMap((_, runtime) => {
        const ratio = ratioToSource(set, bench, 'time', runtime);
        return ratio === null || bench.variant === SOURCE ? [] : [{ bench, runtime, ratio }];
      });
      const worst = ratios.toSorted((a, b) => b.ratio - a.ratio)[0];
      return worst && worst.ratio >= threshold ? [worst] : [];
    })
    .sort((a, b) => b.ratio - a.ratio);
}

export function toolList({ tools }: Pipeline, versions: Record<string, string>): string {
  return tools.map((name) => `${name} ${versions[name] ?? 'unknown'}`).join(', ');
}

export function buildTrendSpec(
  builds: Builds,
  set: BuildSet,
  bench: Bench,
  series: { built: BenchSeries; source: BenchSeries },
  options: { metric: Metric; height: number },
): ChartSpec {
  const { metric, height } = options;
  const pipeline = set.pipelines.find(({ id }) => id === bench.variant)!;
  const divided = series.built[metric].map((values, runtime) =>
    values.map((value, day) => {
      const source = series.source[metric][runtime][day];
      return value === null || source === null ? null : value / source;
    }),
  );
  const spec = trendSpec(
    { sample: builds.sample, baseline: 0, runtimes: set.runtimes, cpus: builds.cpus, days: set.days, groups: [], benches: [], movers: [] },
    bench,
    { ...series.built, [metric]: divided },
    { metric, relative: false, range: null, hidden: new Set(), height },
  );
  return {
    ...spec,
    description: `${spec.description}, relative to the source`,
    notes: builds.tools.map((versions) => toolList(pipeline, versions)),
    format: formatRatio,
    reference: { value: 1, label: 'Source = 1.00×' },
  };
}
