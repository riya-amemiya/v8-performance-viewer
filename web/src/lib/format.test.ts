import { describe, expect, test } from 'bun:test';

import { dayNumber, formatChange, formatDay, formatLongDay, formatMemory, formatRatio, formatterFor, formatTime } from './format';

describe('formatTime', () => {
  test.each([
    [0, '0 ns'],
    [0.25, '0.25 ns'],
    [441.2, '441 ns'],
    [1947, '1.95 µs'],
    [2_500_000, '2.5 ms'],
    [3e9, '3 s'],
    [2e12, '2,000 s'],
  ])('%p ns', (value, expected) => {
    expect(formatTime(value)).toBe(expected);
  });
});

test('formatMemory', () => {
  expect(formatMemory(64 * 2 ** 20)).toBe('64 MiB');
});

test('formatRatio', () => {
  expect(formatRatio(0.815)).toBe('0.81×');
});

test('formatChange for slower and faster results', () => {
  expect(formatChange(0.25)).toBe('+25%');
  expect(formatChange(-0.4)).toBe('−40%');
});

test('formatterFor picks the unit of the metric and scale', () => {
  expect(formatterFor('time', false)(5)).toBe('5 ns');
  expect(formatterFor('memory', false)(2 ** 20)).toBe('1 MiB');
  expect(formatterFor('memory', true)(2)).toBe('2.00×');
});

test('days are formatted in UTC', () => {
  expect(formatDay(dayNumber('2026-12-24'))).toBe('Dec 24');
  expect(formatLongDay('2026-12-24')).toBe('Dec 24, 2026');
});
