defineSuite({ category: 'array', group: 'convert', title: 'Convert to and from arrays' }, (add) => {
  const size = 1000;

  for (const kind of ELEMENT_KINDS) {
    add({ method: 'new Set', kind, size, issues: ['RIY-225', 'RIY-437'] }, () => {
      const a = makeArray(kind, size);
      return () => new Set(a).size;
    });
    add({ method: 'Object.keys', kind, size }, () => {
      const a = makeArray(kind, size);
      return () => Object.keys(a).length;
    });
    add({ method: 'Object.values', kind, size }, () => {
      const a = makeArray(kind, size);
      return () => Object.values(a).length;
    });
    add({ method: 'Object.entries', kind, size }, () => {
      const a = makeArray(kind, size);
      return () => Object.entries(a).length;
    });
  }

  for (const [kind, TypedArray] of [
    ['packed-smi', Int32Array],
    ['packed-double', Float64Array],
    ['holey-double', Float64Array],
  ]) {
    add({ method: 'new typed array', kind, variant: TypedArray.name, size }, () => {
      const a = makeArray(kind, size);
      return () => new TypedArray(a).length;
    });
    add({ method: 'typed array set', kind, variant: TypedArray.name, size }, () => {
      const a = makeArray(kind, size);
      const target = new TypedArray(size);
      return () => {
        target.set(a);
        return target[size - 1];
      };
    });
  }
  for (const [method, operation] of [
    ['Array.from', (source) => Array.from(source).length],
    ['spread', (source) => [...source].length],
    ['slice', (source) => Array.prototype.slice.call(source).length],
  ]) {
    add({ method, variant: 'Float64Array source', size }, () => {
      const source = Float64Array.from(makeArray('packed-double', size));
      return () => operation(source);
    });
  }

  add({ method: 'new Map', variant: 'entry pairs', size, issues: ['RIY-225', 'RIY-437'] }, () => {
    const pairs = makeArray('packed-smi', size, (i) => [i, i]);
    return () => new Map(pairs).size;
  });
  add({ method: 'spread', variant: 'Map values', size }, () => {
    const map = new Map(makeArray('packed-smi', size, (i) => [i, i]));
    return () => [...map.values()].length;
  });
  add({ method: 'Object.fromEntries', variant: 'string keys', size: 100 }, () => {
    const pairs = makeArray('packed-smi', 100, (i) => [`key${i}`, i]);
    return () => Object.fromEntries(pairs).key1;
  });
  add({ method: 'Object.entries map fromEntries', variant: 'object round trip', size: 100 }, () => {
    const source = Object.fromEntries(makeArray('packed-smi', 100, (i) => [`key${i}`, i]));
    return () => Object.fromEntries(Object.entries(source).map(([key, value]) => [key, value + 1])).key1;
  });
  add({ method: 'object spread', kind: 'packed-smi', size: 100 }, () => {
    const a = makeArray('packed-smi', 100);
    return () => ({ ...a })[99];
  });
  add({ method: 'split', variant: 'comma', size }, () => {
    const text = makeArray('packed-smi', size).join();
    return () => text.split(',').length;
  });
  add({ method: 'split', variant: 'every character', size }, () => {
    const text = 'abcde'.repeat(size / 5);
    return () => text.split('').length;
  });
  add({ method: 'split map join', variant: 'every character', size }, () => {
    const text = 'abcde'.repeat(size / 5);
    return () =>
      text
        .split('')
        .map((c) => c.toUpperCase())
        .join('').length;
  });
  add({ method: 'split reverse join', variant: 'every character', size }, () => {
    const text = 'abcde'.repeat(size / 5);
    return () => text.split('').reverse().join('').length;
  });
  add({ method: 'String.fromCharCode', variant: 'spread codes', size }, () => {
    const codes = makeArray('packed-smi', size, (i) => 97 + (i % 26));
    return () => String.fromCharCode(...codes).length;
  });
  add({ method: 'charCodeAt', variant: 'string to codes', size }, () => {
    const text = 'abcde'.repeat(size / 5);
    return () => {
      const codes = [];
      for (let i = 0; i < text.length; i++) codes.push(text.charCodeAt(i));
      return codes.length;
    };
  });
  add({ method: 'match', variant: 'global regular expression', size }, () => {
    const text = makeArray('packed-smi', size).join();
    return () => text.match(/\d+/g).length;
  });
  add({ method: 'JSON round trip', variant: 'nested arrays', size }, () => {
    const nested = makeArray('packed-smi', 100, () => makeArray('packed-smi', 10));
    return () => JSON.parse(JSON.stringify(nested)).length;
  });
  add({ method: 'map slice', variant: 'copy nested arrays', size }, () => {
    const nested = makeArray('packed-smi', 100, () => makeArray('packed-smi', 10));
    return () => nested.map((row) => row.slice()).length;
  });
});
