defineSuite({ category: 'array', group: 'mutation', title: 'Changing an array while using it' }, (add) => {
  const size = 1000;

  for (const [method, variant, operation] of [
    [
      'forEach',
      'push in callback',
      (a) => {
        a.forEach((x) => a.push(x));
        return a.length;
      },
    ],
    [
      'forEach',
      'pop in callback',
      (a) => {
        a.forEach(() => a.pop());
        return a.length;
      },
    ],
    [
      'forEach',
      'write in callback',
      (a) => {
        a.forEach((x, i) => {
          a[i] = x + 1;
        });
        return a.length;
      },
    ],
    [
      'forEach',
      'change to object elements in callback',
      (a) => {
        a.forEach((_, i) => {
          a[i] = 'text';
        });
        return a.length;
      },
    ],
    ['map', 'truncate in callback', (a) => a.map((x, i) => (i === size / 2 ? (a.length = size / 2) : x)).length],
    ['map', 'delete next in callback', (a) => a.map((x, i) => (i === size / 2 ? delete a[i + 1] : x)).length],
    ['filter', 'pop in callback', (a) => a.filter(() => a.pop() > 0).length],
    [
      'for of',
      'push in loop',
      (a) => {
        for (const x of a) if (a.length < size * 2) a.push(x);
        return a.length;
      },
    ],
    [
      'for of',
      'pop in loop',
      (a) => {
        let total = 0;
        for (const x of a) total += x + a.pop();
        return total;
      },
    ],
    ['remove matching', 'filter', (a) => a.filter((x) => x % 10 !== 0).length],
    [
      'remove matching',
      'splice backwards',
      (a) => {
        for (let i = a.length - 1; i >= 0; i--) if (a[i] % 10 === 0) a.splice(i, 1);
        return a.length;
      },
    ],
    [
      'remove matching',
      'splice forwards',
      (a) => {
        for (let i = 0; i < a.length; ) {
          if (a[i] % 10 === 0) a.splice(i, 1);
          else i++;
        }
        return a.length;
      },
    ],
    [
      'remove matching',
      'compact in place',
      (a) => {
        let kept = 0;
        for (let i = 0; i < a.length; i++) if (a[i] % 10 !== 0) a[kept++] = a[i];
        a.length = kept;
        return a.length;
      },
    ],
    [
      'remove matching',
      'swap with last',
      (a) => {
        for (let i = a.length - 1; i >= 0; i--) {
          if (a[i] % 10 === 0) {
            a[i] = a[a.length - 1];
            a.pop();
          }
        }
        return a.length;
      },
    ],
    ['clear', 'length = 0', (a) => (a.length = 0)],
    ['clear', 'splice', (a) => a.splice(0, a.length).length],
    [
      'clear',
      'pop loop',
      (a) => {
        while (a.length > 0) a.pop();
        return a.length;
      },
    ],
    [
      'clear',
      'shift loop',
      (a) => {
        while (a.length > 0) a.shift();
        return a.length;
      },
    ],
    ['Object.freeze', undefined, (a) => Object.freeze(a).length],
    ['Object.seal', undefined, (a) => Object.seal(a).length],
  ]) {
    add({ method, kind: 'packed-smi', variant, size }, () => {
      const source = makeArray('packed-smi', size);
      return () => operation(source.slice());
    });
  }
  add({ method: 'refill', kind: 'packed-smi', variant: 'length = 0 and push', size }, () => {
    const a = [];
    return () => {
      a.length = 0;
      for (let i = 0; i < size; i++) a.push(i);
      return a.length;
    };
  });
});
