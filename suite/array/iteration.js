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
    add({ method: 'for of', kind, size }, () => {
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

  for (const kind of ['packed-smi', 'packed-object', 'holey-smi']) {
    add({ method: 'for in', kind, size }, () => {
      const a = makeArray(kind, size);
      return () => {
        let hits = 0;
        for (const key in a) if (a[key] !== undefined) hits++;
        return hits;
      };
    });
    add({ method: 'entries', kind, size }, () => {
      const a = makeArray(kind, size);
      return () => {
        let total = 0;
        for (const [i, x] of a.entries()) if (x !== undefined) total += i;
        return total;
      };
    });
    add({ method: 'keys', kind, size }, () => {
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
});
