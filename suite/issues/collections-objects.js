defineSuite({ category: 'issue', group: 'collections', title: 'Map and Set issues' }, (add) => {
  const size = 1000;

  add({ method: 'new Map', variant: 'from Map', size, issues: ['RIY-435'] }, () => {
    const source = new Map(makeArray('packed-smi', size, (i) => [i, i]));
    return () => new Map(source).size;
  });

  const randomText = (length) => {
    const codes = makeArray('packed-smi', length, (i) => 97 + scrambled(i, 26));
    return makeArray('packed-smi', length / 1024, (i) => String.fromCharCode(...codes.slice(i * 1024, (i + 1) * 1024))).join('');
  };
  add({ method: 'Map get', kind: 'sliced-string', variant: 'hit', size, issues: ['RIY-436'] }, () => {
    const text = randomText(2048);
    const map = new Map(makeArray('packed-smi', size, (i) => [text.slice(i, i + 20), i]));
    return () => {
      let sum = 0;
      for (let i = 0; i < size; i++) sum += map.get(text.slice(i, i + 20));
      return sum;
    };
  });
  add({ method: 'Set has', kind: 'sliced-string', variant: 'miss', size, issues: ['RIY-436'] }, () => {
    const text = randomText(1048576);
    const set = new Set(makeArray('packed-string', size));
    let start = 0;
    return () => {
      let hits = 0;
      for (let i = start; i < start + size; i++) if (set.has(text.slice(i, i + 20))) hits++;
      start = (start + size) % (text.length - 2 * size);
      return hits;
    };
  });
  add({ method: 'Set has then add', kind: 'sliced-string', variant: 'miss', size, issues: ['RIY-436'] }, () => {
    const text = randomText(1048576);
    let start = 0;
    return () => {
      const seen = new Set();
      for (let i = start; i < start + size; i++) {
        const key = text.slice(i, i + 20);
        if (!seen.has(key)) seen.add(key);
      }
      start = (start + size) % (text.length - 2 * size);
      return seen.size;
    };
  });

  add({ method: 'Set intersection', kind: 'smi', variant: 'smaller Map', size, issues: ['RIY-288'] }, () => {
    const set = new Set(makeArray('packed-smi', size));
    const map = new Map(makeArray('packed-smi', size / 2, (i) => [i, i]));
    return () => set.intersection(map).size;
  });
});

