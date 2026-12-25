export const integer = (value) => value | 0;
export const percent = (value) => value * 100;
export const half = (value) => value / 2;
export const square = (value) => value * value;
export const negate = (value) => -value;
export const clamp = (value) => (value > 50 ? 50 : value);
export const bias = (value) => value + 3;
export const identity = (value) => value;
