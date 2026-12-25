defineSuite({ category: 'array', group: 'transform', title: 'Transform and reduce' }, (add) => {
  const size = 1000;

  for (const kind of [...ELEMENT_KINDS, 'dictionary-smi']) {
    const map = mapperFor(kind);
    const toNumber = numberFrom(kind);
    add({ method: 'map', kind, size }, () => {
      const a = makeArray(kind, size);
      return () => a.map(map).length;
    });
    add({ method: 'filter', kind, variant: 'half', size }, () => {
      const a = makeArray(kind, size);
      return () => a.filter((x, i) => i % 2 === 0).length;
    });
    add({ method: 'reduce', kind, size }, () => {
      const a = makeArray(kind, size);
      return () => a.reduce((sum, x) => sum + toNumber(x), 0);
    });
    add({ method: 'reduceRight', kind, size }, () => {
      const a = makeArray(kind, size);
      return () => a.reduceRight((sum, x) => sum + toNumber(x), 0);
    });
    add({ method: 'flatMap', kind, variant: 'pairs', size }, () => {
      const a = makeArray(kind, size);
      return () => a.flatMap((x) => [x, x]).length;
    });
  }

  for (const [variant, keep] of [
    ['none', () => false],
    ['all', () => true],
  ]) {
    add({ method: 'filter', kind: 'packed-smi', variant, size, issues: variant === 'all' ? ['RIY-392'] : [] }, () => {
      const a = makeArray('packed-smi', size);
      return () => a.filter(keep).length;
    });
  }
  add({ method: 'map', kind: 'packed-smi', variant: 'to double', size }, () => {
    const a = makeArray('packed-smi', size);
    return () => a.map((x) => x + 0.5).length;
  });
  add({ method: 'map', kind: 'packed-smi', variant: 'to object', size }, () => {
    const a = makeArray('packed-smi', size);
    return () => a.map((id) => ({ id })).length;
  });
  add({ method: 'map', kind: 'packed-smi', variant: 'thisArg', size }, () => {
    const a = makeArray('packed-smi', size);
    const context = { offset: 3 };
    return () =>
      a.map(function (x) {
        return x + this.offset;
      }, context).length;
  });
  add({ method: 'map filter reduce', kind: 'packed-object', variant: 'chain', size }, () => {
    const a = makeArray('packed-object', size);
    return () =>
      a
        .map((x) => x.id)
        .filter((id) => id % 3 === 0)
        .reduce((sum, id) => sum + id, 0);
  });
  add({ method: 'reduce', kind: 'packed-smi', variant: 'spread accumulator', size: 100 }, () => {
    const a = makeArray('packed-smi', 100);
    return () => a.reduce((acc, x) => [...acc, x], []).length;
  });
  for (const kind of ['packed-smi', 'packed-object']) {
    const toNumber = numberFrom(kind);
    add({ method: 'Object.groupBy', kind, size }, () => {
      const a = makeArray(kind, size);
      return () => Object.groupBy(a, (x) => toNumber(x) % 8)[0].length;
    });
    add({ method: 'Map.groupBy', kind, size }, () => {
      const a = makeArray(kind, size);
      return () => Map.groupBy(a, (x) => toNumber(x) % 8).size;
    });
  }
});
