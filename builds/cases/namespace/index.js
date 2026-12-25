import * as formatters from './formatters.js';

const columns = ['integer', 'percent', 'half', 'square', 'negate', 'clamp', 'bias', 'identity'];

function format(name, value) {
  return formatters[name](value);
}

globalThis.run = () => {
  let sum = 0;
  for (let row = 0; row < 100; row++) {
    for (let i = 0; i < columns.length; i++) sum += format(columns[i], row);
  }
  return sum;
};
