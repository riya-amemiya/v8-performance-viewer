defineSuite({ category: 'array', group: 'ends', title: 'Push, pop, shift, unshift' }, (add) => {
  for (const kind of ['packed-smi', 'packed-double', 'packed-object', 'packed-string']) {
    add({ method: 'push', kind, variant: 'grow from empty', size: 1000, issues: ['RIY-363'] }, () => {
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

  for (const kind of [...ELEMENT_KINDS, 'dictionary-smi']) {
    if (kind === 'packed-smi') continue;
    add({ method: 'push pop', kind, variant: 'stack', size: 1000, issues: kind === 'holey-double' ? ['RIY-353'] : [] }, () => {
      const a = makeArray(kind, 1000);
      const value = elementOf(kind, 7);
      return () => {
        a.push(value);
        return a.pop() === value;
      };
    });
    if (kind === 'dictionary-smi') continue;
    add({ method: 'shift push', kind, variant: 'queue', size: 1000 }, () => {
      const a = makeArray(kind, 1000);
      const value = elementOf(kind, 7);
      return () => {
        a.push(value);
        return a.shift() !== null;
      };
    });
    add({ method: 'unshift shift', kind, variant: 'front', size: 1000 }, () => {
      const a = makeArray(kind, 1000);
      const value = elementOf(kind, 7);
      return () => {
        a.unshift(value);
        return a.shift() === value;
      };
    });
    add({ method: 'unshift pop', kind, variant: 'rotate', size: 1000 }, () => {
      const a = makeArray(kind, 1000);
      const value = elementOf(kind, 7);
      return () => {
        a.unshift(value);
        return a.pop() !== null;
      };
    });
  }
  for (const size of [100, 10000]) {
    add({ method: 'unshift', kind: 'packed-smi', variant: 'grow from empty', size }, () => () => {
      const a = [];
      for (let i = 0; i < size; i++) a.unshift(i);
      return a.length;
    });
    add({ method: 'shift', kind: 'packed-smi', variant: 'drain', size }, () => {
      const source = makeArray('packed-smi', size);
      return () => {
        const a = source.slice();
        let sum = 0;
        while (a.length > 0) sum += a.shift();
        return sum;
      };
    });
  }
  add({ method: 'unshift', kind: 'packed-smi', variant: 'spread', size: 1000 }, () => {
    const chunk = makeArray('packed-smi', 1000);
    return () => {
      const a = [0];
      a.unshift(...chunk);
      return a.length;
    };
  });
  add({ method: 'push', kind: 'packed-object', variant: 'new objects', size: 1000 }, () => () => {
    const a = [];
    for (let i = 0; i < 1000; i++) a.push({ id: i });
    return a.length;
  });
  add({ method: 'length', kind: 'packed-smi', variant: 'extend', size: 1000 }, () => {
    const source = makeArray('packed-smi', 1000);
    return () => {
      const a = source.slice();
      a.length = 2000;
      return a.length;
    };
  });
});
