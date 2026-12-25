defineSuite({ category: 'array', group: 'shapes', title: 'Elements kind changes and unusual receivers' }, (add) => {
  const size = 1000;

  add({ method: 'transition', variant: 'smi to double', size }, () => () => {
    const a = [];
    for (let i = 0; i < size; i++) a.push(i < size / 2 ? i : i + 0.5);
    return a.length;
  });
  add({ method: 'transition', variant: 'smi to object', size }, () => () => {
    const a = [];
    for (let i = 0; i < size; i++) a.push(i < size / 2 ? i : 'text');
    return a.length;
  });
  add({ method: 'transition', variant: 'double to object', size, issues: ['RIY-408'] }, () => () => {
    const a = [];
    for (let i = 0; i < size; i++) a.push(i < size / 2 ? i + 0.5 : 'text');
    return a.length;
  });
  add({ method: 'transition', variant: 'packed to holey', size }, () => {
    const source = makeArray('packed-smi', size);
    return () => {
      const a = source.slice();
      delete a[size / 2];
      return a.indexOf(size - 1);
    };
  });
  add({ method: 'reverse fill', variant: 'holey growth', size }, () => () => {
    const a = [];
    for (let i = size - 1; i >= 0; i--) a[i] = i;
    return a.length;
  });
  add({ method: 'sparse write', variant: 'dictionary', size: 100 }, () => () => {
    const a = [];
    for (let i = 0; i < 100; i++) a[i * 100000] = i;
    return a.length;
  });

  for (const method of ['map', 'indexOf', 'slice', 'forEach']) {
    const argument = { map: (x) => x, indexOf: -1, slice: 0, forEach: () => {} }[method];
    add({ method, variant: 'mixed kinds at one call site', size: 100 }, () => {
      const receivers = ELEMENT_KINDS.map((kind) => makeArray(kind, 100));
      return () => {
        let calls = 0;
        for (let i = 0; i < receivers.length; i++) if (receivers[i][method](argument) !== null) calls++;
        return calls;
      };
    });
    add({ method, variant: 'array-like object', size, issues: { indexOf: ['RIY-384'], slice: ['RIY-79'] }[method] }, () => {
      const arrayLike = { length: size };
      for (let i = 0; i < size; i++) arrayLike[i] = i;
      return () => Array.prototype[method].call(arrayLike, argument) !== null;
    });
    add({ method, variant: 'subclass', size }, () => {
      class Vector extends Array {}
      const a = Vector.from(makeArray('packed-smi', size));
      return () => a[method](argument) !== null;
    });
    add({ method, variant: 'frozen', size, issues: method === 'slice' ? ['RIY-356'] : [] }, () => {
      const a = Object.freeze(makeArray('packed-smi', size));
      return () => a[method](argument) !== null;
    });
    add({ method, variant: 'proxy', size: 100 }, () => {
      const a = new Proxy(makeArray('packed-smi', 100), {});
      return () => a[method](argument) !== null;
    });
  }
  add({ method: 'map', variant: 'custom species', size }, () => {
    const a = makeArray('packed-smi', size);
    a.constructor = { [Symbol.species]: Array };
    return () => a.map((x) => x).length;
  });
  add({ method: 'map', variant: 'ten callbacks at one call site', size: 100 }, () => {
    const a = makeArray('packed-smi', 100);
    const callbacks = Array.from({ length: 10 }, (_, k) => new Function('x', `return x + ${k}`));
    return () => {
      let total = 0;
      for (let i = 0; i < callbacks.length; i++) total += a.map(callbacks[i]).length;
      return total;
    };
  });
});
