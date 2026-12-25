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
  add({ method: 'splice', kind: 'packed-smi', variant: 'insert 100', size, issues: ['RIY-350'] }, () => {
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
  for (const length of [16, 50000]) {
    for (const [variant, position] of [
      ['head', 0],
      ['middle', length / 2],
      ['tail', length - 1],
    ]) {
      add({ method: 'splice', kind: 'packed-smi', variant: `replace ${variant}`, size: length }, () => {
        const a = makeArray('packed-smi', length);
        return () => {
          a.splice(position, 1);
          a.splice(position, 0, 7);
          return a.length;
        };
      });
    }
  }
  add({ method: 'splice', kind: 'packed-smi', variant: 'same count', size }, () => {
    const a = makeArray('packed-smi', size);
    return () => a.splice(size / 2, 3, 1, 2, 3).length;
  });
  add({ method: 'splice', kind: 'packed-smi', variant: 'negative start', size }, () => {
    const a = makeArray('packed-smi', size);
    return () => a.splice(-3, 3, 1, 2, 3).length;
  });
  add({ method: 'splice', kind: 'packed-smi', variant: 'insert a double', size }, () => {
    const source = makeArray('packed-smi', size);
    return () => {
      const a = source.slice();
      a.splice(size / 2, 0, 0.5);
      return a.length;
    };
  });
  for (const [variant, insert] of [
    ['toSpliced', (a) => a.toSpliced(size / 2, 0, 7)],
    ['spread slices', (a) => [...a.slice(0, size / 2), 7, ...a.slice(size / 2)]],
    ['concat slices', (a) => a.slice(0, size / 2).concat(7, a.slice(size / 2))],
  ]) {
    add({ method: 'insert into copy', kind: 'packed-smi', variant, size }, () => {
      const a = makeArray('packed-smi', size);
      return () => insert(a).length;
    });
  }
  for (const [variant, remove] of [
    ['toSpliced', (a) => a.toSpliced(size / 2, 1)],
    ['filter by index', (a) => a.filter((_, i) => i !== size / 2)],
    ['concat slices', (a) => a.slice(0, size / 2).concat(a.slice(size / 2 + 1))],
  ]) {
    add({ method: 'remove from copy', kind: 'packed-smi', variant, size }, () => {
      const a = makeArray('packed-smi', size);
      return () => remove(a).length;
    });
  }
});
