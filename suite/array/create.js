defineSuite({ category: 'array', group: 'create', title: 'Create' }, (add) => {
  const size = 1000;

  add({ method: 'literal', kind: 'packed-smi', size: 8 }, () => () => [1, 2, 3, 4, 5, 6, 7, 8]);
  add({ method: 'literal', kind: 'packed-double', size: 8 }, () => () => [1.5, 2.5, 3.5, 4.5, 5.5, 6.5, 7.5, 8.5]);
  add({ method: 'literal', kind: 'packed-object', size: 4 }, () => () => [{ id: 1 }, { id: 2 }, { id: 3 }, { id: 4 }]);
  add({ method: 'literal', kind: 'packed-smi', variant: 'empty', size: 0 }, () => () => []);
  add({ method: 'Array.of', kind: 'packed-smi', size: 8 }, () => () => Array.of(1, 2, 3, 4, 5, 6, 7, 8));
  add({ method: 'new Array', kind: 'holey-smi', variant: 'unfilled', size }, () => () => new Array(size).length);
  add({ method: 'new Array fill', kind: 'holey-smi', size }, () => () => new Array(size).fill(0).length);
  add({ method: 'new Array fill', kind: 'holey-double', size }, () => () => new Array(size).fill(0.5).length);
  add({ method: 'new Array fill map', kind: 'holey-smi', size }, () => () => new Array(size).fill(0).map((_, i) => i).length);
  add({ method: 'Array.from', variant: 'length and mapper', size }, () => () => Array.from({ length: size }, (_, i) => i).length);
  add({ method: 'spread', variant: 'Array keys', size }, () => () => [...Array(size).keys()].length);
  add({ method: 'Array.from', variant: 'Set', size }, () => {
    const set = new Set(makeArray('packed-smi', size));
    return () => Array.from(set).length;
  });
  add({ method: 'spread', variant: 'Set', size }, () => {
    const set = new Set(makeArray('packed-smi', size));
    return () => [...set].length;
  });
  add({ method: 'Array.from', variant: 'Map entries', size }, () => {
    const map = new Map(makeArray('packed-smi', size).map((i) => [i, i]));
    return () => Array.from(map).length;
  });
  add({ method: 'Array.from', variant: 'generator', size }, () => {
    const generate = function* () {
      for (let i = 0; i < size; i++) yield i;
    };
    return () => Array.from(generate()).length;
  });
  add({ method: 'spread', variant: 'string', size }, () => {
    const text = 'abcde'.repeat(size / 5);
    return () => [...text].length;
  });
  add({ method: 'Array.from', variant: 'arguments', size: 8 }, () => {
    const collect = function () {
      return Array.from(arguments);
    };
    return () => collect(1, 2, 3, 4, 5, 6, 7, 8).length;
  });
  add({ method: 'rest parameters', size: 8 }, () => {
    const collect = (...rest) => rest;
    return () => collect(1, 2, 3, 4, 5, 6, 7, 8).length;
  });
  add({ method: 'matrix', kind: 'packed-double', variant: 'nested arrays', size: 32 }, () => () =>
    Array.from({ length: 32 }, () => Array.from({ length: 32 }, () => 0.5)).length,
  );
  add({ method: 'Array.isArray', kind: 'packed-smi' }, () => {
    const candidates = [[], {}, 'text', 1, null, new Uint8Array(1), [1], new Set()];
    return () => {
      let hits = 0;
      for (let i = 0; i < candidates.length; i++) if (Array.isArray(candidates[i])) hits++;
      return hits;
    };
  });
});
