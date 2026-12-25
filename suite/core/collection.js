defineSuite({ category: 'collection', group: 'collections', title: 'Map, Set, WeakMap' }, (add) => {
  const size = 1000;

  for (const kind of ['smi', 'string', 'object']) {
    const keys = makeArray(`packed-${kind}`, size);
    add({ method: 'Map set', kind, size, issues: kind === 'smi' ? ['RIY-413'] : [] }, () => () => {
      const map = new Map();
      for (let i = 0; i < size; i++) map.set(keys[i], i);
      return map.size;
    });
    add({ method: 'Map get', kind, size }, () => {
      const map = new Map(keys.map((key, i) => [key, i]));
      return () => {
        let sum = 0;
        for (let i = 0; i < size; i++) sum += map.get(keys[i]);
        return sum;
      };
    });
    add({ method: 'Set add', kind, size, issues: kind === 'smi' ? ['RIY-413'] : [] }, () => () => {
      const set = new Set();
      for (let i = 0; i < size; i++) set.add(keys[i]);
      return set.size;
    });
    add({ method: 'Set has', kind, size }, () => {
      const set = new Set(keys);
      return () => {
        let hits = 0;
        for (let i = 0; i < size; i++) if (set.has(keys[i])) hits++;
        return hits;
      };
    });
  }
  add({ method: 'Map iterate', variant: 'for of', size, issues: ['RIY-453'] }, () => {
    const map = new Map(makeArray('packed-smi', size).map((i) => [i, i]));
    return () => {
      let sum = 0;
      for (const [key, value] of map) sum += key + value;
      return sum;
    };
  });
  add({ method: 'Map iterate', variant: 'forEach', size }, () => {
    const map = new Map(makeArray('packed-smi', size).map((i) => [i, i]));
    return () => {
      let sum = 0;
      map.forEach((value) => {
        sum += value;
      });
      return sum;
    };
  });
  for (const method of ['union', 'intersection', 'difference', 'isSubsetOf']) {
    add({ method: `Set ${method}`, kind: 'smi', size, issues: method === 'intersection' ? ['RIY-226'] : [] }, () => {
      const left = new Set(makeArray('packed-smi', size));
      const right = new Set(makeArray('packed-smi', size, (i) => i + size / 2));
      return () => left[method](right) !== null;
    });
  }
  add({ method: 'WeakMap', variant: 'set and get', size }, () => {
    const keys = makeArray('packed-object', size);
    return () => {
      const map = new WeakMap();
      for (let i = 0; i < size; i++) map.set(keys[i], i);
      return map.get(keys[500]);
    };
  });
});
