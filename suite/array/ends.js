defineSuite({ category: 'array', group: 'ends', title: 'Push, pop, shift, unshift' }, (add) => {
  for (const kind of ['packed-smi', 'packed-double', 'packed-object', 'packed-string']) {
    add({ method: 'push', kind, variant: 'grow from empty', size: 1000 }, () => {
      const values = makeArray(kind, 1000);
      return () => {
        const a = [];
        for (let i = 0; i < 1000; i++) a.push(values[i]);
        return a.length;
      };
    });
    add({ method: 'pop', kind, variant: 'drain', size: 1000 }, () => {
      const source = makeArray(kind, 1000);
      return () => {
        const a = source.slice();
        let popped = 0;
        while (a.length > 0) if (a.pop() !== undefined) popped++;
        return popped;
      };
    });
  }

  for (const size of [16, 1000, 50000]) {
    add({ method: 'push pop', kind: 'packed-smi', variant: 'stack', size }, () => {
      const a = makeArray('packed-smi', size);
      return () => {
        a.push(1);
        return a.pop();
      };
    });
    add({ method: 'shift push', kind: 'packed-smi', variant: 'queue', size }, () => {
      const a = makeArray('packed-smi', size);
      return () => {
        a.push(1);
        return a.shift();
      };
    });
    add({ method: 'unshift shift', kind: 'packed-smi', variant: 'front', size }, () => {
      const a = makeArray('packed-smi', size);
      return () => {
        a.unshift(1);
        return a.shift();
      };
    });
    add({ method: 'unshift pop', kind: 'packed-smi', variant: 'rotate', size }, () => {
      const a = makeArray('packed-smi', size);
      return () => {
        a.unshift(1);
        return a.pop();
      };
    });
  }

  add({ method: 'push', kind: 'packed-smi', variant: 'many arguments', size: 1000 }, () => () => {
    const a = [];
    for (let i = 0; i < 250; i++) a.push(i, i, i, i);
    return a.length;
  });
  add({ method: 'push', kind: 'packed-smi', variant: 'spread', size: 1000 }, () => {
    const chunk = makeArray('packed-smi', 1000);
    return () => {
      const a = [];
      a.push(...chunk);
      return a.length;
    };
  });
  add({ method: 'index append', kind: 'packed-smi', variant: 'a[a.length]', size: 1000 }, () => () => {
    const a = [];
    for (let i = 0; i < 1000; i++) a[a.length] = i;
    return a.length;
  });
  add({ method: 'length', kind: 'packed-smi', variant: 'truncate', size: 1000 }, () => {
    const source = makeArray('packed-smi', 1000);
    return () => {
      const a = source.slice();
      a.length = 10;
      return a.length;
    };
  });
});
