import { html, lineKey, svg } from './dom';
import { hideTooltip, showTooltip } from './tooltip';

export interface ChartSeries {
  label: string;
  color: string;
  values: (number | null)[];
  details: string[];
}

export interface ChartSpec {
  description: string;
  xLabel: string;
  xs: number[];
  xDomain: [number, number];
  xTicks: { x: number; label: string }[];
  titles: string[];
  notes?: string[];
  series: ChartSeries[];
  format: (value: number) => string;
  height: number;
  reference?: { value: number; label: string };
}

const LOG_SCALE_FROM = 12;
const MARGIN = { top: 10, right: 12, bottom: 24, left: 58 };

function linearTicks(low: number, high: number): number[] {
  const rough = (high - low) / 3;
  const magnitude = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 5, 10].map((factor) => factor * magnitude).find((size) => size >= rough)!;
  const first = Math.ceil(low / step);
  return Array.from({ length: Math.floor(high / step) - first + 1 }, (_, i) => (first + i) * step);
}

function logTicks(low: number, high: number): number[] {
  const first = Math.ceil(Math.log10(low));
  const powers = Array.from({ length: Math.floor(Math.log10(high)) - first + 1 }, (_, i) => 10 ** (first + i));
  return powers.filter((_, i) => i % Math.ceil(powers.length / 4) === 0);
}

function verticalScale(values: number[], height: number) {
  const smallest = Math.min(...values);
  const largest = Math.max(...values);
  const logarithmic = smallest > 0 && largest / smallest > LOG_SCALE_FROM;
  const padding = (largest - smallest) * 0.08 || largest * 0.1 || 1;
  const low = logarithmic ? smallest / 1.2 : Math.max(0, smallest - padding);
  const high = logarithmic ? largest * 1.2 : largest + padding;
  const project = logarithmic ? Math.log : (value: number) => value;
  const plotHeight = height - MARGIN.top - MARGIN.bottom;
  return {
    logarithmic,
    ticks: logarithmic ? logTicks(low, high) : linearTicks(low, high),
    y: (value: number) => MARGIN.top + plotHeight * (1 - (project(value) - project(low)) / (project(high) - project(low))),
  };
}

function linePath(values: (number | null)[], x: (index: number) => number, y: (value: number) => number): string {
  return values
    .map((value, i) => (value === null ? '' : `${i > 0 && values[i - 1] !== null ? 'L' : 'M'}${x(i).toFixed(1)} ${y(value).toFixed(1)}`))
    .join('');
}

function isIsolated(values: (number | null)[], index: number): boolean {
  return values[index] !== null && (values[index - 1] ?? null) === null && (values[index + 1] ?? null) === null;
}

