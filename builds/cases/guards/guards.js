export const isUndefined = (value) => typeof value === 'undefined';
export const isDefined = (value) => typeof value !== 'undefined';
export const isObject = (value) => typeof value === 'object' && value !== null;
export const isCallable = (value) => typeof value === 'function';

export function classify(value) {
  if (isUndefined(value)) return 1;
  if (value === null) return 2;
  if (value === true || value === false) return 3;
  if (isCallable(value)) return 4;
  if (isObject(value)) return isDefined(value.id) ? 5 : 6;
  return value === Infinity ? 7 : 8;
}
