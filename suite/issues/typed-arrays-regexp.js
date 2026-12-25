defineSuite({ category: 'issue', group: 'typed-arrays', title: 'Typed arrays' }, (add) => {
  add({ method: 'with', kind: 'uint8', size: 10000, issues: ['RIY-434'] }, () => {
    const a = new Uint8Array(10000);
    return () => a.with(0, 1).length;
  });

  add({ method: 'filter', kind: 'float64', variant: 'keep all', size: 1000, issues: ['RIY-433'] }, () => {
    const a = Float64Array.from({ length: 1000 }, (_, i) => i + 0.5);
    return () => a.filter(() => true).length;
  });
  add({ method: 'filter', kind: 'bigint64', variant: 'keep all', size: 1000, issues: ['RIY-433'] }, () => {
    const a = BigInt64Array.from({ length: 1000 }, (_, i) => BigInt(i));
    return () => a.filter(() => true).length;
  });
  add({ method: 'new typed array', kind: 'packed-object', variant: 'numbers Float64Array', size: 1000, issues: ['RIY-433'] }, () => {
    const a = makeArray('packed-object', 1000);
    for (let i = 0; i < a.length; i++) a[i] = i + 0.5;
    return () => new Float64Array(a).length;
  });

  add({ method: 'toReversed', kind: 'float64', size: 1000, issues: ['RIY-432'] }, () => {
    const a = Float64Array.from({ length: 1000 }, (_, i) => i + 0.5);
    return () => a.toReversed().length;
  });
  add({ method: 'toReversed', kind: 'bigint64', size: 1000, issues: ['RIY-432'] }, () => {
    const a = BigInt64Array.from({ length: 1000 }, (_, i) => BigInt(i));
    return () => a.toReversed().length;
  });

  add({ method: 'slice', kind: 'uint8', variant: 'species on same buffer', size: 10000, issues: ['RIY-400'] }, () => {
    const buffer = new ArrayBuffer(20000);
    class SameBuffer extends Uint8Array {
      static get [Symbol.species]() {
        return function () {
          return new Uint8Array(buffer, 10000, 10000);
        };
      }
    }
    const a = new SameBuffer(buffer, 0, 10000);
    return () => a.slice().length;
  });
  add({ method: 'slice', kind: 'uint8', variant: 'resizable buffer', size: 10000, issues: ['RIY-400'] }, () => {
    const a = new Uint8Array(new ArrayBuffer(10000, { maxByteLength: 20000 }));
    return () => a.slice().length;
  });

  add({ method: 'fill', kind: 'uint32', variant: 'repeating byte', size: 10000, issues: ['RIY-396'] }, () => {
    const a = new Uint32Array(10000);
    return () => a.fill(0x01010101).length;
  });

  add({ method: 'indexOf', kind: 'uint16', variant: 'miss', size: 10000, issues: ['RIY-383'] }, () => {
    const a = new Uint16Array(10000);
    return () => a.indexOf(1);
  });
  for (const [kind, Type] of [['uint8', Uint8Array], ['int32', Int32Array]]) {
    add({ method: 'includes', kind, variant: 'miss', size: 10000, issues: ['RIY-383'] }, () => {
      const a = new Type(10000);
      return () => a.includes(1);
    });
    add({ method: 'lastIndexOf', kind, variant: 'miss', size: 10000, issues: ['RIY-383'] }, () => {
      const a = new Type(10000);
      return () => a.lastIndexOf(1);
    });
  }

  add({ method: 'sort', kind: 'int32', variant: 'comparator sorted', size: 1000, issues: ['RIY-378'] }, () => {
    const a = Int32Array.from({ length: 1000 }, (_, i) => i);
    return () => a.sort((x, y) => x - y).length;
  });
});

defineSuite({ category: 'issue', group: 'regexp', title: 'Regular expressions' }, (add) => {
  const alternating = (create) => {
    const values = [create(), create()];
    let turn = 0;
    return () => values[(turn ^= 1)];
  };

  for (const flags of ['i', 'iu']) {
    add({ method: 'test', kind: 'two-byte', variant: `backreference ${flags}`, size: 10000, issues: ['RIY-439'] }, () => {
      const next = alternating(() => Array.from({ length: 100 }, () => '\u3042'.repeat(99)).join(','));
      const re = new RegExp('^([^,]+)(?:,\\1)+$', flags);
      return () => re.test(next());
    });
  }

  add({ method: 'matchAll', variant: 'create iterator', issues: ['RIY-438'] }, () => {
    const re = /\d+/g;
    return () => 'word1'.matchAll(re);
  });
  add({ method: 'matchAll', variant: 'new pattern with slash', issues: ['RIY-438'] }, () => {
    let next = 0;
    return () => {
      const re = new RegExp(`/(\\w+)${next++}`, 'g');
      re.exec('/word');
      return 'word1'.matchAll(re).next().done;
    };
  });

  const twoByte = () => Array.from({ length: 10 }, () => '\u3042'.repeat(999)).join(',');
  add({ method: 'split', kind: 'two-byte', variant: 'one character', size: 10000, issues: ['RIY-414'] }, () => {
    const text = twoByte();
    return () => text.split(',').length;
  });
  add({ method: 'replace', kind: 'two-byte', variant: 'global one character with dollar', size: 10000, issues: ['RIY-414'] }, () => {
    const next = alternating(twoByte);
    return () => next().replace(/,/g, '$').length;
  });

  add({ method: 'test', variant: 'interpreter captures in lookahead', issues: ['RIY-410'], d8Flags: ['--regexp-interpret-all'] }, () => {
    const re = new RegExp(`(?!a|${'(b)'.repeat(50)})[^]`);
    const next = alternating(() => Array.from({ length: 100 }, () => 'a').join(''));
    return () => re.test(next());
  });

  add({ method: 'match', variant: 'global empty matches', size: 1000, issues: ['RIY-366'] }, () => {
    const text = 'a'.repeat(1000);
    return () => text.match(/(?:)/g).length;
  });

  const operations = {
    match: (text) => text.match(/\d/g).length,
    split: (text) => text.split(/\d/).length,
    replace: (text) => text.replace(/\d/g, '#').length,
  };
  for (const [method, operation] of Object.entries(operations)) {
    add({ method, variant: 'property on RegExp.prototype', size: 1000, issues: ['RIY-359'] }, () => {
      RegExp.prototype.extra = 1;
      const next = alternating(() => Array.from({ length: 200 }, () => 'word1').join(''));
      return () => operation(next());
    });
  }
  add({ method: 'matchAll', variant: 'property on RegExp.prototype', issues: ['RIY-359'] }, () => {
    RegExp.prototype.extra = 1;
    const re = /\d+/g;
    return () => 'word1'.matchAll(re);
  });
});
