defineSuite({ category: 'array', group: 'sort', title: 'Sort' }, (add) => {
  const size = 1000;
  const comparators = {
    smi: (a, b) => a - b,
    double: (a, b) => a - b,
    object: (a, b) => a.id - b.id,
    string: (a, b) => (a < b ? -1 : a > b ? 1 : 0),
  };
  const shuffledArray = (kind, length) => makeArray(kind, length, (i) => elementOf(kind, scrambled(i, length)));

  for (const kind of ELEMENT_KINDS) {
    const compare = comparators[kind.slice(kind.indexOf('-') + 1)];
    add({ method: 'sort', kind, variant: 'comparator', size }, () => {
      const source = shuffledArray(kind, size);
      return () => source.slice().sort(compare).length;
    });
    add({ method: 'toSorted', kind, variant: 'comparator', size }, () => {
      const source = shuffledArray(kind, size);
      return () => source.toSorted((a, b) => (a === undefined ? 1 : b === undefined ? -1 : compare(a, b))).length;
    });
  }
  for (const kind of ['packed-smi', 'packed-double', 'packed-string']) {
    add({ method: 'sort', kind, variant: 'default order', size }, () => {
      const source = shuffledArray(kind, size);
      return () => source.slice().sort().length;
    });
  }
  for (const [variant, valueAt] of [
    ['already sorted', (i) => i],
    ['reversed', (i) => size - i],
    ['few unique', (i) => scrambled(i, 8)],
    ['nearly sorted', (i) => (i % 50 === 0 ? scrambled(i, size) : i)],
    ['sawtooth', (i) => i % 100],
    ['all equal', () => 1],
  ]) {
    add({ method: 'sort', kind: 'packed-smi', variant, size }, () => {
      const source = makeArray('packed-smi', size, valueAt);
      return () => source.slice().sort(comparators.smi).length;
    });
  }
  add({ method: 'sort', kind: 'packed-string', variant: 'localeCompare', size: 100 }, () => {
    const source = shuffledArray('packed-string', 100);
    return () => source.slice().sort((a, b) => a.localeCompare(b)).length;
  });
  add({ method: 'sort', kind: 'packed-object', variant: 'two keys', size }, () => {
    const source = makeArray('packed-object', size, (i) => ({ id: scrambled(i, 10), name: `key${scrambled(i, size)}` }));
    return () => source.slice().sort((a, b) => a.id - b.id || comparators.string(a.name, b.name)).length;
  });
});
