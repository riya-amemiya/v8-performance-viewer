defineSuite({ category: 'array', group: 'iteration', title: 'Iteration' }, (add) => {
  const size = 1000;

  for (const kind of [...ELEMENT_KINDS, 'dictionary-smi']) {
    add({ method: 'for index', kind, size }, () => {
      const a = makeArray(kind, size);
      return () => {
        let hits = 0;
        for (let i = 0; i < a.length; i++) if (a[i] !== undefined) hits++;
        return hits;
      };
    });
    add({ method: 'for of', kind, size, issues: ['RIY-453'] }, () => {
      const a = makeArray(kind, size);
      return () => {
        let hits = 0;
        for (const x of a) if (x !== undefined) hits++;
        return hits;
      };
    });
    add({ method: 'forEach', kind, size }, () => {
      const a = makeArray(kind, size);
      return () => {
        let hits = 0;
        a.forEach((x) => {
          if (x !== undefined) hits++;
        });
        return hits;
      };
    });
  }

  for (const kind of [...ELEMENT_KINDS, 'dictionary-smi']) {
    add({ method: 'for in', kind, size }, () => {
      const a = makeArray(kind, size);
      return () => {
        let hits = 0;
        for (const key in a) if (a[key] !== undefined) hits++;
        return hits;
      };
    });
    add({ method: 'entries', kind, size, issues: ['RIY-453'] }, () => {
      const a = makeArray(kind, size);
      return () => {
        let total = 0;
        for (const [i, x] of a.entries()) if (x !== undefined) total += i;
        return total;
      };
    });
    add({ method: 'keys', kind, size, issues: ['RIY-453'] }, () => {
      const a = makeArray(kind, size);
      return () => {
        let total = 0;
        for (const i of a.keys()) total += i;
        return total;
      };
    });
  }

  add({ method: 'for index', kind: 'packed-smi', variant: 'reverse', size }, () => {
    const a = makeArray('packed-smi', size);
    return () => {
      let total = 0;
      for (let i = a.length - 1; i >= 0; i--) total += a[i];
      return total;
    };
  });
  add({ method: 'for of', kind: 'packed-smi', variant: 'early break', size }, () => {
    const a = makeArray('packed-smi', size);
    return () => {
      let total = 0;
      for (const x of a) {
        if (x === 10) break;
        total += x;
      }
      return total;
    };
  });
  add({ method: 'values', kind: 'packed-smi', variant: 'iterator helpers', size }, () => {
    const a = makeArray('packed-smi', size);
    return () =>
      a
        .values()
        .filter((x) => x % 2 === 0)
        .map((x) => x + 1)
        .take(100)
        .toArray().length;
  });
  add({ method: 'for of', kind: 'packed-smi', variant: 'custom iterator', size }, () => {
    const a = makeArray('packed-smi', size);
    a[Symbol.iterator] = function* () {
      for (let i = 0; i < this.length; i++) yield this[i];
    };
    return () => {
      let total = 0;
      for (const x of a) total += x;
      return total;
    };
  });
  for (const [method, variant, operation] of [
    [
      'for index',
      'cached length',
      (a) => {
        let total = 0;
        for (let i = 0, { length } = a; i < length; i++) total += a[i];
        return total;
      },
    ],
    [
      'for index',
      'continue on odd',
      (a) => {
        let total = 0;
        for (let i = 0; i < a.length; i++) {
          if (a[i] % 2 !== 0) continue;
          total += a[i];
        }
        return total;
      },
    ],
    [
      'for index',
      'adjacent pairs',
      (a) => {
        let total = 0;
        for (let i = 1; i < a.length; i++) total += a[i] - a[i - 1];
        return total;
      },
    ],
    [
      'while',
      'index',
      (a) => {
        let total = 0;
        let i = 0;
        while (i < a.length) total += a[i++];
        return total;
      },
    ],
    [
      'iterator next',
      'manual loop',
      (a) => {
        const iterator = a[Symbol.iterator]();
        let total = 0;
        for (let step = iterator.next(); !step.done; step = iterator.next()) total += step.value;
        return total;
      },
    ],
    [
      'for of',
      'try catch in body',
      (a) => {
        let total = 0;
        for (const x of a) {
          try {
            total += x;
          } catch {
            total = 0;
          }
        }
        return total;
      },
    ],
    [
      'for of',
      'generator delegates to array',
      (a) => {
        const values = function* () {
          yield* a;
        };
        let total = 0;
        for (const x of values()) total += x;
        return total;
      },
    ],
    [
      'recursion',
      'index',
      (a) => {
        const sum = (i) => (i === a.length ? 0 : a[i] + sum(i + 1));
        return sum(0);
      },
    ],
    ['iterator helpers', 'reduce', (a) => a.values().reduce((total, x) => total + x, 0)],
    ['iterator helpers', 'map toArray', (a) => a.values().map((x) => x + 1).toArray().length],
    ['iterator helpers', 'filter toArray', (a) => a.values().filter((x) => x % 2 === 0).toArray().length],
    ['iterator helpers', 'drop take', (a) => a.values().drop(100).take(100).toArray().length],
    ['iterator helpers', 'flatMap', (a) => a.values().flatMap((x) => [x, x]).toArray().length],
    ['iterator helpers', 'some', (a) => a.values().some((x) => x === -1)],
  ]) {
    add({ method, kind: 'packed-smi', variant, size }, () => {
      const a = makeArray('packed-smi', size);
      return () => operation(a);
    });
  }
});
