defineSuite({ category: 'array', group: 'search', title: 'Search' }, (add) => {
  const size = 1000;

  for (const kind of [...ELEMENT_KINDS, 'dictionary-smi']) {
    for (const method of ['indexOf', 'lastIndexOf', 'includes']) {
      const issues = method === 'lastIndexOf' && kind !== 'dictionary-smi' ? ['RIY-345', 'RIY-387'] : [];
      add({ method, kind, variant: 'miss', size, issues }, () => {
        const a = makeArray(kind, size);
        const target = absentFrom(kind);
        return () => a[method](target);
      });
    }
  }
  for (const kind of [...ELEMENT_KINDS, 'dictionary-smi']) {
    const toNumber = numberFrom(kind);
    for (const method of ['find', 'findIndex', 'findLast', 'findLastIndex', 'some']) {
      add({ method, kind, variant: 'miss', size }, () => {
        const a = makeArray(kind, size);
        const matches = (x) => x !== undefined && toNumber(x) === -1;
        return () => String(a[method](matches)).length;
      });
    }
    add({ method: 'every', kind, variant: 'all pass', size }, () => {
      const a = makeArray(kind, size);
      return () => a.every((x) => toNumber(x) >= 0);
    });
  }

  for (const kind of ['packed-smi', 'packed-double', 'packed-object', 'packed-string']) {
    for (const [variant, position] of [
      ['hit first', 0],
      ['hit middle', size / 2],
      ['hit last', size - 1],
    ]) {
      add({ method: 'indexOf', kind, variant, size }, () => {
        const a = makeArray(kind, size);
        const target = a[position];
        return () => a.indexOf(target);
      });
    }
  }
  for (const method of ['lastIndexOf', 'includes', 'find', 'findIndex', 'findLast', 'findLastIndex', 'some']) {
    for (const [variant, position] of [
      ['hit first', 0],
      ['hit middle', size / 2],
      ['hit last', size - 1],
    ]) {
      add({ method, kind: 'packed-smi', variant, size }, () => {
        const a = makeArray('packed-smi', size);
        const target = ['lastIndexOf', 'includes'].includes(method) ? position : (x) => x === position;
        return () => a[method](target);
      });
    }
  }
  for (const [variant, find] of [
    ['find in array', (a) => a.find(({ id }) => id === size / 2).id],
    ['Map lookup', (_a, byId) => byId.get(size / 2).id],
    ['new Map and lookup', (a) => new Map(a.map((item) => [item.id, item])).get(size / 2).id],
    ['map then indexOf', (a) => a.map(({ id }) => id).indexOf(size / 2)],
  ]) {
    add({ method: 'find by id', kind: 'packed-object', variant, size }, () => {
      const a = makeArray('packed-object', size);
      const byId = new Map(a.map((item) => [item.id, item]));
      return () => find(a, byId);
    });
  }

  add({ method: 'includes', kind: 'packed-double', variant: 'NaN', size }, () => {
    const a = makeArray('packed-double', size);
    return () => a.includes(NaN);
  });
  add({ method: 'includes', kind: 'holey-smi', variant: 'undefined in hole', size, issues: ['RIY-398'] }, () => {
    const a = makeArray('packed-smi', size);
    delete a[size - 2];
    return () => a.includes(undefined);
  });
  add({ method: 'indexOf', kind: 'packed-smi', variant: 'type mismatch', size }, () => {
    const a = makeArray('packed-smi', size);
    return () => a.indexOf('5');
  });
  add({ method: 'indexOf', kind: 'packed-string', variant: 'computed string', size }, () => {
    const a = makeArray('packed-string', size);
    const suffix = size - 1;
    return () => a.indexOf(`key${suffix}`);
  });
  add({ method: 'indexOf', kind: 'packed-smi', variant: 'fromIndex', size }, () => {
    const a = makeArray('packed-smi', size);
    return () => a.indexOf(-1, size / 2);
  });
  add({ method: 'binary search', kind: 'packed-smi', size: 65536 }, () => {
    const a = makeArray('packed-smi', 65536);
    const find = (target) => {
      let low = 0;
      let high = a.length - 1;
      while (low <= high) {
        const middle = (low + high) >>> 1;
        if (a[middle] === target) return middle;
        if (a[middle] < target) low = middle + 1;
        else high = middle - 1;
      }
      return -1;
    };
    return () => {
      let total = 0;
      for (let i = 0; i < 64; i++) total += find(scrambled(i, 65536));
      return total;
    };
  });
});
