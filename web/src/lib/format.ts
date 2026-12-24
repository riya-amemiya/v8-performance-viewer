import type { Metric } from './data';

const TIME_UNITS: [number, string][] = [
  [1e9, 's'],
  [1e6, 'ms'],
  [1e3, 'µs'],
  [1, 'ns'],
];

const dateFormat = new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric', timeZone: 'UTC' });
const longDateFormat = new Intl.DateTimeFormat('en', { year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC' });

function significant(value: number): string {
  return value >= 1000 ? Math.round(value).toLocaleString('en') : String(Number(value.toPrecision(3)));
}

export function formatTime(nanoseconds: number): string {
  const [scale, unit] = TIME_UNITS.find(([size]) => nanoseconds >= size) ?? [1, 'ns'];
  return `${significant(nanoseconds / scale)} ${unit}`;
}

export function formatMemory(bytes: number): string {
  return `${significant(bytes / 2 ** 20)} MiB`;
}

export function formatRatio(ratio: number): string {
  return `${ratio.toFixed(2)}×`;
}

export function formatChange(change: number): string {
  return `${change >= 0 ? '+' : '−'}${Math.abs(change * 100).toFixed(0)}%`;
}

export function formatterFor(metric: Metric, relative: boolean): (value: number) => string {
  if (relative) return formatRatio;
  return metric === 'time' ? formatTime : formatMemory;
}

export function dayNumber(date: string): number {
  return Date.parse(`${date}T00:00:00Z`) / 86_400_000;
}

export function formatDay(day: number): string {
  return dateFormat.format(day * 86_400_000);
}

export function formatLongDay(date: string): string {
  return longDateFormat.format(dayNumber(date) * 86_400_000);
}
