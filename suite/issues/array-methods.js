defineSuite({ category: 'issue', group: 'array-methods', title: 'Array methods from V8 issues' }, (add) => {
  const size = 1000;
  const widenings = [
    ['packed-smi', 'to double', 0.5],
    ['packed-smi', 'to object', { id: -1 }],
    ['packed-double', 'to object', { id: -1 }],
  ];

  for (const [kind, variant, value] of widenings) {
    add({ method: 'with', kind, variant, size, issues: ['RIY-424'] }, () => {
      const a = makeArray(kind, size);
      return () => a.with(size / 2, value).length;
    });
  }
  for (const [kind, variant, value] of widenings) {
    if (kind === 'packed-smi' && variant === 'to object') continue;
    add({ method: 'toSpliced', kind, variant: `insert ${variant}`, size, issues: ['RIY-425'] }, () => {
      const a = makeArray(kind, size);
      return () => a.toSpliced(size / 2, 0, value).length;
    });
    add({ method: 'unshift', kind, variant: `full array ${variant}`, size, issues: ['RIY-395'] }, () => {
      const source = makeArray(kind, size);
      return () => source.slice().unshift(value);
    });
    add({ method: 'push', kind, variant: `full subclass ${variant}`, size, issues: ['RIY-395'] }, () => {
      class Vector extends Array {}
      const source = makeArray(kind, size);
      return () => Object.setPrototypeOf(source.slice(), Vector.prototype).push(value);
    });
  }
  add({ method: 'unshift', kind: 'packed-smi', variant: 'no arguments on a literal', size, issues: ['RIY-394', 'RIY-407'] }, () => {
    const create = new Function(`return [${makeArray('packed-smi', size)}]`);
    return () => create().unshift();
  });

  add({ method: 'toReversed', kind: 'holey-smi', variant: 'no holes then includes', size, issues: ['RIY-426'] }, () => {
    const a = new Array(size);
    for (let i = 0; i < size; i++) a[i] = i;
    return () => a.toReversed().includes(-1);
  });
  add({ method: 'toSorted', variant: 'only undefined', size: 10000, issues: ['RIY-403'] }, () => {
    const a = makeArray('packed-any', 10000, () => undefined);
    return () => a.toSorted().length;
  });
  for (const kind of ['packed-smi', 'packed-double']) {
    add({ method: 'splice', kind, variant: 'delete 9000', size: 10000, issues: ['RIY-401'] }, () => {
      const source = makeArray(kind, 10000);
      return () => source.slice().splice(0, 9000).length;
    });
  }

  add({ method: 'Array.of', kind: 'packed-smi', size, issues: ['RIY-364', 'RIY-402'] }, () => {
    const values = makeArray('packed-smi', size);
    return () => Array.of(...values).length;
  });
  add({ method: 'Array.of', kind: 'packed-double', size: 8, issues: ['RIY-391'] }, () => () =>
    Array.of(1.5, 2.5, 3.5, 4.5, 5.5, 6.5, 7.5, 8.5),
  );
  add({ method: 'Array.of', kind: 'packed-object', size: 8, issues: ['RIY-391'] }, () => {
    const value = { id: 1 };
    return () => Array.of(value, value, value, value, value, value, value, value);
  });

  for (const kind of ['packed-smi', 'packed-object']) {
    add({ method: 'includes', kind, variant: 'undefined miss', size, issues: ['RIY-398'] }, () => {
      const a = makeArray(kind, size);
      return () => a.includes(undefined);
    });
  }
  add({ method: 'flatMap', kind: 'packed-smi', variant: 'scalars', size, issues: ['RIY-351'] }, () => {
    const a = makeArray('packed-smi', size);
    return () => a.flatMap((x) => x + 1).length;
  });

  for (const method of ['reduce', 'reduceRight']) {
    add({ method, variant: 'mixed kinds at one call site', size, issues: ['RIY-399'] }, () => {
      const arrays = ELEMENT_KINDS.map((kind) => makeArray(kind, size));
      return () => {
        let total = 0;
        for (let i = 0; i < arrays.length; i++) total += arrays[i][method]((count) => count + 1, 0);
        return total;
      };
    });
  }
  add({ method: 'at', kind: 'packed-smi', variant: 'unoptimized', size, issues: ['RIY-389'], d8Flags: ['--no-maglev', '--no-turbofan'] }, () => {
    const a = makeArray('packed-smi', size);
    return () => {
      let sum = 0;
      for (let i = 0; i < size; i++) sum += a.at(i);
      return sum;
    };
  });
});
