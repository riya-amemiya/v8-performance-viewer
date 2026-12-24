defineSuite({ category: 'array', group: 'scaling', title: 'Scaling with size' }, (add) => {
  const operations = {
    'for index': (a) => {
      let sum = 0;
      for (let i = 0; i < a.length; i++) sum += a[i];
      return sum;
    },
    'for of': (a) => {
      let sum = 0;
      for (const x of a) sum += x;
      return sum;
    },
    map: (a) => a.map((x) => x + 1).length,
    filter: (a) => a.filter((x) => x % 2 === 0).length,
    reduce: (a) => a.reduce((sum, x) => sum + x, 0),
    indexOf: (a) => a.indexOf(-1),
    slice: (a) => a.slice().length,
    concat: (a) => a.concat(a).length,
    spread: (a) => [...a].length,
    sort: (a) => a.slice().sort((x, y) => x - y).length,
    push: (a) => {
      const copy = [];
      for (let i = 0; i < a.length; i++) copy.push(a[i]);
      return copy.length;
    },
    join: (a) => a.join().length,
  };

  for (const [method, operation] of Object.entries(operations)) {
    for (const size of [4, 32, 256, 2048, 16384, 131072]) {
      add({ method, kind: 'packed-smi', size }, () => {
        const a = makeArray('packed-smi', size, (i) => scrambled(i, 1 << 20));
        return () => operation(a);
      });
    }
  }
});
