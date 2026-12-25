defineSuite({ category: 'array', group: 'receivers', title: 'Methods on unusual receivers' }, (add) => {
  const operations = {
    map: (a) => Array.prototype.map.call(a, (x) => x).length,
    indexOf: (a) => Array.prototype.indexOf.call(a, -1),
    slice: (a) => Array.prototype.slice.call(a).length,
    forEach: (a) => {
      let total = 0;
      Array.prototype.forEach.call(a, (x) => {
        total += x;
      });
      return total;
    },
    filter: (a) => Array.prototype.filter.call(a, (x) => x % 2 === 0).length,
    reduce: (a) => Array.prototype.reduce.call(a, (sum, x) => sum + x, 0),
    includes: (a) => Array.prototype.includes.call(a, -1),
    join: (a) => Array.prototype.join.call(a).length,
    'index read': (a) => {
      let total = 0;
      for (let i = 0; i < a.length; i++) total += a[i];
      return total;
    },
  };
  const receivers = {
    'array-like object': [
      1000,
      (size) => {
        const arrayLike = { length: size };
        for (let i = 0; i < size; i++) arrayLike[i] = i;
        return arrayLike;
      },
    ],
    'subclass': [1000, (size) => (class Vector extends Array {}).from(makeArray('packed-smi', size))],
    'frozen': [1000, (size) => Object.freeze(makeArray('packed-smi', size))],
    'sealed': [1000, (size) => Object.seal(makeArray('packed-smi', size))],
    'not extensible': [1000, (size) => Object.preventExtensions(makeArray('packed-smi', size))],
    'extra named property': [1000, (size) => Object.assign(makeArray('packed-smi', size), { label: 'extra' })],
    'getter element': [
      1000,
      (size) => Object.defineProperty(makeArray('packed-smi', size), 0, { get: () => 0, enumerable: true, configurable: true }),
    ],
    'typed array': [1000, (size) => Int32Array.from(makeArray('packed-smi', size))],
    'arguments object': [
      100,
      (size) =>
        (function () {
          return arguments;
        })(...makeArray('packed-smi', size)),
    ],
    'proxy': [100, (size) => new Proxy(makeArray('packed-smi', size), {})],
  };
  const inShapesGroup = new Set(
    ['map', 'indexOf', 'slice', 'forEach'].flatMap((method) =>
      ['array-like object', 'subclass', 'frozen', 'proxy'].map((variant) => `${method} ${variant}`),
    ),
  );

  for (const [method, operation] of Object.entries(operations)) {
    for (const [variant, [size, createReceiver]] of Object.entries(receivers)) {
      if (inShapesGroup.has(`${method} ${variant}`)) continue;
      add({ method, variant, size }, () => {
        const a = createReceiver(size);
        return () => operation(a);
      });
    }
  }

  for (const variant of ['subclass', 'frozen', 'sealed', 'extra named property', 'getter element', 'typed array', 'arguments object', 'proxy']) {
    const [size, createReceiver] = receivers[variant];
    add({ method: 'for of', variant, size }, () => {
      const a = createReceiver(size);
      return () => {
        let total = 0;
        for (const x of a) total += x;
        return total;
      };
    });
    add({ method: 'spread', variant, size }, () => {
      const a = createReceiver(size);
      return () => [...a].length;
    });
  }

  for (const method of ['filter', 'includes', 'join', 'for of', 'index read']) {
    const operation = {
      'filter': (a) => a.filter((x) => x !== undefined).length,
      'includes': (a) => a.includes(-1),
      'join': (a) => a.join().length,
      'for of': (a) => {
        let hits = 0;
        for (const x of a) if (x !== undefined) hits++;
        return hits;
      },
      'index read': (a) => {
        let hits = 0;
        for (let i = 0; i < a.length; i++) if (a[i] !== undefined) hits++;
        return hits;
      },
    }[method];
    add({ method, variant: 'mixed kinds at one call site', size: 100 }, () => {
      const arrays = ELEMENT_KINDS.map((kind) => makeArray(kind, 100));
      return () => {
        let total = 0;
        for (let i = 0; i < arrays.length; i++) total += Number(operation(arrays[i]));
        return total;
      };
    });
  }
});
