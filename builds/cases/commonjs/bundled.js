import { distance, inside, ORIGIN } from './geometry.cjs';

globalThis.run = () => {
  let total = 0;
  for (let i = 0; i < 1000; i++) {
    if (inside(i, i % 700, 800)) total += distance(i, i % 700, ORIGIN.x, ORIGIN.y);
  }
  return total;
};
