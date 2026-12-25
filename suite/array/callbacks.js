defineSuite({ category: 'array', group: 'callbacks', title: 'Callback shapes' }, (add) => {
  const size = 1000;
  const methods = {
    map: (a, callback) => a.map(callback).length,
    filter: (a, callback) => a.filter(callback).length,
    forEach: (a, callback) => {
      a.forEach(callback);
      return a.length;
    },
  };
  const callbacks = {
    'index argument': () => (x, i) => x + i,
    'array argument': () => (x, i, all) => x + all[all.length - 1 - i],
    'bound function': () =>
      function (x) {
        return x + this.offset;
      }.bind({ offset: 1 }),
    'outer state': () => {
      const state = { total: 0 };
      return (x) => {
        state.total = (state.total + x) & 0xffff;
        return state.total;
      };
    },
    'default parameter': () => (x, _i, _all, step = 1) => x + step,
    'rest parameters': () => (...rest) => rest[0] + rest.length,
    'destructured parameter': () => ({ length = 1 }) => length,
    'try catch': () => (x) => {
      try {
        return x + 1;
      } catch {
        return 0;
      }
    },
  };

  for (const [method, operation] of Object.entries(methods)) {
    for (const [variant, createCallback] of Object.entries(callbacks)) {
      add({ method, kind: 'packed-smi', variant, size }, () => {
        const a = makeArray('packed-smi', size);
        const callback = createCallback();
        return () => operation(a, callback);
      });
    }
  }

  for (const [method, kind, variant, callback] of [
    ['map', 'packed-smi', 'String', String],
    ['map', 'packed-double', 'Math.sqrt', Math.sqrt],
    ['map', 'packed-double', 'Math.floor', Math.floor],
    ['map', 'packed-string', 'Number', Number],
    ['map', 'packed-string', 'parseFloat', parseFloat],
    ['filter', 'packed-smi', 'Boolean', Boolean],
    ['filter', 'packed-double', 'Number.isInteger', Number.isInteger],
  ]) {
    add({ method, kind, variant, size }, () => {
      const a = kind === 'packed-string' ? makeArray(kind, size, (i) => `${i}.5`) : makeArray(kind, size);
      return () => a[method](callback).length;
    });
  }

  for (const [variant, reduce] of [
    ['no initial value', (a) => a.reduce((sum, x) => sum + x)],
    ['index argument', (a) => a.reduce((sum, x, i) => sum + x * i, 0)],
    ['maximum', (a) => a.reduce((max, x) => (x > max ? x : max), -1)],
    ['string accumulator', (a) => a.reduce((text, x) => text + x, '').length],
    ['push accumulator', (a) => a.reduce((list, x) => (list.push(x), list), []).length],
    [
      'object accumulator',
      (a) =>
        a.reduce((counts, x) => {
          counts[x % 10] = (counts[x % 10] ?? 0) + 1;
          return counts;
        }, {})[0],
    ],
    ['Map accumulator', (a) => a.reduce((counts, x) => counts.set(x % 10, (counts.get(x % 10) ?? 0) + 1), new Map()).size],
  ]) {
    add({ method: 'reduce', kind: 'packed-smi', variant, size }, () => {
      const a = makeArray('packed-smi', size);
      return () => reduce(a);
    });
  }
});