export function drawChart(host: HTMLElement, spec: ChartSpec): void {
  const width = host.clientWidth;
  if (width === 0) return;
  const { height, series, format, xs, xDomain, reference } = spec;
  const present = series.flatMap(({ values }) => values.filter((value) => value !== null));
  if (present.length === 0) {
    host.replaceChildren(html('p', { class: 'chart-empty', style: `min-height:${height}px` }, 'No measurements in this range.'));
    return;
  }

  const plotWidth = width - MARGIN.left - MARGIN.right;
  const position = (value: number) =>
    MARGIN.left + (xDomain[1] === xDomain[0] ? plotWidth / 2 : ((value - xDomain[0]) / (xDomain[1] - xDomain[0])) * plotWidth);
  const x = (index: number) => position(xs[index]);
  const { y, ticks, logarithmic } = verticalScale(reference ? [...present, reference.value] : present, height);
  const right = width - MARGIN.right;
  const bottom = height - MARGIN.bottom;

  const cursor = svg('g', { class: 'chart-cursor', visibility: 'hidden' });
  const root = svg(
    'svg',
    { viewBox: `0 0 ${width} ${height}`, height, tabindex: 0, role: 'img', 'aria-label': spec.description },
    ...ticks.flatMap((tick) => [
      svg('line', { class: 'chart-grid', x1: MARGIN.left, x2: right, y1: y(tick), y2: y(tick) }),
      svg('text', { class: 'chart-tick', x: MARGIN.left - 8, y: y(tick), 'text-anchor': 'end', 'dominant-baseline': 'middle' }, format(tick)),
    ]),
    ...spec.xTicks.map(({ x: tick, label }, i) =>
      svg(
        'text',
        {
          class: 'chart-tick',
          x: position(tick),
          y: height - 6,
          'text-anchor': spec.xTicks.length > 1 && i === spec.xTicks.length - 1 ? 'end' : spec.xTicks.length > 1 && i === 0 ? 'start' : 'middle',
        },
        label,
      ),
    ),
    ...(reference
      ? [
          svg('line', { class: 'chart-reference', x1: MARGIN.left, x2: right, y1: y(reference.value), y2: y(reference.value) }),
          svg('text', { class: 'chart-tick', x: right, y: y(reference.value) - 5, 'text-anchor': 'end' }, reference.label),
        ]
      : []),
    ...(logarithmic ? [svg('text', { class: 'chart-tick', x: MARGIN.left + 4, y: MARGIN.top + 4 }, 'log scale')] : []),
    ...series.flatMap(({ color, values }) => [
      svg('path', { class: 'chart-line', d: linePath(values, x, y), stroke: color }),
      ...values.flatMap((value, i) =>
        value !== null && isIsolated(values, i) ? [svg('circle', { class: 'chart-dot', cx: x(i), cy: y(value), r: 4, fill: color })] : [],
      ),
    ]),
    cursor,
  );

  const measuredIndexes = xs.flatMap((_, i) => (series.some(({ values }) => values[i] !== null) ? [i] : []));

  function pointAt(index: number, anchorY?: number): void {
    const rows = series
      .flatMap(({ label, color, values, details }) => {
        const value = values[index];
        return value === null ? [] : [{ label, color, value, detail: details[index] }];
      })
      .sort((a, b) => b.value - a.value);
    cursor.replaceChildren(
      svg('line', { x1: x(index), x2: x(index), y1: MARGIN.top, y2: bottom }),
      ...rows.map(({ color, value }) => svg('circle', { class: 'chart-dot', cx: x(index), cy: y(value), r: 4, fill: color })),
    );
    cursor.setAttribute('visibility', 'visible');
    root.dataset.index = String(index);

    const box = root.getBoundingClientRect();
    showTooltip(
      [
        html('p', { class: 'tooltip-title' }, spec.titles[index]),
        html(
          'div',
          { class: 'tooltip-rows' },
          ...rows.flatMap(({ label, color, value, detail }) => [
            lineKey(color),
            html('strong', {}, format(value)),
            html('span', {}, label, html('small', {}, detail)),
          ]),
        ),
        ...(spec.notes?.[index] ? [html('p', { class: 'tooltip-note' }, spec.notes[index])] : []),
      ],
      box.left + x(index),
      anchorY ?? box.top + height / 2,
    );
  }

  function clear(): void {
    cursor.setAttribute('visibility', 'hidden');
    delete root.dataset.index;
    hideTooltip();
  }

  function followPointer(event: PointerEvent): void {
    const pointer = event.clientX - root.getBoundingClientRect().left;
    pointAt(
      measuredIndexes.reduce((nearest, i) => (Math.abs(x(i) - pointer) < Math.abs(x(nearest) - pointer) ? i : nearest)),
      event.clientY,
    );
  }

  root.addEventListener('pointerdown', followPointer);
  root.addEventListener('pointermove', followPointer);
  root.addEventListener('pointerleave', (event) => {
    if (event.pointerType !== 'touch') clear();
  });
  root.addEventListener('focus', () => {
    if (root.matches(':focus-visible')) pointAt(measuredIndexes.at(-1)!);
  });
  root.addEventListener('blur', clear);
  root.addEventListener('keydown', (event) => {
    const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (step === undefined) return;
    event.preventDefault();
    const current = measuredIndexes.indexOf(Number(root.dataset.index ?? measuredIndexes.at(-1)));
    pointAt(measuredIndexes[Math.min(Math.max(current + step, 0), measuredIndexes.length - 1)]);
  });

  host.replaceChildren(root);
}

export function chartTable(spec: ChartSpec): HTMLElement {
  return html(
    'div',
    { class: 'table-scroll', tabindex: 0, role: 'region', 'aria-label': spec.description },
    html(
      'table',
      { class: 'data-table' },
      html(
        'thead',
        {},
        html(
          'tr',
          {},
          html('th', { scope: 'col' }, spec.xLabel),
          ...spec.series.map(({ label, color }) => html('th', { scope: 'col' }, lineKey(color), label)),
        ),
      ),
      html(
        'tbody',
        {},
        ...spec.xs
          .map((_, i) =>
            html(
              'tr',
              {},
              html('th', { scope: 'row' }, spec.titles[i]),
              ...spec.series.map(({ values, details }) => {
                const value = values[i];
                return value === null ? html('td', {}, 'n/a') : html('td', {}, spec.format(value), html('small', {}, details[i]));
              }),
            ),
          )
          .reverse(),
      ),
    ),
  );
}
