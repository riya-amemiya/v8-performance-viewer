defineSuite({ category: 'object', group: 'objects', title: 'Objects and classes' }, (add) => {
  const wide = Object.fromEntries(Array.from({ length: 100 }, (_, i) => [`key${i}`, i]));

  add({ method: 'property read', variant: 'monomorphic', size: 1000 }, () => {
    const objects = Array.from({ length: 1000 }, (_, i) => ({ value: i }));
    return () => {
      let sum = 0;
      for (let i = 0; i < 1000; i++) sum += objects[i].value;
      return sum;
    };
  });
  add({ method: 'property read', variant: 'megamorphic', size: 1000 }, () => {
    const objects = Array.from({ length: 1000 }, (_, i) => ({ [`extra${i % 20}`]: 0, value: i }));
    return () => {
      let sum = 0;
      for (let i = 0; i < 1000; i++) sum += objects[i].value;
      return sum;
    };
  });
  add({ method: 'property write', variant: 'computed key', size: 100 }, () => {
    const keys = Object.keys(wide);
    return () => {
      const target = {};
      for (let i = 0; i < keys.length; i++) target[keys[i]] = i;
      return target.key50;
    };
  });
  add({ method: 'spread', size: 100 }, () => () => ({ ...wide }).key50);
  add({ method: 'Object.assign', size: 100 }, () => () => Object.assign({}, wide).key50);
  add({ method: 'Object.keys', size: 100 }, () => () => Object.keys(wide).length);
  add({ method: 'Object.values', size: 100 }, () => () => Object.values(wide).length);
  add({ method: 'Object.entries', size: 100 }, () => () => Object.entries(wide).length);
  add({ method: 'Object.fromEntries', size: 100 }, () => {
    const entries = Object.entries(wide);
    return () => Object.fromEntries(entries).key50;
  });
  add({ method: 'for in', size: 100 }, () => () => {
    let sum = 0;
    for (const key in wide) sum += wide[key];
    return sum;
  });
  add({ method: 'delete', variant: 'dictionary mode', size: 100 }, () => () => {
    const copy = { ...wide };
    delete copy.key10;
    return copy.key50;
  });
  add({ method: 'Object.hasOwn' }, () => () => Object.hasOwn(wide, 'key50'));
  add({ method: 'destructuring', variant: 'defaults and rest' }, () => () => {
    const { key1, missing = 5, ...rest } = wide;
    return key1 + missing + rest.key2;
  });
  add({ method: 'class', variant: 'construct and call' }, () => {
    class Point {
      constructor(x, y) {
        this.x = x;
        this.y = y;
      }
      length() {
        return Math.hypot(this.x, this.y);
      }
    }
    return () => new Point(3, 4).length();
  });
  add({ method: 'class', variant: 'private fields' }, () => {
    class Counter {
      #count = 0;
      increment() {
        return ++this.#count;
      }
    }
    const counter = new Counter();
    return () => counter.increment() % 7;
  });
  add({ method: 'class', variant: 'super chain' }, () => {
    class Base {
      value() {
        return 1;
      }
    }
    class Middle extends Base {
      value() {
        return super.value() + 1;
      }
    }
    class Leaf extends Middle {
      value() {
        return super.value() + 1;
      }
    }
    const leaf = new Leaf();
    return () => leaf.value();
  });
  add({ method: 'Proxy', variant: 'get trap' }, () => {
    const proxy = new Proxy({ value: 1 }, { get: (target, key) => target[key] });
    return () => proxy.value;
  });
  add({ method: 'JSON.stringify', variant: 'nested records', size: 100 }, () => {
    const records = Array.from({ length: 100 }, (_, id) => ({ id, name: `user${id}`, tags: ['a', 'b'], geo: { lat: 1.5, lng: 2.5 } }));
    return () => JSON.stringify(records).length;
  });
  add({ method: 'JSON.parse', variant: 'nested records', size: 100 }, () => {
    const json = JSON.stringify(
      Array.from({ length: 100 }, (_, id) => ({ id, name: `user${id}`, tags: ['a', 'b'], geo: { lat: 1.5, lng: 2.5 } })),
    );
    return () => JSON.parse(json).length;
  });
});
