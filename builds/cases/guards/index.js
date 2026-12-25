import { classify } from './guards.js';

const values = [undefined, 1, 'text', null, true, { id: 1 }, {}, Infinity, () => 0, undefined, 2.5, { id: undefined }];

globalThis.run = () => {
  let sum = 0;
  for (let i = 0; i < 1200; i++) sum += classify(values[i % values.length]);
  return sum;
};
