import { chartTable, drawChart } from '../lib/chart';
import { loadSeries, loadSite, seriesColor, versionLabel } from '../lib/data';
import type { Bench, Metric, Site } from '../lib/data';
import { byId, html, lineKey } from '../lib/dom';
import { formatChange, formatLongDay } from '../lib/format';
import { trendSpec } from '../lib/trend';

const CATEGORY_LABELS: Record<string, string> = {
  array: 'Array',
  'typed-array': 'Typed arrays',
  string: 'Strings',
  object: 'Objects',
  collection: 'Collections',
  language: 'Language',
  issue: 'V8 issues',
  patches: 'V8 patches',
};
const CHANGES = 'changes';
const SEARCH_LIMIT = 80;
const REPOSITORY = 'https://github.com/riya-amemiya/v8-performance-viewer';

const params = new URLSearchParams(location.search);

function parameter(name: string, fallback: string): string {
  return params.get(name) ?? fallback;
}

function setParameter(name: string, value: string, fallback: string): void {
  if (value === fallback) params.delete(name);
  else params.set(name, value);
  history.replaceState(null, '', params.size > 0 ? `?${params}` : location.pathname);
}

function start(site: Site): void {
  const hidden = new Set(parameter('hide', '').split(',').filter(Boolean));
  const byName = new Map(site.benches.map((bench) => [bench.name, bench]));
  const firstGroup = site.movers.length > 0 ? CHANGES : site.groups[0].id;
  const drawings = new Map<Element, () => Promise<void>>();
  const visible = new Set<Element>();
  const dialog = byId<HTMLDialogElement>('detail');

  const currentGroup = () => parameter('group', firstGroup);
  const options = (metric: Metric, height: number) => ({
    metric,
    relative: parameter('scale', 'absolute') === 'relative',
    range: parameter('range', '30') === 'all' ? null : Number(parameter('range', '30')),
    hidden,
    height,
  });

  function runDrawing(element: Element): void {
    drawings.get(element)?.().catch((error) => {
      element.replaceChildren(html('p', { class: 'chart-empty' }, `The series could not be loaded. ${error.message}. Reload the page to try again.`));
    });
  }

  const visibility = new IntersectionObserver(
    (entries) => {
      for (const { target, isIntersecting } of entries) {
        if (!isIntersecting) visible.delete(target);
        else if (!visible.has(target)) {
          visible.add(target);
          runDrawing(target);
        }
      }
    },
    { rootMargin: '300px' },
  );
  const widths = new Map<Element, number>();
  const resizing = new ResizeObserver((entries) => {
    for (const { target, contentRect } of entries) {
      if (widths.has(target) && widths.get(target) !== contentRect.width && visible.has(target)) runDrawing(target);
      widths.set(target, contentRect.width);
    }
  });

  function redraw(): void {
    for (const element of visible) runDrawing(element);
    if (dialog.open) renderDetail();
  }

  function shownBenches(): { benches: { bench: Bench; note?: string }[]; heading: string; total: number } {
    const query = parameter('q', '').trim().toLowerCase();
    if (query !== '') {
      const words = query.split(/\s+/);
      const matches = site.benches.filter(({ name, label }) => words.every((word) => `${name} ${label}`.toLowerCase().includes(word)));
      return { benches: matches.slice(0, SEARCH_LIMIT).map((bench) => ({ bench })), heading: `Matches for “${query}”`, total: matches.length };
    }
    if (currentGroup() === CHANGES) {
      const changes = Map.groupBy(site.movers, ({ bench }) => bench);
      return {
        benches: [...changes].flatMap(([name, movers]) => {
          const bench = byName.get(name);
          return bench
            ? [{ bench, note: movers.map(({ runtime, change }) => `${site.runtimes[runtime].label} ${formatChange(change)}`).join(', ') }]
            : [];
        }),
        heading: 'Biggest changes',
        total: changes.size,
      };
    }
    const group = site.groups.find(({ id }) => id === currentGroup()) ?? site.groups[0];
    const benches = site.benches.filter((bench) => bench.group === group.id).map((bench) => ({ bench }));
    return { benches, heading: group.title, total: benches.length };
  }

  function card({ bench, note }: { bench: Bench; note?: string }): HTMLElement {
    const plot = html('div', { class: 'plot' });
    const title = html('button', { type: 'button', class: 'card-title' }, bench.label);
    title.addEventListener('click', () => openDetail(bench));
    drawings.set(plot, async () => {
      drawChart(plot, trendSpec(site, bench, await loadSeries(bench), options(parameter('metric', 'time') as Metric, 170)));
    });
    visibility.observe(plot);
    resizing.observe(plot);
    return html('li', { class: 'card' }, html('h3', {}, title), ...(note ? [html('p', { class: 'card-note' }, note)] : []), plot);
  }

  function renderCards(): void {
    for (const element of drawings.keys()) {
      visibility.unobserve(element);
      resizing.unobserve(element);
    }
    drawings.clear();
    visible.clear();
    widths.clear();
    const { benches, heading, total } = shownBenches();
    const searching = parameter('q', '').trim() !== '';
    byId('group-title').textContent = heading;
    byId('group-count').textContent =
      total > benches.length ? `showing ${benches.length} of ${total} benchmarks` : `${total} ${total === 1 ? 'benchmark' : 'benchmarks'}`;
    byId('group-note').textContent =
      !searching && currentGroup() === CHANGES
        ? `Time in the latest run against the median of the previous seven runs, both relative to ${site.runtimes[site.baseline].label}. Plus means slower.`
        : '';
    byId('cards').replaceChildren(
      ...(benches.length > 0
        ? benches.map(card)
        : [html('li', { class: 'empty' }, 'No benchmark has all of these words. Try a method such as indexOf, or an elements kind such as holey-double.')]),
    );
    for (const button of byId('groups').querySelectorAll<HTMLButtonElement>('button')) {
      if (!searching && button.value === currentGroup()) button.setAttribute('aria-current', 'true');
      else button.removeAttribute('aria-current');
    }
  }

  function renderGroups(): void {
    const groupButton = (id: string, title: string, count: number) => {
      const button = html('button', { type: 'button', value: id }, title, html('span', {}, String(count)));
      button.addEventListener('click', () => {
        byId<HTMLInputElement>('search').value = '';
        setParameter('q', '', '');
        setParameter('group', id, firstGroup);
        renderCards();
        byId('results').scrollIntoView({ block: 'start' });
      });
      return html('li', {}, button);
    };
    const sizes = Map.groupBy(site.benches, ({ group }) => group);
    byId('groups').replaceChildren(
      ...(site.movers.length > 0 ? [html('ul', {}, groupButton(CHANGES, 'Biggest changes', new Set(site.movers.map(({ bench }) => bench)).size))] : []),
      ...[...Map.groupBy(site.groups, ({ category }) => category)].map(([category, groups]) =>
        html(
          'section',
          {},
          html('h2', {}, CATEGORY_LABELS[category] ?? category),
          html('ul', {}, ...groups.map(({ id, title }) => groupButton(id, title, sizes.get(id)!.length))),
        ),
      ),
    );
  }

  function renderRuntimes(): void {
    const latest = site.days.at(-1)!;
    byId('runtimes').replaceChildren(
      ...site.runtimes.map(({ id, label }, runtime) => {
        const button = html(
          'button',
          { type: 'button', 'aria-pressed': String(!hidden.has(id)) },
          lineKey(seriesColor(id)),
          html('span', { class: 'runtime-name' }, label),
          html('span', { class: 'runtime-version' }, versionLabel(latest.versions[runtime])),
        );
        button.addEventListener('click', () => {
          if (!hidden.delete(id)) hidden.add(id);
          button.setAttribute('aria-pressed', String(!hidden.has(id)));
          setParameter('hide', [...hidden].join(','), '');
          redraw();
        });
        return html('li', {}, button);
      }),
    );
    byId('latest').textContent = `Latest run ${formatLongDay(latest.date)}, ${site.days.length} ${site.days.length === 1 ? 'day' : 'days'} recorded`;
  }

  async function renderDetail(): Promise<void> {
    const bench = byName.get(parameter('bench', ''));
    if (!bench) return;
    const series = await loadSeries(bench);
    byId('detail-title').textContent = bench.label;
    byId('detail-meta').replaceChildren(
      html('a', { href: `${REPOSITORY}/blob/main/${bench.file}` }, bench.file),
      ...(site.days.at(-1)!.run ? [html('a', { href: `${REPOSITORY}/actions/runs/${site.days.at(-1)!.run}` }, 'latest workflow run')] : []),
    );
    byId('detail-legend').replaceChildren(
      ...site.runtimes.filter(({ id }) => !hidden.has(id)).map(({ id, label }) => html('li', {}, lineKey(seriesColor(id)), label)),
    );
    for (const metric of ['time', 'memory'] as const) {
      const spec = trendSpec(site, bench, series, options(metric, 260));
      drawChart(byId(`detail-${metric}`), spec);
      byId(`detail-${metric}-table`).replaceChildren(chartTable(spec));
    }
  }

  function openDetail(bench: Bench): void {
    setParameter('bench', bench.name, '');
    dialog.showModal();
    renderDetail().catch((error) => {
      byId('detail-time').replaceChildren(html('p', { class: 'chart-empty' }, `The series could not be loaded. ${error.message}.`));
    });
  }

  dialog.addEventListener('close', () => setParameter('bench', '', ''));
  byId('detail-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) dialog.close();
  });
  window.addEventListener('resize', () => {
    if (dialog.open) renderDetail();
  });

  for (const [name, fallback] of [
    ['range', '30'],
    ['metric', 'time'],
    ['scale', 'absolute'],
  ]) {
    for (const input of document.querySelectorAll<HTMLInputElement>(`input[name="${name}"]`)) {
      input.checked = input.value === parameter(name, fallback);
      input.addEventListener('change', () => {
        setParameter(name, input.value, fallback);
        redraw();
      });
    }
  }
  const search = byId<HTMLInputElement>('search');
  search.value = parameter('q', '');
  search.addEventListener('input', () => {
    setParameter('q', search.value, '');
    renderCards();
  });

  renderRuntimes();
  renderGroups();
  renderCards();
  const requested = byName.get(parameter('bench', ''));
  if (requested) openDetail(requested);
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