defineSuite({ category: 'issue', group: 'objects', title: 'Object and property issues' }, (add) => {
  add({ method: 'Object.fromEntries', variant: 'from Map', size: 10, issues: ['RIY-431'] }, () => {
    const map = new Map(makeArray('packed-smi', 10, (i) => [`key${i}`, i]));
    return () => Object.fromEntries(map).key5;
  });

  for (const kind of ['packed-smi', 'packed-double']) {
    add({ method: 'Object.getOwnPropertyDescriptor', kind, variant: 'index', size: 100, issues: ['RIY-422'] }, () => {
      const a = makeArray(kind, 100);
      return () => {
        let sum = 0;
        for (let i = 0; i < 100; i++) sum += Object.getOwnPropertyDescriptor(a, i).value;
        return sum;
      };
    });
  }

  for (const method of ['values', 'entries']) {
    add({ method: `Object.${method}`, variant: 'hidden accessor', size: 10, issues: ['RIY-421'] }, () => {
      const object = Object.defineProperty({}, 'hidden', { get: () => 0, enumerable: false });
      for (let i = 0; i < 10; i++) object[`key${i}`] = i;
      Object.keys(object);
      return () => Object[method](object).length;
    });
  }

  add({ method: 'Object.values', kind: 'holey-smi', variant: 'nearly empty', size: 16384, issues: ['RIY-420'] }, () => {
    const a = new Array(16384);
    a[0] = 1;
    return () => Object.values(a).length;
  });

  add({ method: 'prototype assignments', variant: 'non-function target', size: 16, issues: ['RIY-240'] }, () => {
    const assign = (target) => {
      target.prototype.a = 1;
      target.prototype.b = 2;
      target.prototype.c = 3;
      target.prototype.d = 4;
      target.prototype.e = 5;
      target.prototype.f = 6;
      target.prototype.g = 7;
      target.prototype.h = 8;
      target.prototype.i = 9;
      target.prototype.j = 10;
      target.prototype.k = 11;
      target.prototype.l = 12;
      target.prototype.m = 13;
      target.prototype.n = 14;
      target.prototype.o = 15;
      target.prototype.p = 16;
    };
    const target = { prototype: {} };
    return () => {
      assign(target);
      return target.prototype.p;
    };
  });

  add({ method: 'field type generalization', variant: 'wide transition tree', size: 64, issues: ['RIY-237'] }, () => {
    const names = makeArray('packed-string', 10);
    const branches = makeArray('packed-smi', 64, (i) => `branch${i}`);
    const values = [{ id: 1 }, { name: 'b' }, 1];
    return () => {
      const Shape = function () {};
      const build = (value) => {
        const object = new Shape();
        for (let i = 0; i < 10; i++) object[names[i]] = value;
        return object;
      };
      for (let i = 0; i < 64; i++) build(values[0])[branches[i]] = i;
      return build(values[1]).key9 === build(values[2]).key9;
    };
  });

  add({ method: 'Object.setPrototypeOf', variant: 'cached prototypes', size: 256, issues: ['RIY-236'] }, () => {
    const prototypes = makeArray('packed-object', 256);
    return () => {
      let sum = 0;
      for (let i = 0; i < 256; i++) sum += Object.setPrototypeOf({}, prototypes[i]).id;
      return sum;
    };
  });

  const withoutFeedback = ['--invocation-count-for-feedback-allocation=1000000000'];
  add({ method: 'global read', variant: 'no feedback', size: 200, issues: ['RIY-199'], d8Flags: withoutFeedback }, () => {
    const runScript =
      typeof Realm === 'object'
        ? (source) => Realm.eval(Realm.current(), source)
        : (globalThis.process?.getBuiltinModule('vm').runInThisContext ?? eval);
    for (let i = 0; i < 200; i++) {
      runScript(makeArray('packed-smi', 5, (j) => `let script${i}local${j} = ${j};`).join(''));
    }
    return () => Math.PI;
  });

  for (const [variant, create, operation] of [
    ['PlainTime round', () => Temporal.PlainTime.from('12:34:56.789'), (time) => time.round('minute').minute],
    ['Instant round', () => Temporal.Instant.from('2026-01-02T03:04:05.678Z'), (instant) => instant.round('minute').epochMilliseconds],
    ['Duration total', () => Temporal.Duration.from({ hours: 5, minutes: 30 }), (duration) => duration.total('minute')],
  ]) {
    add({ method: 'Temporal', variant, issues: ['RIY-187'], requires: 'Temporal' }, () => {
      const receiver = create();
      return () => operation(receiver);
    });
  }

  add({ method: 'Object.defineProperty', variant: 'accessor to data', size: 10, issues: ['RIY-83'] }, () => {
    const names = makeArray('packed-string', 10);
    return () => {
      const Shape = function () {};
      const object = new Shape();
      for (let i = 0; i < 10; i++) Object.defineProperty(object, names[i], { get: () => 0, configurable: true });
      for (let i = 0; i < 10; i++) Object.defineProperty(object, names[i], { value: i + 0.5 });
      return object.key9;
    };
  });
  add({ method: 'Object.defineProperty', variant: 'attributes and representation', size: 10, issues: ['RIY-83'] }, () => {
    const names = makeArray('packed-string', 10);
    return () => {
      const Shape = function () {};
      const object = new Shape();
      for (let i = 0; i < 10; i++) object[names[i]] = i;
      for (let i = 0; i < 10; i++) Object.defineProperty(object, names[i], { value: i + 0.5, enumerable: false });
      return object.key9;
    };
  });
});
