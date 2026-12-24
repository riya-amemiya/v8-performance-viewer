export interface RuntimeVersion {
  resolved: string;
  sha: string;
  version: string | null;
}

export interface Day {
  date: string;
  commit: string | null;
  run: string | null;
  versions: (RuntimeVersion | null)[];
}

export interface Bench {
  name: string;
  group: string;
  label: string;
  method?: string;
  kind?: string;
  variant?: string;
  size?: number;
  file: string;
  time: (number | null)[];
  memory: (number | null)[];
}

export interface Site {
  sample: boolean;
  baseline: number;
  runtimes: { id: string; label: string }[];
  cpus: string[];
  days: Day[];
  groups: { id: string; category: string; title: string }[];
  benches: Bench[];
  movers: { bench: string; runtime: number; change: number }[];
}

export interface BenchSeries {
  time: (number | null)[][];
  memory: (number | null)[][];
  cpu: (number | null)[];
}

export type Metric = 'time' | 'memory';

const seriesByGroup = new Map<string, Promise<Record<string, BenchSeries>>>();

async function loadJson<T>(path: string): Promise<T> {
  const response = await fetch(`${import.meta.env.BASE_URL.replace(/\/$/, '')}/data/${path}`);
  if (!response.ok) {
    throw new Error(`${path} answered ${response.status}`);
  }
  return response.json();
}

export function loadSite(): Promise<Site> {
  return loadJson<Site>('site.json');
}

export async function loadSeries({ group, name }: Bench): Promise<BenchSeries> {
  if (!seriesByGroup.has(group)) {
    seriesByGroup.set(group, loadJson(`series/${group}.json`));
  }
  const members = await seriesByGroup.get(group)!;
  return members[name];
}

export function seriesColor(runtimeId: string): string {
  return `var(--series-${runtimeId})`;
}

export function versionLabel(version: RuntimeVersion | null): string {
  if (!version) return 'not measured';
  if (version.resolved.startsWith('main@')) {
    return `${version.version ?? 'main'} at ${version.sha.slice(0, 7)}`;
  }
  return version.version?.replace(/^(node|bun) /, '') ?? version.resolved;
}
