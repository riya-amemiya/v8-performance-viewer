defineSuite({ category: 'array', group: 'splice', title: 'Splice' }, (add) => {
  const size = 1000;

  for (const kind of ELEMENT_KINDS) {
    for (const [variant, position] of [
      ['head', 0],
      ['middle', size / 2],
      ['tail', size - 1],
    ]) {
      add({ method: 'splice', kind, variant: `replace ${variant}`, size }, () => {
        const a = makeArray(kind, size);
        const value = elementOf(kind, 7);
        return () => {
          a.splice(position, 1);
          a.splice(position, 0, value);
          return a.length;
        };
      });
    }
  }
  add({ method: 'splice', kind: 'packed-smi', variant: 'insert 100', size }, () => {
    const source = makeArray('packed-smi', size);
    const inserted = makeArray('packed-smi', 100);
    return () => {
      const a = source.slice();
      a.splice(size / 2, 0, ...inserted);
      return a.length;
    };
  });
  add({ method: 'splice', kind: 'packed-smi', variant: 'delete 100', size }, () => {
    const source = makeArray('packed-smi', size);
    return () => source.slice().splice(size / 2, 100).length;
  });
  add({ method: 'splice', kind: 'packed-smi', variant: 'clear', size }, () => {
    const source = makeArray('packed-smi', size);
    return () => source.slice().splice(0).length;
  });
});
