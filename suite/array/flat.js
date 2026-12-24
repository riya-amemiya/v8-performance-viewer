defineSuite({ category: 'array', group: 'flat', title: 'Flat' }, (add) => {
  for (const kind of ELEMENT_KINDS) {
    add({ method: 'flat', kind, variant: 'depth 1', size: 100 }, () => {
      const nested = Array.from({ length: 100 }, () => makeArray(kind, 10));
      return () => nested.flat().length;
    });
    add({ method: 'flat', kind, variant: 'depth 2', size: 100 }, () => {
      const nested = Array.from({ length: 10 }, () => Array.from({ length: 10 }, () => makeArray(kind, 10)));
      return () => nested.flat(2).length;
    });
  }
  add({ method: 'flat', kind: 'packed-smi', variant: 'already flat', size: 1000 }, () => {
    const a = makeArray('packed-smi', 1000);
    return () => a.flat().length;
  });
  add({ method: 'flat', kind: 'packed-smi', variant: 'depth Infinity', size: 100 }, () => {
    const nested = makeArray('packed-smi', 100, (i) => [i, [i, [i, [i]]]]);
    return () => nested.flat(Infinity).length;
  });
  add({ method: 'flat', kind: 'packed-smi', variant: 'mixed scalars', size: 1000 }, () => {
    const mixed = makeArray('packed-smi', 1000, (i) => (i % 2 === 0 ? i : [i, i]));
    return () => mixed.flat().length;
  });
  add({ method: 'reduce concat', kind: 'packed-smi', variant: 'manual flatten', size: 100 }, () => {
    const nested = Array.from({ length: 100 }, () => makeArray('packed-smi', 10));
    return () => nested.reduce((flat, chunk) => flat.concat(chunk), []).length;
  });
});
