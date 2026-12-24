import { chartTable, drawChart } from '../lib/chart';
import type { ChartSpec } from '../lib/chart';
import { loadSite, seriesColor, versionLabel } from '../lib/data';
import type { Bench, Metric, Site } from '../lib/data';
import { byId, html, lineKey } from '../lib/dom';
import { formatRatio, formatterFor, formatTime } from '../lib/format';
import { hideTooltip, showTooltip } from '../lib/tooltip';

const KINDS = ['packed-smi', 'packed-double', 'packed-object', 'packed-string', 'holey-smi', 'holey-double', 'holey-object', 'dictionary-smi'];
const MIN_KINDS_PER_ROW = 3;
const trendsUrl = `${import.meta.env.BASE_URL.replace(/\/$/, '')}/`;

function cellStyle(ratio: number): string {
  const strength = Math.min(Math.abs(Math.log2(ratio)), 1) * 55;
  return `background:color-mix(in oklab, var(--${ratio < 1 ? 'better' : 'worse'}) ${strength.toFixed(0)}%, var(--neutral))`;
}

function start(site: Site): void {
  const subject = byId<HTMLSelectElement>('subject');
  const reference = byId<HTMLSelectElement>('reference');
  const arrayGroups = site.groups.filter(({ category }) => category === 'array');
  const arrayBenches = site.benches.filter(({ group }) => arrayGroups.some(({ id }) => id === group));

  for (const [select, chosen] of [
    [subject, 0],
    [reference, site.baseline],
  ] as const) {
    select.replaceChildren(...site.runtimes.map(({ label }, i) => html('option', { value: i, selected: i === chosen }, label)));
    select.addEventListener('change', renderMatrix);
  }
  for (const input of document.querySelectorAll('input[name="metric"]')) {
    input.addEventListener('change', renderMatrix);
  }

  function cell(bench: Bench | undefined): HTMLElement {
    const metric = document.querySelector<HTMLInputElement>('input[name="metric"]:checked')!.value as Metric;
    const ours = bench?.[metric][Number(subject.value)] ?? null;
    const theirs = bench?.[metric][Number(reference.value)] ?? null;
    if (!bench || ours === null || theirs === null) return html('td', { class: 'matrix-missing' }, '');
    const ratio = ours / theirs;
    const link = html('a', { href: `${trendsUrl}?${new URLSearchParams({ group: bench.group, bench: bench.name, metric })}`, style: cellStyle(ratio) }, formatRatio(ratio));
    const describe = () => {
      const box = link.getBoundingClientRect();
      const format = formatterFor(metric, false);
      const versions = site.days.at(-1)!.versions;
      showTooltip(
        [
          html('p', { class: 'tooltip-title' }, bench.label),
          html(
            'div',
            { class: 'tooltip-rows' },
            ...[
              [Number(subject.value), ours],
              [Number(reference.value), theirs],
            ].flatMap(([runtime, value]) => [
              lineKey(seriesColor(site.runtimes[runtime].id)),
              html('strong', {}, format(value)),
              html('span', {}, site.runtimes[runtime].label, html('small', {}, versionLabel(versions[runtime]))),
            ]),
          ),
        ],
        box.right,
        box.top + box.height / 2,
      );
    };
    link.addEventListener('pointerenter', describe);
    link.addEventListener('focus', describe);
    link.addEventListener('pointerleave', hideTooltip);
    link.addEventListener('blur', hideTooltip);
    return html('td', {}, link);
  }

  function renderMatrix(): void {
    byId('matrix').replaceChildren(
      html('thead', {}, html('tr', {}, html('th', { scope: 'col' }, 'Operation'), ...KINDS.map((kind) => html('th', { scope: 'col' }, kind.replace('-', ' '))))),
      ...arrayGroups.flatMap(({ id, title }) => {
        const rows = [
          ...Map.groupBy(
            arrayBenches.filter(({ group, kind }) => group === id && kind !== undefined),
            ({ method, variant, size }) => [method, variant, size === undefined ? undefined : `n=${size}`].filter(Boolean).join(', '),
          ),
        ].filter(([, members]) => members.length >= MIN_KINDS_PER_ROW);
        return rows.length === 0
          ? []
          : [
              html(
                'tbody',
                {},
                html('tr', {}, html('th', { scope: 'rowgroup', colspan: KINDS.length + 1, class: 'matrix-group' }, title)),
                ...rows.map(([label, members]) =>
                  html('tr', {}, html('th', { scope: 'row' }, label), ...KINDS.map((kind) => cell(members.find((bench) => bench.kind === kind)))),
                ),
              ),
            ];
      }),
    );
  }

  function scalingSpec(method: string, members: Bench[]): ChartSpec {
    const sorted = members.toSorted((a, b) => a.size! - b.size!);
    const sizes = sorted.map(({ size }) => size!);
    const versions = site.days.at(-1)!.versions;
    return {
      description: `${method}, time per element by array length`,
      xLabel: 'Array length',
      xs: sizes.map(Math.log2),
      xDomain: [Math.log2(sizes[0]), Math.log2(sizes.at(-1)!)],
      xTicks: sizes.map((size) => ({ x: Math.log2(size), label: size >= 1024 ? `${size / 1024}K` : String(size) })),
      titles: sizes.map((size) => `${size.toLocaleString('en')} elements`),
      series: site.runtimes.map(({ id, label }, runtime) => ({
        label,
        color: seriesColor(id),
        values: sorted.map(({ time, size }) => (time[runtime] === null ? null : time[runtime] / size!)),
        details: sizes.map(() => versionLabel(versions[runtime])),
      })),
      format: formatTime,
      height: 190,
    };
  }

  const scaling = Map.groupBy(
    arrayBenches.filter(({ group }) => group === 'array-scaling'),
    ({ method }) => method!,
  );
  const plots = [...scaling].map(([method, members]) => {
    const spec = scalingSpec(method, members);
    const plot = html('div', { class: 'plot' });
    return {
      plot,
      spec,
      card: html(
        'li',
        { class: 'card' },
        html('h3', {}, method),
        plot,
        html('details', {}, html('summary', {}, 'Values as a table'), chartTable(spec)),
      ),
    };
  });
  const drawPlots = () => {
    for (const { plot, spec } of plots) drawChart(plot, spec);
  };
  byId('scaling').replaceChildren(...plots.map(({ card }) => card));
  byId('scaling-legend').replaceChildren(...site.runtimes.map(({ id, label }) => html('li', {}, lineKey(seriesColor(id)), label)));
  window.addEventListener('resize', drawPlots);

  renderMatrix();
  drawPlots();
}

loadSite().then(
  (site) => {
    byId('sample-banner').hidden = !site.sample;
    if (site.days.length === 0 || site.benches.length === 0) {
      byId('no-data').hidden = false;
      return;
    }
    byId('app').hidden = false;
    start(site);
  },
  (error) => {
    byId('load-error').hidden = false;
    byId('load-error').textContent = `The measurements could not be loaded. ${error.message}. Reload the page to try again.`;
  },
);
