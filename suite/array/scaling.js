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
    forEach: (a) => {
      let sum = 0;
      a.forEach((x) => {
        sum += x;
      });
      return sum;
    },
    includes: (a) => a.includes(-1),
    lastIndexOf: (a) => a.lastIndexOf(-1),
    findIndex: (a) => a.findIndex((x) => x === -1),
    flatMap: (a) => a.flatMap((x) => [x, x]).length,
    fill: (a) => a.fill(1).length,
    reverse: (a) => a.reverse().length,
    toReversed: (a) => a.toReversed().length,
    toSorted: (a) => a.toSorted((x, y) => x - y).length,
    'Array.from': (a) => Array.from(a).length,
    'splice middle': (a) => {
      a.splice(a.length / 2, 1);
      a.splice(a.length / 2, 0, 1);
      return a.length;
    },
    'shift push': (a) => {
      a.push(1);
      return a.shift();
    },
  };

  for (const [method, operation] of Object.entries(operations)) {
    for (const size of [4, 32, 256, 2048, 16384, 131072]) {
      const issues = { 'concat 4': ['RIY-347'], 'filter 131072': ['RIY-392'] }[`${method} ${size}`];
      add({ method, kind: 'packed-smi', size, issues }, () => {
        const a = makeArray('packed-smi', size, (i) => scrambled(i, 1 << 20));
        return () => operation(a);
      });
    }
  }
});
