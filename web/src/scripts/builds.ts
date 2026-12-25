import { buildTrendSpec, ratioToSource, SOURCE, slowdowns, sourceOf, toolList } from '../lib/build';
import { chartTable, drawChart } from '../lib/chart';
import { loadBuilds, loadOutputs, loadSeries, seriesColor, versionLabel } from '../lib/data';
import type { Bench, Builds, BuildSet, Metric } from '../lib/data';
import { byId, html, lineKey } from '../lib/dom';
import { formatRatio, formatterFor } from '../lib/format';
import { cellStyle } from '../lib/ratio';
import { hideTooltip, showTooltip } from '../lib/tooltip';

const STAGE_LABELS = { source: 'Before the build', bundle: 'Bundled', compile: 'Compiled', minify: 'Minified', lower: 'Lowered to older syntax' };
const SLOWDOWN_THRESHOLD = 1.2;
const SLOWDOWN_LIMIT = 20;
const REPOSITORY = 'https://github.com/riya-amemiya/v8-performance-viewer';

function start(builds: Builds): void {
  const { scripts, styles } = builds;
  const latestTools = builds.tools.at(-1)!;
  const dialog = byId<HTMLDialogElement>('detail');
  const runtimeSelect = byId<HTMLSelectElement>('runtime');
  const params = new URLSearchParams(location.search);

  const pipelineOf = (set: BuildSet, bench: Bench) => set.pipelines.find(({ id }) => id === bench.variant)!;

  async function renderDetail(set: BuildSet, bench: Bench): Promise<void> {
    byId('detail-title').textContent = bench.label;
    byId('detail-meta').replaceChildren(
      html('a', { href: `${REPOSITORY}/tree/main/${bench.file.slice(0, bench.file.lastIndexOf('/'))}` }, bench.file),
      html('span', {}, toolList(pipelineOf(set, bench), latestTools)),
    );
    byId('detail-legend').replaceChildren(...set.runtimes.map(({ id, label }) => html('li', {}, lineKey(seriesColor(id)), label)));
    const [built, source, outputs] = await Promise.all([loadSeries(bench), loadSeries(sourceOf(set, bench)!), loadOutputs(bench.group)]);
    const spec = buildTrendSpec(builds, set, bench, { built, source }, { metric: 'time', height: 260 });
    drawChart(byId('detail-time'), spec);
    byId('detail-time-table').replaceChildren(chartTable(spec));
    byId('detail-source').textContent = outputs[SOURCE] ?? '';
    byId('detail-output').textContent = outputs[bench.variant!] ?? 'The emitted code was not recorded.';
  }

  function openDetail(set: BuildSet, bench: Bench): void {
    params.set('bench', bench.name);
    history.replaceState(null, '', `?${params}`);
    if (!dialog.open) dialog.showModal();
    renderDetail(set, bench).catch((error) => {
      byId('detail-time').replaceChildren(html('p', { class: 'chart-empty' }, `The build could not be loaded. ${error.message}. Reload the page to try again.`));
    });
  }

  function cell(set: BuildSet, bench: Bench | undefined, metric: Metric, runtime: number): HTMLElement {
    const ratio = bench ? ratioToSource(set, bench, metric, runtime) : null;
    if (!bench || ratio === null) return html('td', { class: 'matrix-missing' }, '');
    const button = html('button', { type: 'button', style: cellStyle(ratio) }, formatRatio(ratio));
    const describe = () => {
      const box = button.getBoundingClientRect();
      const format = formatterFor(metric, false);
      const { id, label } = set.runtimes[runtime];
      const version = versionLabel(set.days.at(-1)!.versions[runtime]);
      showTooltip(
        [
          html('p', { class: 'tooltip-title' }, bench.label),
          html(
            'div',
            { class: 'tooltip-rows' },
            ...[
              [bench, 'After the build'] as const,
              [sourceOf(set, bench)!, 'Source'] as const,
            ].flatMap(([entry, name]) => [
              lineKey(seriesColor(id)),
              html('strong', {}, format(entry[metric][runtime]!)),
              html('span', {}, name, html('small', {}, `${label} ${version}`)),
            ]),
          ),
          html('p', { class: 'tooltip-note' }, toolList(pipelineOf(set, bench), latestTools)),
        ],
        box.right,
        box.top + box.height / 2,
      );
    };
    button.addEventListener('pointerenter', describe);
    button.addEventListener('focus', describe);
    button.addEventListener('pointerleave', hideTooltip);
    button.addEventListener('blur', hideTooltip);
    button.addEventListener('click', () => {
      hideTooltip();
      openDetail(set, bench);
    });
    return html('td', {}, button);
  }

  function renderMatrix(target: HTMLElement, set: BuildSet, metric: Metric, runtime: number): void {
    const columns = [...Map.groupBy(set.benches, ({ method, kind }) => [method, kind].filter(Boolean).join(' '))];
    target.replaceChildren(
      html('thead', {}, html('tr', {}, html('th', { scope: 'col' }, 'Build'), ...columns.map(([label]) => html('th', { scope: 'col' }, label)))),
      ...[...Map.groupBy(set.pipelines, ({ stage }) => stage)]
        .filter(([stage]) => stage !== SOURCE)
        .map(([stage, members]) =>
          html(
            'tbody',
            {},
            html('tr', {}, html('th', { scope: 'rowgroup', colspan: columns.length + 1, class: 'matrix-group' }, STAGE_LABELS[stage])),
            ...members.map(({ id, label }) =>
              html(
                'tr',
                {},
                html('th', { scope: 'row' }, label),
                ...columns.map(([, benches]) => cell(set, benches.find(({ variant }) => variant === id), metric, runtime)),
              ),
            ),
          ),
        ),
    );
  }

  function renderScripts(): void {
    const metric = document.querySelector<HTMLInputElement>('input[name="metric"]:checked')!.value as Metric;
    renderMatrix(byId('scripts'), scripts, metric, Number(runtimeSelect.value));
  }

  function renderSlowdowns(): void {
    const found = [scripts, styles]
      .flatMap((set) => slowdowns(set, SLOWDOWN_THRESHOLD).map((entry) => ({ set, ...entry })))
      .sort((a, b) => b.ratio - a.ratio);
    byId('slowdowns-count').textContent =
      `${found.length} of ${[scripts, styles].flatMap((set) => slowdowns(set, 0)).length} builds at least ${formatRatio(SLOWDOWN_THRESHOLD)}`;
    byId('slowdowns').replaceChildren(
      html('thead', {}, html('tr', {}, ...['Program', 'Build', 'Time against the source', 'Runtime'].map((label) => html('th', { scope: 'col' }, label)))),
      html(
        'tbody',
        {},
        ...found.slice(0, SLOWDOWN_LIMIT).map(({ set, bench, runtime, ratio }) => {
          const open = html('button', { type: 'button', class: 'card-title' }, [bench.method, bench.kind].filter(Boolean).join(' '));
          open.addEventListener('click', () => openDetail(set, bench));
          const pipeline = pipelineOf(set, bench);
          return html(
            'tr',
            {},
            html('th', { scope: 'row' }, open),
            html('td', {}, pipeline.label, html('small', {}, toolList(pipeline, latestTools))),
            html('td', {}, formatRatio(ratio)),
            html('td', {}, set.runtimes[runtime].label, html('small', {}, versionLabel(set.days.at(-1)!.versions[runtime]))),
          );
        }),
      ),
    );
  }

  runtimeSelect.replaceChildren(...scripts.runtimes.map(({ label }, i) => html('option', { value: i, selected: i === 0 }, label)));
  runtimeSelect.addEventListener('change', renderScripts);
  for (const input of document.querySelectorAll('input[name="metric"]')) {
    input.addEventListener('change', renderScripts);
  }
  dialog.addEventListener('close', () => {
    params.delete('bench');
    history.replaceState(null, '', location.pathname);
  });
  byId('detail-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) dialog.close();
  });

  renderSlowdowns();
  renderScripts();
  renderMatrix(byId('styles'), styles, 'time', 0);
  for (const set of [scripts, styles]) {
    const requested = set.benches.find(({ name, variant }) => name === params.get('bench') && variant !== SOURCE);
    if (requested) openDetail(set, requested);
  }
}

loadBuilds().then(
  (builds) => {
    byId('sample-banner').hidden = !builds.sample;
    if (builds.scripts.days.length === 0 || builds.scripts.benches.length === 0) {
      byId('no-data').hidden = false;
      return;
    }
    byId('app').hidden = false;
    start(builds);
  },
  (error) => {
    byId('load-error').hidden = false;
    byId('load-error').textContent = `The measurements could not be loaded. ${error.message}. Reload the page to try again.`;
  },
);
