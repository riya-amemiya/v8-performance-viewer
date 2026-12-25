import { summarize, topPerTeam } from './report.js';

const rows = Array.from({ length: 200 }, (_, id) => ({ id, team: `team${id % 8}`, score: (id * 37) % 101 }));

globalThis.run = () => {
  const { max, spread, rest, unique } = summarize(topPerTeam(rows.filter(({ score }) => score > 10), 5));
  return max * 1000000 + spread * 10000 + rest * 100 + unique;
};
