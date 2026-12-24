defineSuite({ category: 'array', group: 'join', title: 'Join and serialize' }, (add) => {
  const size = 1000;

  for (const kind of ['packed-smi', 'packed-double', 'packed-string', 'holey-smi', 'dictionary-smi']) {
    add({ method: 'join', kind, size }, () => {
      const a = makeArray(kind, size);
      return () => a.join(',').length;
    });
  }
  add({ method: 'join', kind: 'packed-string', variant: 'empty separator', size }, () => {
    const a = makeArray('packed-string', size);
    return () => a.join('').length;
  });
  add({ method: 'toString', kind: 'packed-smi', size }, () => {
    const a = makeArray('packed-smi', size);
    return () => a.toString().length;
  });
  add({ method: 'join', kind: 'packed-smi', variant: 'nested', size: 100 }, () => {
    const nested = Array.from({ length: 100 }, () => [1, 2, 3]);
    return () => nested.join(';').length;
  });
  for (const kind of ['packed-smi', 'packed-double', 'packed-object', 'packed-string']) {
    add({ method: 'JSON.stringify', kind, size }, () => {
      const a = makeArray(kind, size);
      return () => JSON.stringify(a).length;
    });
    add({ method: 'JSON.parse', kind, size }, () => {
      const text = JSON.stringify(makeArray(kind, size));
      return () => JSON.parse(text).length;
    });
  }
});
