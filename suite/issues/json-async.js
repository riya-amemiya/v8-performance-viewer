defineSuite({ category: 'issue', group: 'json', title: 'JSON issues' }, (add) => {
  const gapSize = 1000000;

  add({ method: 'stringify', kind: 'packed-object', variant: 'gap', size: gapSize, issues: ['RIY-442'] }, () => {
    const a = makeArray('packed-object', gapSize, () => true);
    return () => JSON.stringify(a, null, 1).length;
  });
  add({ method: 'stringify', kind: 'packed-object', variant: 'gap frozen', size: gapSize, issues: ['RIY-442'] }, () => {
    const a = Object.freeze(makeArray('packed-object', gapSize, () => true));
    return () => JSON.stringify(a, null, 1).length;
  });

  add({ method: 'parse', kind: 'two-byte', variant: 'ascii strings and one kana', size: 200, issues: ['RIY-441'] }, () => {
    const text = JSON.stringify([...Array.from({ length: 200 }, (_, i) => `${i}`.padEnd(200, 'abcdefgh')), '\u3042']);
    return () => JSON.parse(text).length;
  });
  add({ method: 'stringify', kind: 'two-byte', variant: 'kana strings', size: 100, issues: ['RIY-440'] }, () => {
    const a = Array.from({ length: 100 }, () => Array.from({ length: 500 }, (_, i) => (i % 2 === 0 ? '\u3042' : '\u3044')).join(''));
    return () => JSON.stringify(a).length;
  });
  add({ method: 'stringify', kind: 'one-byte', variant: '4096 character strings', size: 8000, issues: ['RIY-423'] }, () => {
    const a = new Array(8000).fill(Array.from({ length: 4096 }, () => 'a').join(''));
    return () => JSON.stringify(a).length;
  });
  add({ method: 'stringify', kind: 'two-byte', variant: 'gap growing output', size: 100, issues: ['RIY-419'] }, () => {
    const a = Array.from({ length: 100 }, () => Array.from({ length: 5400 }, () => '\u3042').join(''));
    return () => JSON.stringify(a, null, 1).length;
  });

  add({ method: 'stringify', kind: 'packed-smi', variant: 'gap ten digits', size: 1000, issues: ['RIY-198'] }, () => {
    const a = makeArray('packed-smi', 1000, (i) => 1000000000 + i);
    return () => JSON.stringify(a, null, 1).length;
  });
  add({ method: 'stringify', kind: 'nested arrays', variant: 'gap indentation', size: 100, issues: ['RIY-198'] }, () => {
    const nested = Array.from({ length: 100 }).reduce((inner) => [inner], 1);
    return () => JSON.stringify(nested, null, 4).length;
  });
});

defineSuite({ category: 'issue', group: 'async', title: 'Promise and iterator issues' }, (add) => {
  const size = 1000;

  add({ method: 'for await', kind: 'packed-smi', variant: 'sync iterable', size, issues: ['RIY-452', 'RIY-451'], async: true }, () => {
    const a = makeArray('packed-smi', size);
    return async () => {
      let sum = 0;
      for await (const value of a) sum += value;
      return sum;
    };
  });
  add({ method: 'for await', kind: 'resolved promises', variant: 'sync iterable', size, issues: ['RIY-451'], async: true }, () => {
    const promises = Array.from({ length: size }, (_, i) => Promise.resolve(i));
    return async () => {
      let sum = 0;
      for await (const value of promises) sum += value;
      return sum;
    };
  });
  for (const method of ['race', 'any']) {
    add({ method: `Promise.${method}`, kind: 'resolved promises', size, issues: ['RIY-450'], async: true }, () => {
      const promises = Array.from({ length: size }, (_, i) => Promise.resolve(i));
      return () => Promise[method](promises);
    });
  }
  add({ method: 'Promise.allSettled', kind: 'resolved promises', size, issues: ['RIY-224'], async: true }, () => {
    const promises = Array.from({ length: size }, (_, i) => Promise.resolve(i));
    return () => Promise.allSettled(promises);
  });
  add({ method: 'Promise.allSettled', kind: 'rejected promises', size, issues: ['RIY-224'], async: true }, () => {
    const promises = Array.from({ length: size }, (_, i) => Promise.reject(i));
    for (const promise of promises) promise.catch(() => {});
    return () => Promise.allSettled(promises);
  });

  add({ method: 'Iterator.zipKeyed', kind: 'packed-smi', variant: 'three keys', size, issues: ['RIY-244'], requires: 'Iterator.zipKeyed' }, () => {
    const columns = { id: makeArray('packed-smi', size), width: makeArray('packed-smi', size), height: makeArray('packed-smi', size) };
    return () => {
      let sum = 0;
      for (const { height } of Iterator.zipKeyed(columns)) sum += height;
      return sum;
    };
  });
});
