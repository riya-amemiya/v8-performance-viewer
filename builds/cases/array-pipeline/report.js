const byScore = (a, b) => b.score - a.score || a.id - b.id;

export function groupBy(rows, keyOf) {
  return rows.reduce((groups, row) => {
    (groups[keyOf(row)] ??= []).push(row);
    return groups;
  }, {});
}

export function topPerTeam(rows, limit) {
  return Object.values(groupBy(rows, ({ team }) => team)).flatMap((members) => [...members].sort(byScore).slice(0, limit));
}

export function summarize(rows) {
  const scores = rows.map(({ score }) => score);
  const [first, second, ...others] = scores;
  return { max: Math.max(...scores), spread: first - second, rest: others.length, unique: [...new Set(scores)].length };
}
