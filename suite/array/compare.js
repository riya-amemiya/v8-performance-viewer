defineSuite({ category: 'array', group: 'compare', title: 'Compare and combine sets' }, (add) => {
  const size = 1000;

  for (const kind of ELEMENT_KINDS) {
    add({ method: 'shallow equal', kind, variant: 'loop', size }, () => {
      const a = makeArray(kind, size);
      const b = a.slice();
      return () => {
        for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
        return a.length === b.length;
      };
    });
    add({ method: 'shallow equal', kind, variant: 'every', size }, () => {
      const a = makeArray(kind, size);
      const b = a.slice();
      return () => a.length === b.length && a.every((x, i) => x === b[i]);
    });
  }
  for (const [variant, serialize] of [
    ['JSON.stringify', JSON.stringify],
    ['join', (a) => a.join()],
  ]) {
    add({ method: 'shallow equal', kind: 'packed-smi', variant, size }, () => {
      const a = makeArray('packed-smi', size);
      const b = a.slice();
      return () => serialize(a) === serialize(b);
    });
  }
  add({ method: 'deep equal', variant: 'nested arrays', size }, () => {
    const createNested = () => makeArray('packed-smi', 100, (i) => makeArray('packed-smi', 10, (j) => i + j));
    const a = createNested();
    const b = createNested();
    const equal = (x, y) =>
      Array.isArray(x) && Array.isArray(y) ? x.length === y.length && x.every((item, i) => equal(item, y[i])) : x === y;
    return () => equal(a, b);
  });
  add({ method: 'lexicographic compare', kind: 'packed-smi', size }, () => {
    const a = makeArray('packed-smi', size);
    const b = a.with(-1, size * 2);
    return () => {
      for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return a[i] - b[i];
      return 0;
    };
  });

  const overlapping = (offset) => makeArray('packed-smi', size, (i) => i + offset);
  for (const [method, variant, operation] of [
    ['intersection', 'filter includes', (a, b) => a.filter((x) => b.includes(x)).length],
    [
      'intersection',
      'filter Set',
      (a, b) => {
        const members = new Set(b);
        return a.filter((x) => members.has(x)).length;
      },
    ],
    ['difference', 'filter includes', (a, b) => a.filter((x) => !b.includes(x)).length],
    [
      'difference',
      'filter Set',
      (a, b) => {
        const members = new Set(b);
        return a.filter((x) => !members.has(x)).length;
      },
    ],
    ['union', 'Set of spread', (a, b) => [...new Set([...a, ...b])].length],
    ['union', 'concat filter indexOf', (a, b) => a.concat(b).filter((x, i, all) => all.indexOf(x) === i).length],
    [
      'intersection',
      'two pointers on sorted arrays',
      (a, b) => {
        const shared = [];
        for (let i = 0, j = 0; i < a.length && j < b.length; ) {
          if (a[i] === b[j]) {
            shared.push(a[i]);
            i++;
            j++;
          } else if (a[i] < b[j]) i++;
          else j++;
        }
        return shared.length;
      },
    ],
  ]) {
    add({ method, kind: 'packed-smi', variant, size }, () => {
      const a = overlapping(0);
      const b = overlapping(size / 2);
      return () => operation(a, b);
    });
  }
});
