defineSuite({ category: 'array', group: 'copy', title: 'Copy and combine' }, (add) => {
  const size = 1000;

  for (const kind of [...ELEMENT_KINDS, 'dictionary-smi']) {
    add({ method: 'slice', kind, size }, () => {
      const a = makeArray(kind, size);
      return () => a.slice().length;
    });
    add({ method: 'spread', kind, size }, () => {
      const a = makeArray(kind, size);
      return () => [...a].length;
    });
    add({ method: 'Array.from', kind, size }, () => {
      const a = makeArray(kind, size);
      return () => Array.from(a).length;
    });
    add({ method: 'concat', kind, size, issues: kind === 'dictionary-smi' ? [] : ['RIY-347'] }, () => {
      const a = makeArray(kind, size);
      return () => a.concat(a).length;
    });
  }
  for (const kind of ELEMENT_KINDS) {
    const replacement = elementOf(kind, 5);
    add({ method: 'toReversed', kind, size, issues: kind === 'holey-double' ? ['RIY-393'] : [] }, () => {
      const a = makeArray(kind, size);
      return () => a.toReversed().length;
    });
    add({ method: 'with', kind, size, issues: kind.startsWith('holey') ? ['RIY-339'] : [] }, () => {
      const a = makeArray(kind, size);
      return () => a.with(size / 2, replacement).length;
    });
    add({ method: 'toSpliced', kind, size, issues: kind.startsWith('holey') ? ['RIY-362'] : [] }, () => {
      const a = makeArray(kind, size);
      return () => a.toSpliced(size / 2, 1, replacement).length;
    });
  }

  add({ method: 'concat', kind: 'packed-smi', variant: 'mixed with double', size }, () => {
    const a = makeArray('packed-smi', size);
    const b = makeArray('packed-double', size);
    return () => a.concat(b).length;
  });
  add({ method: 'concat', kind: 'packed-smi', variant: '10 arrays', size: 100 }, () => {
    const chunks = Array.from({ length: 10 }, () => makeArray('packed-smi', 100));
    return () => [].concat(...chunks).length;
  });
  add({ method: 'spread', kind: 'packed-smi', variant: 'merge two', size }, () => {
    const a = makeArray('packed-smi', size);
    return () => [...a, ...a].length;
  });
  add({ method: 'slice', kind: 'packed-smi', variant: 'middle window', size }, () => {
    const a = makeArray('packed-smi', size);
    return () => a.slice(400, 600).length;
  });
  add({ method: 'slice', kind: 'packed-smi', variant: 'negative', size }, () => {
    const a = makeArray('packed-smi', size);
    return () => a.slice(-10).length;
  });
  add({ method: 'index copy', kind: 'packed-smi', variant: 'preallocated', size }, () => {
    const a = makeArray('packed-smi', size);
    return () => {
      const b = new Array(size);
      for (let i = 0; i < size; i++) b[i] = a[i];
      return b.length;
    };
  });
  add({ method: 'spread', kind: 'packed-smi', variant: 'call arguments', size }, () => {
    const a = makeArray('packed-smi', size);
    return () => Math.max(...a);
  });
  add({ method: 'apply', kind: 'packed-smi', variant: 'call arguments', size }, () => {
    const a = makeArray('packed-smi', size);
    return () => Math.max.apply(null, a);
  });
  for (const kind of ELEMENT_KINDS) {
    const value = elementOf(kind, 7);
    add({ method: 'spread', kind, variant: 'append one', size }, () => {
      const a = makeArray(kind, size);
      return () => [...a, value].length;
    });
    add({ method: 'concat', kind, variant: 'append one', size }, () => {
      const a = makeArray(kind, size);
      return () => a.concat([value]).length;
    });
  }
  add({ method: 'spread', kind: 'packed-smi', variant: 'prepend one', size }, () => {
    const a = makeArray('packed-smi', size);
    return () => [7, ...a].length;
  });
  add({ method: 'concat', kind: 'packed-smi', variant: 'empty array', size }, () => {
    const a = makeArray('packed-smi', size);
    return () => a.concat([]).length;
  });
  for (const [variant, copy] of [
    ['slice', (a) => a.slice()],
    ['spread', (a) => [...a]],
    ['Array.from', (a) => Array.from(a)],
    ['concat', (a) => a.concat()],
    ['map', (a) => a.map((x) => x)],
  ]) {
    add({ method: 'copy small', kind: 'packed-smi', variant, size: 8 }, () => {
      const a = makeArray('packed-smi', 8);
      return () => copy(a).length;
    });
  }
});
