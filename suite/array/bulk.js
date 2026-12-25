defineSuite({ category: 'array', group: 'bulk', title: 'Fill, copyWithin, reverse' }, (add) => {
  const size = 1000;

  for (const kind of ELEMENT_KINDS) {
    const fillIssues = kind.endsWith('smi') ? ['RIY-409'] : kind.endsWith('double') ? ['RIY-386'] : ['RIY-355'];
    add({ method: 'fill', kind, size, issues: fillIssues }, () => {
      const a = makeArray(kind, size);
      const value = elementOf(kind, 3);
      return () => a.fill(value).length;
    });
    add({ method: 'copyWithin', kind, size, issues: ['RIY-340'] }, () => {
      const a = makeArray(kind, size);
      return () => a.copyWithin(0, size / 2).length;
    });
    add({ method: 'reverse', kind, size }, () => {
      const a = makeArray(kind, size);
      return () => a.reverse().length;
    });
  }
  add({ method: 'fill', kind: 'packed-smi', variant: 'range', size }, () => {
    const a = makeArray('packed-smi', size);
    return () => a.fill(1, 100, 200).length;
  });
  add({ method: 'copyWithin', kind: 'packed-smi', variant: 'overlap', size }, () => {
    const a = makeArray('packed-smi', size);
    return () => a.copyWithin(1, 0).length;
  });
  add({ method: 'index write', kind: 'packed-smi', size }, () => {
    const a = makeArray('packed-smi', size);
    return () => {
      for (let i = 0; i < a.length; i++) a[i] = i;
      return a.length;
    };
  });
  add({ method: 'index write', kind: 'packed-double', size }, () => {
    const a = makeArray('packed-double', size);
    return () => {
      for (let i = 0; i < a.length; i++) a[i] = i * 0.5;
      return a.length;
    };
  });
});
