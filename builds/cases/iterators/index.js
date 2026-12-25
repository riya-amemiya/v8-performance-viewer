import { best, totalsByCustomer } from './orders.js';

const orders = Array.from({ length: 100 }, (_, i) => ({
  customer: i % 12,
  lines: Array.from({ length: 1 + (i % 6) }, (_line, j) => [j + 1, (i * 7 + j * 3) % 50]),
}));

globalThis.run = () => {
  const [customer, total] = best(totalsByCustomer(orders));
  return customer * 100000 + total;
};
