defineSuite({ category: 'array', group: 'holes', title: 'Arrays with many holes' }, (add) => {
  const size = 1000;
  const operations = {
    'for index': (a) => {
      let hits = 0;
      for (let i = 0; i < a.length; i++) if (a[i] !== undefined) hits++;
      return hits;
    },
    'for of': (a) => {
      let hits = 0;
      for (const x of a) if (x !== undefined) hits++;
      return hits;
    },
    'for in': (a) => {
      let hits = 0;
      for (const key in a) hits += key.length;
      return hits;
    },
    forEach: (a) => {
      let hits = 0;
      a.forEach(() => hits++);
      return hits;
    },
    map: (a) => a.map((x) => x + 1).length,
    filter: (a) => a.filter(() => true).length,
    reduce: (a) => a.reduce((sum, x) => sum + x, 0),
    indexOf: (a) => a.indexOf(-1),
    includes: (a) => a.includes(-1),
    findIndex: (a) => a.findIndex((x) => x === -1),
    slice: (a) => a.slice().length,
    concat: (a) => a.concat(a).length,
    spread: (a) => [...a].length,
    flat: (a) => a.flat().length,
    join: (a) => a.join().length,
    sort: (a) => a.slice().sort((x, y) => x - y).length,
    reverse: (a) => a.reverse().length,
    'Object.keys': (a) => Object.keys(a).length,
  };

  for (const [variant, stride] of [
    ['every other element', 2],
    ['one element in 100', 100],
    ['only holes', Infinity],
  ]) {
    for (const [method, operation] of Object.entries(operations)) {
      add({ method, kind: 'holey-smi', variant, size }, () => {
        const a = new Array(size);
        if (stride !== Infinity) for (let i = 0; i < size; i += stride) a[i] = i;
        return () => operation(a);
      });
    }
  }
});
