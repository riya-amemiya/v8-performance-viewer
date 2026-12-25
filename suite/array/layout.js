defineSuite({ category: 'array', group: 'layout', title: 'Data layout, nesting, and large arrays' }, (add) => {
  const size = 1000;
  const layouts = {
    'array of objects': [
      () => {
        const points = [];
        for (let i = 0; i < size; i++) points.push({ x: i, y: i + 0.5 });
        return points;
      },
      (points) => {
        let sum = 0;
        for (let i = 0; i < points.length; i++) sum += points[i].x * points[i].y;
        return sum;
      },
    ],
    'array of pairs': [
      () => {
        const points = [];
        for (let i = 0; i < size; i++) points.push([i, i + 0.5]);
        return points;
      },
      (points) => {
        let sum = 0;
        for (let i = 0; i < points.length; i++) sum += points[i][0] * points[i][1];
        return sum;
      },
    ],
    'object of arrays': [
      () => {
        const points = { x: [], y: [] };
        for (let i = 0; i < size; i++) {
          points.x.push(i);
          points.y.push(i + 0.5);
        }
        return points;
      },
      ({ x, y }) => {
        let sum = 0;
        for (let i = 0; i < x.length; i++) sum += x[i] * y[i];
        return sum;
      },
    ],
    'interleaved array': [
      () => {
        const points = [];
        for (let i = 0; i < size; i++) points.push(i, i + 0.5);
        return points;
      },
      (points) => {
        let sum = 0;
        for (let i = 0; i < points.length; i += 2) sum += points[i] * points[i + 1];
        return sum;
      },
    ],
  };

  for (const [variant, [build, sum]] of Object.entries(layouts)) {
    add({ method: 'build points', variant, size }, () => () => build() !== null);
    add({ method: 'sum points', variant, size }, () => {
      const points = build();
      return () => sum(points);
    });
  }

  add({ method: '2D read', kind: 'packed-double', variant: 'flat array', size: 128 }, () => {
    const grid = makeArray('packed-double', 128 * 128);
    return () => {
      let sum = 0;
      for (let i = 0; i < 128; i++) for (let j = 0; j < 128; j++) sum += grid[i * 128 + j];
      return sum;
    };
  });
  add({ method: '2D write', kind: 'packed-smi', variant: 'nested arrays', size: 128 }, () => {
    const grid = Array.from({ length: 128 }, () => makeArray('packed-smi', 128));
    return () => {
      for (let i = 0; i < 128; i++) for (let j = 0; j < 128; j++) grid[i][j] = i ^ j;
      return grid[1][1];
    };
  });
  add({ method: '2D write', kind: 'packed-smi', variant: 'flat array', size: 128 }, () => {
    const grid = makeArray('packed-smi', 128 * 128);
    return () => {
      for (let i = 0; i < 128; i++) for (let j = 0; j < 128; j++) grid[i * 128 + j] = i ^ j;
      return grid[129];
    };
  });
  add({ method: '3D read', kind: 'packed-smi', variant: 'nested arrays', size: 24 }, () => {
    const cube = Array.from({ length: 24 }, () => Array.from({ length: 24 }, () => makeArray('packed-smi', 24)));
    return () => {
      let sum = 0;
      for (let i = 0; i < 24; i++) for (let j = 0; j < 24; j++) for (let k = 0; k < 24; k++) sum += cube[i][j][k];
      return sum;
    };
  });
  add({ method: 'nested for of', kind: 'packed-smi', variant: 'rows of uneven length', size: 128 }, () => {
    const rows = Array.from({ length: 128 }, (_, i) => makeArray('packed-smi', i));
    return () => {
      let sum = 0;
      for (const row of rows) for (const x of row) sum += x;
      return sum;
    };
  });
  add({ method: 'ring buffer', kind: 'packed-smi', size: 1024 }, () => {
    const ring = makeArray('packed-smi', 1024);
    const state = { head: 0 };
    return () => {
      let sum = 0;
      for (let i = 0; i < 1024; i++) {
        const slot = (state.head + i * 7) & 1023;
        sum += ring[slot];
        ring[slot] = i;
      }
      state.head = (state.head + 1) & 1023;
      return sum;
    };
  });

  add({ method: 'allocate', variant: '1000 empty arrays', size }, () => () => {
    const arrays = [];
    for (let i = 0; i < size; i++) arrays.push([]);
    return arrays.length;
  });
  add({ method: 'allocate', variant: '1000 arrays with one push', size }, () => () => {
    const arrays = [];
    for (let i = 0; i < size; i++) {
      const single = [];
      single.push(i);
      arrays.push(single);
    }
    return arrays.length;
  });
  add({ method: 'allocate', variant: '1000 short-lived triples', size }, () => () => {
    let sum = 0;
    for (let i = 0; i < size; i++) {
      const triple = [i, i + 1, i + 2];
      sum += triple[i % 3];
    }
    return sum;
  });

  for (const [method, operation] of [
    ['push', undefined],
    ['slice', (a) => a.slice().length],
    ['map', (a) => a.map((x) => x).length],
    ['fill', (a) => a.fill(a[0]).length],
    ['reverse', (a) => a.reverse().length],
    ['indexOf', (a) => a.indexOf(null)],
    ['concat', (a) => a.concat(a).length],
    ['push pop', (a) => [a.push(a[0]), a.pop()].length],
  ]) {
    for (const kind of ['packed-smi', 'packed-double', 'packed-object']) {
      const issues = { 'fill packed-smi': ['RIY-409'], 'fill packed-double': ['RIY-386'] }[`${method} ${kind}`];
      add({ method, kind, variant: 'large array', size: 1000000, issues }, () => {
        const a = makeArray(kind, 1000000);
        return operation === undefined
          ? () => {
              const copy = [];
              for (let i = 0; i < a.length; i++) copy.push(a[i]);
              return copy.length;
            }
          : () => operation(a);
      });
    }
  }
});
