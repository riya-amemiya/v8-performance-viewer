defineSuite({ category: 'array', group: 'protectors', title: 'After changing Array built-ins' }, (add) => {
  const size = 1000;
  const operations = {
    'index read': (a) => {
      let hits = 0;
      for (let i = 0; i < a.length; i++) if (a[i] !== undefined) hits++;
      return hits;
    },
    'for of': (a) => {
      let hits = 0;
      for (const x of a) if (x !== undefined) hits++;
      return hits;
    },
    'forEach': (a) => {
      let hits = 0;
      a.forEach(() => hits++);
      return hits;
    },
    'map': (a) => a.map((x) => x).length,
    'filter': (a) => a.filter(() => true).length,
    'reduce': (a) => a.reduce((sum, x) => sum + x, 0),
    'indexOf': (a) => a.indexOf(-1),
    'includes': (a) => a.includes(-1),
    'join': (a) => a.join().length,
    'slice': (a) => a.slice().length,
    'concat': (a) => a.concat(a).length,
    'flat': (a) => a.flat().length,
    'splice': (a) => a.splice(0, 1, 0).length,
    'push pop': (a) => {
      a.push(1);
      return a.pop();
    },
    'spread': (a) => [...a].length,
    'spread arguments': (a) => Math.max(...a),
    'destructuring': (a) => {
      const [first, second, third] = a;
      return [first, second, third].length;
    },
    'Array.from': (a) => Array.from(a).length,
    'new Set': (a) => new Set(a).size,
  };
  const changes = {
    'element on Array.prototype': [
      () => {
        Array.prototype[100000] = 1;
      },
      ['index read', 'forEach', 'map', 'filter', 'reduce', 'indexOf', 'includes', 'join', 'slice', 'concat', 'flat', 'push pop'],
    ],
    'patched iterator next': [
      () => {
        const prototype = Object.getPrototypeOf([][Symbol.iterator]());
        const { next } = prototype;
        prototype.next = function () {
          return next.call(this);
        };
      },
      ['for of', 'spread', 'spread arguments', 'destructuring', 'Array.from', 'new Set'],
    ],
    'patched Symbol.iterator': [
      () => {
        const { values } = Array.prototype;
        Array.prototype[Symbol.iterator] = function () {
          return values.call(this);
        };
      },
      ['for of', 'spread', 'spread arguments', 'destructuring', 'Array.from', 'new Set'],
    ],
    'patched Symbol.species': [
      () => {
        Object.defineProperty(Array, Symbol.species, { get: () => Array, configurable: true });
      },
      ['map', 'filter', 'slice', 'splice', 'concat', 'flat'],
    ],
    'Symbol.isConcatSpreadable on Array.prototype': [
      () => {
        Array.prototype[Symbol.isConcatSpreadable] = true;
      },
      ['concat'],
    ],
  };

  for (const [variant, [change, methods]] of Object.entries(changes)) {
    for (const method of methods) {
      const operation = operations[method];
      add({ method, kind: 'holey-smi', variant, size }, () => {
        change();
        const a = makeArray('holey-smi', size);
        return () => operation(a);
      });
    }
  }
});
