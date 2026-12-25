import { isReserved, monthLength, unitOf } from './units.js';

const words = ['value', 'import', 'static', 'index', 'yield'];
const months = ['january', 'june', 'april'];

globalThis.run = () => {
  let sum = 0;
  for (let i = 0; i < 500; i++) {
    sum += unitOf(i % 9).length + monthLength(months[i % 3]) + (isReserved(words[i % 5]) ? 1 : 0);
  }
  return sum;
};
