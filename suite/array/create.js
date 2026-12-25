defineSuite({ category: 'array', group: 'create', title: 'Create' }, (add) => {
  const size = 1000;

  add({ method: 'literal', kind: 'packed-smi', size: 8 }, () => () => [1, 2, 3, 4, 5, 6, 7, 8]);
  add({ method: 'literal', kind: 'packed-double', size: 8 }, () => () => [1.5, 2.5, 3.5, 4.5, 5.5, 6.5, 7.5, 8.5]);
  add({ method: 'literal', kind: 'packed-object', size: 4 }, () => () => [{ id: 1 }, { id: 2 }, { id: 3 }, { id: 4 }]);
  add({ method: 'literal', kind: 'packed-smi', variant: 'empty', size: 0 }, () => () => []);
  add({ method: 'Array.of', kind: 'packed-smi', size: 8, issues: ['RIY-364', 'RIY-404'] }, () => () => Array.of(1, 2, 3, 4, 5, 6, 7, 8));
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
  add({ method: 'literal', kind: 'packed-smi', size: 64 }, () => {
    const create = new Function(`return [${makeArray('packed-smi', 64)}]`);
    return () => create().length;
  });
  add({ method: 'literal', variant: 'nested', size: 4 }, () => () => [[1, 2], [3, 4], [5, 6], [7, 8]].length);
  add({ method: 'literal', kind: 'holey-smi', variant: 'elisions', size: 8 }, () => () => [1, , 3, , 5, , 7, 8].length);
  add({ method: 'literal', variant: 'computed elements', size: 4 }, () => {
    const state = { next: 0 };
    return () => {
      const x = state.next++ & 1023;
      return [x, x + 1, x + 2, x + 3].length;
    };
  });
  add({ method: 'new Array', kind: 'packed-smi', variant: 'elements as arguments', size: 8 }, () => () => new Array(1, 2, 3, 4, 5, 6, 7, 8).length);
  add({ method: 'Array.apply', variant: 'length object', size }, () => () => Array.apply(null, { length: size }).length);
  add({ method: 'Array.from', variant: 'array-like object', size, issues: ['RIY-364', 'RIY-390'] }, () => {
    const arrayLike = { length: size };
    for (let i = 0; i < size; i++) arrayLike[i] = i;
    return () => Array.from(arrayLike).length;
  });
  add({ method: 'Array.from', variant: 'string', size }, () => {
    const text = 'abcde'.repeat(size / 5);
    return () => Array.from(text).length;
  });
  add({ method: 'Array.from', variant: 'iterable with mapper', size }, () => {
    const set = new Set(makeArray('packed-smi', size));
    return () => Array.from(set, (x) => x * 2).length;
  });
  add({ method: 'new subclass', size: 8 }, () => {
    class Vector extends Array {}
    return () => new Vector(1, 2, 3, 4, 5, 6, 7, 8).length;
  });
  for (const length of [16, 100000]) {
    add({ method: 'new Array fill', kind: 'holey-smi', size: length }, () => () => new Array(length).fill(0).length);
    add({ method: 'Array.from', variant: 'length and mapper', size: length, issues: length === 16 ? ['RIY-404'] : [] }, () => () =>
      Array.from({ length }, (_, i) => i).length,
    );
  }
  add({ method: 'Array.isArray', kind: 'packed-smi' }, () => {
    const candidates = [[], {}, 'text', 1, null, new Uint8Array(1), [1], new Set()];
    return () => {
      let hits = 0;
      for (let i = 0; i < candidates.length; i++) if (Array.isArray(candidates[i])) hits++;
      return hits;
    };
  });
});
