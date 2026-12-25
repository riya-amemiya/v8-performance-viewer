defineSuite({ category: 'typed-array', group: 'methods', title: 'Typed array methods' }, (add) => {
  const size = 1000;
  const types = { Uint8Array, Int32Array, Float32Array, Float64Array, BigInt64Array };

  for (const [typeName, Type] of Object.entries(types)) {
    const kind = typeName.replace('Array', '').toLowerCase();
    const value = Type === BigInt64Array ? BigInt : Number;
    const make = () => Type.from({ length: size }, (_, i) => value(i % 100));

    add({ method: 'for index', kind, size }, () => {
      const a = make();
      const zero = value(0);
      return () => {
        let hits = 0;
        for (let i = 0; i < a.length; i++) if (a[i] !== zero) hits++;
        return hits;
      };
    });
    add({ method: 'index write', kind, size }, () => {
      const a = make();
      const one = value(1);
      return () => {
        for (let i = 0; i < a.length; i++) a[i] = one;
        return a.length;
      };
    });
    add({ method: 'for of', kind, size, issues: ['RIY-453'] }, () => {
      const a = make();
      const zero = value(0);
      return () => {
        let hits = 0;
        for (const x of a) if (x !== zero) hits++;
        return hits;
      };
    });
    add({ method: 'fill', kind, size, issues: kind === 'uint8' ? ['RIY-396'] : [] }, () => {
      const a = make();
      const one = value(1);
      return () => a.fill(one).length;
    });
    add({ method: 'indexOf', kind, variant: 'miss', size, issues: ['uint8', 'int32'].includes(kind) ? ['RIY-383'] : [] }, () => {
      const a = make();
      const target = value(101);
      return () => a.indexOf(target);
    });
    add({ method: 'slice', kind, size }, () => {
      const a = make();
      return () => a.slice().length;
    });
    add({ method: 'set', kind, variant: 'same type', size }, () => {
      const a = make();
      const target = new Type(size);
      return () => {
        target.set(a);
        return target.length;
      };
    });
    add({ method: 'sort', kind, size }, () => {
      const source = Type.from({ length: size }, (_, i) => value(scrambled(i, 100)));
      return () => source.slice().sort().length;
    });
    add({ method: 'map', kind, size }, () => {
      const a = make();
      return () => a.map((x) => x).length;
    });
    add({ method: 'new', kind, variant: 'zeroed', size }, () => () => new Type(size).length);
  }

  add({ method: 'from array', kind: 'float64', size, issues: ['RIY-443'] }, () => {
    const a = makeArray('packed-double', size);
    return () => new Float64Array(a).length;
  });
  add({ method: 'to array', kind: 'float64', variant: 'Array.from', size }, () => {
    const a = Float64Array.from({ length: size }, (_, i) => i + 0.5);
    return () => Array.from(a).length;
  });
  add({ method: 'subarray', kind: 'uint8', size }, () => {
    const a = new Uint8Array(size);
    return () => a.subarray(100, 200).length;
  });
  add({ method: 'DataView', kind: 'uint8', variant: 'getUint32', size }, () => {
    const view = new DataView(new ArrayBuffer(size));
    return () => {
      let sum = 0;
      for (let i = 0; i < size; i += 4) sum += view.getUint32(i, true);
      return sum;
    };
  });
  add({ method: 'dot product', kind: 'float64', size }, () => {
    const a = Float64Array.from({ length: size }, (_, i) => i * 0.5);
    const b = Float64Array.from({ length: size }, (_, i) => i * 0.25);
    return () => {
      let sum = 0;
      for (let i = 0; i < size; i++) sum += a[i] * b[i];
      return sum;
    };
  });
});
