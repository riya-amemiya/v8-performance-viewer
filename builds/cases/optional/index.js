import { readSettings } from './settings.js';

const configs = [
  undefined,
  { network: { timeout: 0, hosts: [{ name: 'api.example.com' }] }, ui: { theme: 'dark' }, cache: { size: 0 } },
  { network: { hosts: [] }, ui: null },
  { network: null, ui: { theme: 'solar' }, cache: {} },
  { cache: { size: 128 }, network: { timeout: 250 } },
];

globalThis.run = () => {
  let sum = 0;
  for (let i = 0; i < 500; i++) sum += readSettings(configs[i % 5], i % 2 === 0 ? undefined : { retries: i % 7 });
  return sum;
};
