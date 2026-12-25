export const CODE = { tab: 9, newline: 10, space: 32, quote: 39, dot: 46, zero: 48, nine: 57, upperA: 65, upperZ: 90, underscore: 95, lowerA: 97, lowerZ: 122 };

export function isDigit(code) {
  return code >= CODE.zero && code <= CODE.nine;
}

export function isIdentifierStart(code) {
  return (code >= CODE.lowerA && code <= CODE.lowerZ) || (code >= CODE.upperA && code <= CODE.upperZ) || code === CODE.underscore;
}

export function isWhitespace(code) {
  return code === CODE.space || code === CODE.newline || code === CODE.tab;
}
