defineSuite({ category: 'issue', group: 'elements', title: 'Element storage and array runtime paths' }, (add) => {
  const size = 1000;

  const sparseArray = (length, valueAt) => {
    const a = [];
    for (let i = length - 1; i >= 0; i--) a[i * 100] = valueAt(i);
    return a;
  };
  const arrayLike = (length) => {
    const object = { length };
    for (let i = 0; i < length; i++) object[i] = i;
    return object;
  };

  for (const method of ['Object.values', 'Object.entries']) {
    add({ method, kind: 'dictionary-smi', variant: 'sparse integer keys', size, issues: ['RIY-446'] }, () => {
      const collect = method === 'Object.values' ? Object.values : Object.entries;
      const object = {};
      for (let i = 0; i < size; i++) object[i * 2000] = i;
      return () => collect(object).length;
    });
  }

  add({ method: 'includes', kind: 'dictionary-smi', variant: 'sparse common value', size, issues: ['RIY-445'] }, () => {
    const a = sparseArray(size, (i) => i % 10);
    return () => a.includes(3);
  });
  add({ method: 'includes', kind: 'dictionary-smi', variant: 'sparse miss', size, issues: ['RIY-445'] }, () => {
    const a = sparseArray(size, (i) => i);
    return () => a.includes(-1);
  });
  add({ method: 'indexOf', kind: 'dictionary-smi', variant: 'sparse miss', size: 100, issues: ['RIY-338', 'RIY-445', 'RIY-381'] }, () => {
    const a = sparseArray(100, (i) => i);
    return () => a.indexOf(-1);
  });

  for (const kind of ['holey-smi', 'holey-double']) {
    add({ method: 'dictionary to fast elements', kind, size: 12000, issues: ['RIY-444'] }, () => {
      const a = [];
      a.length = 12000;
      for (let i = 0; i < 12000; i += 12) a[i] = elementOf(kind, i);
      const first = a[0];
      return () => {
        a.length = 2 ** 26;
        a.length = 12000;
        delete a[0];
        a[0] = first;
        return a.length;
      };
    });
  }

  add({ method: 'Float64Array set', kind: 'packed-double', variant: 'from array', size: 10000, issues: ['RIY-443'] }, () => {
    const a = makeArray('packed-double', 10000);
    const target = new Float64Array(10000);
    return () => {
      target.set(a);
      return target[9999];
    };
  });

  for (const [method, collect] of [
    ['Object.keys', Object.keys],
    ['Reflect.ownKeys', Reflect.ownKeys],
  ]) {
    add({ method, kind: 'packed-smi', size, issues: ['RIY-388'] }, () => {
      const a = makeArray('packed-smi', size);
      return () => collect(a).length;
    });
  }

  for (const kind of ['packed-smi', 'packed-double', 'packed-object']) {
    for (const method of ['indexOf', 'includes']) {
      const issues = method === 'indexOf' && kind === 'packed-smi' ? ['RIY-384', 'RIY-385'] : ['RIY-385'];
      add({ method, kind, variant: 'fractional fromIndex', size, issues }, () => {
        const a = makeArray(kind, size);
        const target = absentFrom(kind);
        return () => a[method](target, 0.5);
      });
    }
  }

  add({ method: 'map', kind: 'packed-smi', variant: 'frozen to double', size, issues: ['RIY-382'] }, () => {
    const a = Object.freeze(makeArray('packed-smi', size));
    return () => a.map((x) => x + 0.5).length;
  });

  for (const kind of ['packed-smi', 'packed-double']) {
    add({ method: 'concat', kind, variant: 'append scalar', size, issues: ['RIY-375'] }, () => {
      const a = makeArray(kind, size);
      const value = elementOf(kind, 7);
      return () => a.concat(value).length;
    });
  }

  add({ method: 'concat', kind: 'packed-smi', variant: 'frozen', size, issues: ['RIY-356'] }, () => {
    const a = Object.freeze(makeArray('packed-smi', size));
    return () => a.concat().length;
  });
  add({ method: 'flat', kind: 'packed-smi', variant: 'frozen', size, issues: ['RIY-356'] }, () => {
    const a = Object.freeze(makeArray('packed-smi', size));
    return () => a.flat().length;
  });

  add({ method: 'splice', kind: 'packed-double', variant: 'insert 100', size, issues: ['RIY-350'] }, () => {
    const source = makeArray('packed-double', size);
    const inserted = makeArray('packed-double', 100);
    return () => {
      const a = source.slice();
      a.splice(size / 2, 0, ...inserted);
      return a.length;
    };
  });
  add({ method: 'splice', kind: 'packed-smi', variant: 'last of literal', size, issues: ['RIY-350'] }, () => {
    const create = new Function(`return [${makeArray('packed-smi', size)}]`);
    return () => create().splice(-1, 1)[0];
  });

  add({ method: 'fill', kind: 'dictionary-smi', variant: 'sparse', size: 10000, issues: ['RIY-349'] }, () => () => {
    const a = [];
    a[9999] = 0;
    return a.fill(1).length;
  });

  for (const method of ['indexOf', 'includes']) {
    add({ method, variant: 'String object', size: 100000, issues: ['RIY-348'] }, () => {
      const text = new String('x'.repeat(100000));
      return () => Array.prototype[method].call(text, 'y');
    });
  }

  add({ method: 'Object.values', kind: 'packed-smi', variant: 'search result', size: 100, issues: ['RIY-229'] }, () => {
    const source = Object.fromEntries(Array.from({ length: 100 }, (_, i) => [`key${i}`, i]));
    Object.keys(source);
    const values = Object.values(source);
    return () => {
      let total = 0;
      for (let i = 1; i <= 64; i++) total += values.indexOf(-i);
      return total;
    };
  });
  for (const [variant, kind, iterableFrom] of [
    ['search result from Set', 'packed-smi', (a) => new Set(a)],
    ['search result from Set', 'packed-double', (a) => new Set(a)],
    ['search result from Map keys', 'packed-smi', (a) => new Map(a.map((x) => [x, x])).keys()],
  ]) {
    add({ method: 'Array.from', kind, variant, size, issues: ['RIY-206'] }, () => {
      const values = Array.from(iterableFrom(makeArray(kind, size)));
      const target = absentFrom(kind);
      return () => values.indexOf(target);
    });
  }

  for (const [method, variant, symbols] of [
    ['Object.getOwnPropertyNames', 'dictionary mode', 0],
    ['Reflect.ownKeys', 'dictionary mode with symbols', 10],
  ]) {
    add({ method, variant, size, issues: ['RIY-193'] }, () => {
      const collect = method === 'Reflect.ownKeys' ? Reflect.ownKeys : Object.getOwnPropertyNames;
      const object = {};
      for (let i = 0; i < size; i++) object[`key${i}`] = i;
      for (let i = 0; i < symbols; i++) object[Symbol(i)] = i;
      return () => collect(object).length;
    });
  }
  add({ method: 'for in', variant: 'own and inherited keys', size: 100, issues: ['RIY-192'] }, () => {
    const constructorFor = (prefix) => new Function(Array.from({ length: 100 }, (_, i) => `this.${prefix}${i} = ${i};`).join(''));
    const Child = constructorFor('own');
    Child.prototype = new (constructorFor('inherited'))();
    const object = new Child();
    return () => {
      let count = 0;
      for (const key in object) if (key !== '') count++;
      return count;
    };
  });

  for (const [method, operation] of [
    ['reverse', (a) => Array.prototype.reverse.call(a).length],
    ['copyWithin', (a) => Array.prototype.copyWithin.call(a, 0, 50).length],
    [
      'splice',
      (a) => {
        Array.prototype.splice.call(a, 0, 1);
        Array.prototype.splice.call(a, 0, 0, 7);
        return a.length;
      },
    ],
    [
      'shift',
      (a) => {
        a[99] = Array.prototype.shift.call(a);
        a.length = 100;
        return a.length;
      },
    ],
    [
      'unshift',
      (a) => {
        Array.prototype.unshift.call(a, 7);
        delete a[100];
        a.length = 100;
        return a.length;
      },
    ],
  ]) {
    add({ method, variant: 'array-like object', size: 100, issues: ['RIY-79'] }, () => {
      const a = arrayLike(100);
      return () => operation(a);
    });
  }

  for (const kind of ['holey-smi', 'holey-double']) {
    add({ method: 'length', kind, variant: 'shorten and extend', size: 10000, issues: ['RIY-412'] }, () => {
      const a = makeArray(kind, 10000).slice();
      return () => {
        a.length = 6000;
        a.length = 10000;
        return a.length;
      };
    });
  }

  for (const [method, issue, operation] of [
    ['join', 'RIY-455', (a) => Array.prototype.join.call(a, '').length],
    ['map', 'RIY-456', (a) => Array.prototype.map.call(a, (x) => x).length],
    ['filter', 'RIY-456', (a) => Array.prototype.filter.call(a, () => true).length],
  ]) {
    add({ method, variant: 'array-like without elements', size: 10000, issues: [issue] }, () => {
      const a = { length: 10000 };
      return () => operation(a);
    });
  }

  add({ method: 'Array without new', kind: 'holey-double', variant: 'four writes', size, issues: ['RIY-460'] }, () => {
    const kept = new Array(size);
    return () => {
      let sum = 0;
      for (let i = 0; i < size; i++) {
        const x = i * 0.5;
        const point = Array(4);
        point[0] = x;
        point[1] = x + 1;
        point[2] = x + 2;
        point[3] = x + 3;
        kept[i] = point;
        sum += point[3];
      }
      return sum;
    };
  });
});
