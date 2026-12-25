defineSuite({ category: 'array', group: 'access', title: 'Element access' }, (add) => {
  const size = 1024;

  for (const [variant, read] of [
    ['a[a.length - 1]', (a) => a[a.length - 1]],
    ['at(-1)', (a) => a.at(-1)],
    ['slice(-1)[0]', (a) => a.slice(-1)[0]],
    ['toReversed()[0]', (a) => a.toReversed()[0]],
  ]) {
    add({ method: 'last element', kind: 'packed-smi', variant, size }, () => {
      const a = makeArray('packed-smi', size);
      return () => read(a);
    });
  }
  add({ method: 'at', kind: 'packed-smi', variant: 'positive index', size }, () => {
    const a = makeArray('packed-smi', size);
    return () => {
      let sum = 0;
      for (let i = 0; i < size; i++) sum += a.at(i);
      return sum;
    };
  });
  for (const [variant, valueAt, read] of [
    ['defaults', (i) => [i], ([a = 1, b = 2, c = 3]) => a + b + c],
    ['skipped elements', (i) => [i, i + 1, i + 2, i + 3], ([, b, , d]) => b + d],
    ['nested', (i) => [i, [i + 1, [i + 2]]], ([a, [b, [c]]]) => a + b + c],
    ['array of objects', (i) => [{ id: i }, { id: i + 1 }], ([{ id: a }, { id: b }]) => a + b],
  ]) {
    add({ method: 'destructuring', variant, size }, () => {
      const items = makeArray('packed-object', size, valueAt);
      return () => {
        let sum = 0;
        for (let i = 0; i < size; i++) sum += read(items[i]);
        return sum;
      };
    });
  }
  add({ method: 'destructuring', variant: 'returned pair', size }, () => {
    const divide = (x, y) => [Math.floor(x / y), x % y];
    return () => {
      let sum = 0;
      for (let i = 0; i < size; i++) {
        const [quotient, remainder] = divide(i, 7);
        sum += quotient + remainder;
      }
      return sum;
    };
  });

  for (const kind of [...ELEMENT_KINDS, 'dictionary-smi']) {
    add({ method: 'random read', kind, size }, () => {
      const a = makeArray(kind, size);
      return () => {
        let hits = 0;
        for (let i = 0; i < size; i++) if (a[(i * 397) & 1023] !== undefined) hits++;
        return hits;
      };
    });
    add({ method: 'at', kind, variant: 'negative index', size }, () => {
      const a = makeArray(kind, size);
      return () => {
        let hits = 0;
        for (let i = 1; i <= size; i++) if (a.at(-i) !== undefined) hits++;
        return hits;
      };
    });
  }
  add({ method: 'index read', kind: 'packed-smi', variant: 'out of bounds', size }, () => {
    const a = makeArray('packed-smi', size);
    return () => {
      let hits = 0;
      for (let i = 0; i < size + 64; i++) if (a[i] === undefined) hits++;
      return hits;
    };
  });
  add({ method: 'stride read', kind: 'packed-double', variant: 'every 16th', size: 65536 }, () => {
    const a = makeArray('packed-double', 65536);
    return () => {
      let sum = 0;
      for (let i = 0; i < a.length; i += 16) sum += a[i];
      return sum;
    };
  });
  add({ method: 'destructuring', kind: 'packed-smi', variant: 'first three', size }, () => {
    const pairs = Array.from({ length: size }, (_, i) => [i, i + 1, i + 2]);
    return () => {
      let sum = 0;
      for (let i = 0; i < size; i++) {
        const [a, b, c] = pairs[i];
        sum += a + b + c;
      }
      return sum;
    };
  });
  add({ method: 'destructuring', kind: 'packed-smi', variant: 'swap', size }, () => {
    const a = makeArray('packed-smi', size);
    return () => {
      for (let i = 1; i < size; i++) [a[i - 1], a[i]] = [a[i], a[i - 1]];
      return a.length;
    };
  });
  add({ method: 'destructuring', kind: 'packed-smi', variant: 'rest', size: 16 }, () => {
    const a = makeArray('packed-smi', 16);
    return () => {
      const [first, ...rest] = a;
      return first + rest.length;
    };
  });
  for (const [variant, read] of [
    ['row major', (grid, i, j) => grid[i][j]],
    ['column major', (grid, i, j) => grid[j][i]],
  ]) {
    add({ method: '2D read', kind: 'packed-double', variant, size: 128 }, () => {
      const grid = Array.from({ length: 128 }, () => makeArray('packed-double', 128));
      return () => {
        let sum = 0;
        for (let i = 0; i < 128; i++) for (let j = 0; j < 128; j++) sum += read(grid, i, j);
        return sum;
      };
    });
  }
});
