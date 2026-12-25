defineSuite({ category: 'array', group: 'values', title: 'Element values' }, (add) => {
  const size = 1000;
  const day = 24 * 60 * 60 * 1000;
  const values = {
    'negative integers': [(i) => -i - 1, 1],
    'integers above 32 bits': [(i) => i * 2 ** 33, -1],
    'NaN': [() => NaN, 0],
    'booleans': [(i) => i % 2 === 0, 'missing'],
    'undefined': [() => undefined, null],
    'null and integers': [(i) => (i % 2 === 0 ? null : i), -1],
    'integers and doubles': [(i) => (i % 2 === 0 ? i : i + 0.5), -1],
    'integers and strings': [(i) => (i % 2 === 0 ? i : `key${i}`), -1],
    'BigInts': [(i) => BigInt(i), -1n],
    'symbols': [(i) => Symbol(i), Symbol('missing')],
    'functions': [(i) => () => i, () => -1],
    'dates': [(i) => new Date(i * day), new Date(0)],
    'long strings': [(i) => `${'x'.repeat(100)}${i}`, `${'x'.repeat(100)}-1`],
    'objects of four shapes': [(i) => [{ a: i }, { b: i }, { a: i, b: i }, { c: i, a: i }][i % 4], {}],
  };
  const operations = {
    'includes miss': (a, absent) => a.includes(absent),
    'indexOf miss': (a, absent) => a.indexOf(absent),
    'map typeof': (a) => a.map((x) => typeof x).length,
    'for of truthy': (a) => {
      let hits = 0;
      for (const x of a) if (x) hits++;
      return hits;
    },
    'push copy': (a) => {
      const copy = [];
      for (let i = 0; i < a.length; i++) copy.push(a[i]);
      return copy.length;
    },
  };

  for (const [method, operation] of Object.entries(operations)) {
    for (const [variant, [valueAt, absent]] of Object.entries(values)) {
      const issues = variant === 'BigInts' && method.endsWith('miss') ? ['RIY-397'] : [];
      add({ method, variant, size, issues }, () => {
        const a = makeArray('packed-any', size, valueAt);
        return () => operation(a, absent);
      });
    }
  }

  for (const variant of ['negative integers', 'booleans', 'null and integers', 'integers and strings', 'BigInts', 'dates', 'long strings']) {
    const [valueAt] = values[variant];
    add({ method: 'join', variant, size }, () => {
      const a = makeArray('packed-any', size, valueAt);
      return () => a.join().length;
    });
    add({ method: 'sort default order', variant, size: 100 }, () => {
      const source = makeArray('packed-any', 100, (i) => valueAt(scrambled(i, 100)));
      return () => source.slice().sort().length;
    });
  }

  add({ method: 'reduce', variant: 'BigInts', size }, () => {
    const a = makeArray('packed-any', size, BigInt);
    return () => a.reduce((sum, x) => sum + x, 0n);
  });
  add({ method: 'property read', variant: 'objects of four shapes', size }, () => {
    const a = makeArray('packed-any', size, values['objects of four shapes'][0]);
    return () => {
      let hits = 0;
      for (let i = 0; i < a.length; i++) if (a[i].a !== undefined) hits++;
      return hits;
    };
  });
});
