export function unitOf(exponent) {
  const units = ['byte', 'kilobyte', 'megabyte', 'gigabyte', 'terabyte', 'petabyte', 'exabyte', 'zettabyte', 'yottabyte'];
  return units[exponent];
}

export function isReserved(word) {
  return ['class', 'delete', 'export', 'import', 'super', 'switch', 'typeof', 'yield', 'await', 'static'].includes(word);
}

export function monthLength(month) {
  const lengths = { january: 31, february: 28, march: 31, april: 30, may: 31, june: 30 };
  return lengths[month];
}
