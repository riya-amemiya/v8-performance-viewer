import type { ChartSpec } from './chart';
import { seriesColor, versionLabel } from './data';
import type { Bench, BenchSeries, Metric, Site } from './data';
import { dayNumber, formatDay, formatLongDay, formatterFor } from './format';

export interface TrendOptions {
  metric: Metric;
  relative: boolean;
  range: number | null;
  hidden: Set<string>;
  height: number;
}

export function trendSpec(site: Site, bench: Bench, series: BenchSeries, options: TrendOptions): ChartSpec {
  const { metric, relative, range, hidden, height } = options;
  const numbers = site.days.map(({ date }) => dayNumber(date));
  const latest = numbers.at(-1)!;
  const start = range === null ? numbers[0] : latest - range + 1;
  const kept = numbers.flatMap((day, i) => (day >= start ? [i] : []));
  const baseline = series[metric][site.baseline];
  const baselineLabel = site.runtimes[site.baseline].label;
  const span = latest - start;
  const tickCount = Math.min(span + 1, height > 200 ? 6 : 3);

  return {
    description: `${bench.label}, ${metric === 'time' ? 'time per operation' : 'peak memory'}${relative ? ` relative to ${baselineLabel}` : ''}, ${formatDay(start)} to ${formatDay(latest)}`,
    xLabel: 'Date',
    xs: kept.map((i) => numbers[i]),
    xDomain: [start, latest],
    xTicks:
      tickCount < 2
        ? [{ x: latest, label: formatDay(latest) }]
        : Array.from({ length: tickCount }, (_, i) => start + Math.round((span * i) / (tickCount - 1))).map((x) => ({ x, label: formatDay(x) })),
    titles: kept.map((i) => formatLongDay(site.days[i].date)),
    notes: kept.map((i) => {
      const cpu = series.cpu[i];
      return cpu === null ? '' : site.cpus[cpu];
    }),
    series: site.runtimes.flatMap(({ id, label }, runtime) =>
      hidden.has(id)
        ? []
        : [
            {
              label,
              color: seriesColor(id),
              values: kept.map((i) => {
                const value = series[metric][runtime][i];
                if (!relative || value === null) return value;
                return baseline[i] === null ? null : value / baseline[i];
              }),
              details: kept.map((i) => versionLabel(site.days[i].versions[runtime])),
            },
          ],
    ),
    format: formatterFor(metric, relative),
    height,
    reference: relative ? { value: 1, label: `${baselineLabel} = 1.00×` } : undefined,
  };
}
