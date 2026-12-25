defineSuite({ category: 'array', group: 'write', title: 'Element writes and property checks' }, (add) => {
  const size = 1024;

  for (const kind of ELEMENT_KINDS) {
    add({ method: 'random write', kind, size }, () => {
      const a = makeArray(kind, size);
      const value = elementOf(kind, 7);
      return () => {
        for (let i = 0; i < size; i++) a[(i * 397) & 1023] = value;
        return a.length;
      };
    });
    add({ method: 'swap ends', kind, size }, () => {
      const a = makeArray(kind, size);
      return () => {
        for (let i = 0, j = size - 1; i < j; i++, j--) {
          const swapped = a[i];
          a[i] = a[j];
          a[j] = swapped;
        }
        return a.length;
      };
    });
    add({ method: 'in operator', kind, size, issues: ['RIY-352'] }, () => {
      const a = makeArray(kind, size);
      return () => {
        let hits = 0;
        for (let i = 0; i < size; i++) if (i in a) hits++;
        return hits;
      };
    });
    add({ method: 'Object.hasOwn', kind, size }, () => {
      const a = makeArray(kind, size);
      return () => {
        let hits = 0;
        for (let i = 0; i < size; i++) if (Object.hasOwn(a, i)) hits++;
        return hits;
      };
    });
  }

  for (const kind of ['packed-smi', 'packed-double', 'holey-smi', 'holey-double']) {
    add({ method: 'increment', kind, size }, () => {
      const a = makeArray(kind, size);
      a[1] = elementOf(kind, 1);
      return () => {
        for (let i = 0; i < size; i++) a[i]++;
        for (let i = 0; i < size; i++) a[i]--;
        return a[0];
      };
    });
  }
  add({ method: 'overflow', kind: 'packed-smi', variant: 'integers grow past 32 bits', size }, () => {
    const source = makeArray('packed-smi', size, (i) => 2 ** 29 + i);
    return () => {
      const a = source.slice();
      for (let i = 0; i < size; i++) a[i] *= 16;
      return a[0];
    };
  });
  add({ method: 'preallocated write', kind: 'holey-smi', size }, () => () => {
    const a = new Array(size);
    for (let i = 0; i < size; i++) a[i] = i;
    return a.length;
  });
  add({ method: 'preallocated write', kind: 'holey-double', size }, () => () => {
    const a = new Array(size);
    for (let i = 0; i < size; i++) a[i] = i + 0.5;
    return a.length;
  });
  add({ method: 'preallocated write', kind: 'holey-object', size }, () => () => {
    const a = new Array(size);
    for (let i = 0; i < size; i++) a[i] = { id: i };
    return a.length;
  });
  add({ method: 'string index', kind: 'packed-smi', variant: 'read', size }, () => {
    const a = makeArray('packed-smi', size);
    const keys = Object.keys(a);
    return () => {
      let total = 0;
      for (let i = 0; i < keys.length; i++) total += a[keys[i]];
      return total;
    };
  });
  add({ method: 'named property', kind: 'packed-smi', variant: 'read and write', size }, () => {
    const a = makeArray('packed-smi', size);
    a.total = 0;
    return () => {
      for (let i = 0; i < size; i++) a.total = (a.total + a[i]) & 0xffff;
      return a.total;
    };
  });
  add({ method: 'delete', kind: 'holey-smi', variant: 'and restore', size }, () => {
    const a = makeArray('holey-smi', size);
    return () => {
      for (let i = 0; i < size; i += 8) {
        delete a[i];
        a[i] = i;
      }
      return a.length;
    };
  });
  add({ method: 'Object.defineProperty', kind: 'packed-smi', variant: 'plain element', size: 100 }, () => {
    const a = makeArray('packed-smi', 100);
    return () => {
      for (let i = 0; i < 100; i++) Object.defineProperty(a, i, { value: i, writable: true, enumerable: true, configurable: true });
      return a.length;
    };
  });
});
