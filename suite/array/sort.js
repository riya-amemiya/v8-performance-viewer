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
    add({ method: 'toSorted', kind, variant: 'comparator', size, issues: ['packed-smi', 'packed-double'].includes(kind) ? ['RIY-346'] : [] }, () => {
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
  for (const kind of ['packed-smi', 'packed-double', 'packed-object', 'packed-string']) {
    const compare = comparators[kind.slice(kind.indexOf('-') + 1)];
    for (const length of [8, 32, 20000]) {
      add({ method: 'sort', kind, variant: 'comparator', size: length }, () => {
        const source = shuffledArray(kind, length);
        return () => source.slice().sort(compare).length;
      });
    }
  }
  for (const kind of ['packed-smi', 'packed-double', 'packed-string']) {
    add({ method: 'toSorted', kind, variant: 'default order', size, issues: kind === 'packed-double' ? ['RIY-346'] : [] }, () => {
      const source = shuffledArray(kind, size);
      return () => source.toSorted().length;
    });
  }
  add({ method: 'sort', kind: 'packed-smi', variant: 'descending', size }, () => {
    const source = shuffledArray('packed-smi', size);
    return () => source.slice().sort((a, b) => b - a).length;
  });
  add({ method: 'sort', kind: 'packed-smi', variant: 'sort and reverse', size }, () => {
    const source = shuffledArray('packed-smi', size);
    return () => source.slice().sort(comparators.smi).reverse().length;
  });
  add({ method: 'sort', variant: 'undefined among integers', size }, () => {
    const source = makeArray('packed-any', size, (i) => (i % 4 === 0 ? undefined : scrambled(i, size)));
    return () => source.slice().sort(comparators.smi).length;
  });
  add({ method: 'sort', kind: 'packed-string', variant: 'Intl.Collator', size: 100 }, () => {
    const source = shuffledArray('packed-string', 100);
    const { compare } = new Intl.Collator('en');
    return () => source.slice().sort(compare).length;
  });
  add({ method: 'sort', kind: 'packed-string', variant: 'by length', size }, () => {
    const source = makeArray('packed-string', size, (i) => 'x'.repeat(scrambled(i, 50)));
    return () => source.slice().sort((a, b) => a.length - b.length).length;
  });
  add({ method: 'sort', kind: 'packed-string', variant: 'key computed in comparator', size: 100 }, () => {
    const source = shuffledArray('packed-string', 100);
    return () => source.slice().sort((a, b) => Number(a.slice(3)) - Number(b.slice(3))).length;
  });
  add({ method: 'sort', kind: 'packed-string', variant: 'key computed before sorting', size: 100 }, () => {
    const source = shuffledArray('packed-string', 100);
    return () =>
      source
        .map((text) => ({ text, key: Number(text.slice(3)) }))
        .sort((a, b) => a.key - b.key)
        .map(({ text }) => text).length;
  });
  add({ method: 'sort', kind: 'packed-smi', variant: 'ten smallest', size }, () => {
    const source = shuffledArray('packed-smi', size);
    return () => source.toSorted(comparators.smi).slice(0, 10).length;
  });
});
