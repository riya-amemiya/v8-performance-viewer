defineSuite({ category: 'issue', group: 'strings', title: 'String, URI and encoding issues' }, (add) => {
  const flat = (length, unitAt) => Array.from({ length }, (_, i) => unitAt(i)).join('');
  const letter = (i) => String.fromCharCode(97 + (i % 26));
  const kana = (i) => String.fromCharCode(0x3041 + (i % 80));
  const alternating = (create) => {
    const values = [create(), create()];
    let turn = 0;
    return () => values[(turn ^= 1)];
  };

  add({ method: 'replaceAll', variant: 'dollar ampersand', size: 1000, issues: ['RIY-430'] }, () => {
    const text = flat(1000, () => 'word ');
    return () => text.replaceAll('word', '<$&>').length;
  });
  add({ method: 'replace', variant: 'many dollars', size: 100, issues: ['RIY-235'] }, () => {
    const next = alternating(() => flat(100, letter));
    const replacement = flat(100, () => '$$price ');
    return () => next().replace('m', replacement).length;
  });
  add({ method: 'replaceAll', variant: 'flattened', size: 1000, issues: ['RIY-228'] }, () => {
    const text = flat(1000, () => 'some word ');
    return () => text.replaceAll('word', 'replacement').charCodeAt(0);
  });
  add({ method: 'replace', variant: 'global regexp flattened', size: 1000, issues: ['RIY-228'] }, () => {
    const next = alternating(() => flat(1000, () => 'some word '));
    return () => next().replace(/word/g, 'replacement').charCodeAt(0);
  });
  add({ method: 'replace', kind: 'two-byte', variant: 'one character', size: 10000, issues: ['RIY-298'] }, () => {
    const next = alternating(() => flat(10000, (i) => (i === 9999 ? '#' : kana(i))));
    return () => next().replace('#', '--').length;
  });

  add({ method: 'normalize', kind: 'latin1', variant: 'NFC', size: 1000, issues: ['RIY-429'] }, () => {
    const text = flat(1000, (i) => (i % 10 === 9 ? '\u00e9' : letter(i)));
    return () => text.normalize().length;
  });
  add({ method: 'normalize', kind: 'ascii', variant: 'NFKD', size: 1000, issues: ['RIY-429'] }, () => {
    const text = flat(1000, letter);
    return () => text.normalize('NFKD').length;
  });

  add({ method: 'WebAssembly.Module.exports', variant: 'name with leading non-ASCII', size: 50000, issues: ['RIY-428'] }, () => {
    const leb = (value) => [(value & 0x7f) | 0x80, ((value >> 7) & 0x7f) | 0x80, value >> 14];
    const name = [0xc3, 0xa9, ...Array.from({ length: 49998 }, (_, i) => 97 + (i % 26))];
    const module = new WebAssembly.Module(
      new Uint8Array([0, 97, 115, 109, 1, 0, 0, 0, 5, 3, 1, 0, 0, 7, ...leb(name.length + 6), 1, ...leb(name.length), ...name, 2, 0]),
    );
    return () => WebAssembly.Module.exports(module)[0].name.length;
  });
  add({ method: 'WebAssembly.validate', kind: 'two-byte', variant: 'string constants name', size: 50000, issues: ['RIY-80'] }, () => {
    const bytes = new Uint8Array([0, 97, 115, 109, 1, 0, 0, 0]);
    const options = { importedStringConstants: flat(50000, (i) => (i === 49999 ? '\u3042' : letter(i))) };
    return () => WebAssembly.validate(bytes, options);
  });

  add({ method: 'decodeURIComponent', variant: 'nothing to decode', size: 1000, issues: ['RIY-427'] }, () => {
    const text = flat(1000, letter);
    return () => decodeURIComponent(text).length;
  });
  add({ method: 'decodeURIComponent', variant: 'escaped spaces', size: 1000, issues: ['RIY-427'] }, () => {
    const text = flat(1000, (i) => (i % 10 === 9 ? '%20' : letter(i)));
    return () => decodeURIComponent(text).length;
  });
  add({ method: 'encodeURIComponent', variant: 'nothing to encode', size: 1000, issues: ['RIY-427'] }, () => {
    const text = flat(1000, letter);
    return () => encodeURIComponent(text).length;
  });

  add({ method: 'indexOf', kind: 'two-byte', variant: 'pattern over 250 characters', size: 600, issues: ['RIY-411'] }, () => {
    const next = alternating(() => flat(600, (i) => (i === 0 ? '\u3042' : 'a')));
    const pattern = flat(300, (i) => (i === 299 ? 'b' : 'a'));
    return () => next().indexOf(pattern);
  });
  add({ method: 'spread', variant: 'surrogate pairs', size: 5000, issues: ['RIY-406'] }, () => {
    const text = flat(5000, () => '\u{1f363}');
    return () => Array.from({ length: 80 }, () => [...text]).length;
  });

  add({ method: 'toWellFormed', kind: 'two-byte', variant: 'sliced', size: 100, issues: ['RIY-371'] }, () => {
    const texts = Array.from({ length: 10 }, () => flat(102, kana).slice(1, 101));
    return () => {
      let total = 0;
      for (const text of texts) total += text.toWellFormed().length;
      return total;
    };
  });
  add({ method: 'isWellFormed', kind: 'two-byte', variant: 'sliced', size: 100, issues: ['RIY-371'] }, () => {
    const texts = Array.from({ length: 10 }, () => flat(102, kana).slice(1, 101));
    return () => {
      let total = 0;
      for (const text of texts) total += Number(text.isWellFormed());
      return total;
    };
  });
  add({ method: 'toWellFormed', kind: 'two-byte', variant: 'lone surrogate last', size: 10000, issues: ['RIY-371'] }, () => {
    const text = flat(10000, (i) => (i === 9999 ? '\ud800' : kana(i)));
    return () => text.toWellFormed().length;
  });

  add({ method: 'Object.keys', variant: 'String object', size: 1000, issues: ['RIY-365'] }, () => {
    const wrapper = new String(flat(1000, letter));
    return () => Object.keys(wrapper).length;
  });

  add({ method: 'String.fromCodePoint', variant: 'one argument', size: 1000, issues: ['RIY-360'] }, () => () => {
    let total = 0;
    for (let i = 0; i < 1000; i++) total += String.fromCodePoint(97 + (i % 26)).length;
    return total;
  });
  add({ method: 'String.fromCodePoint', variant: 'four arguments', size: 1000, issues: ['RIY-360'] }, () => () => {
    let total = 0;
    for (let i = 0; i < 1000; i++) total += String.fromCodePoint(97 + (i % 26), 98, 99, 100).length;
    return total;
  });

  for (const method of ['startsWith', 'endsWith']) {
    add({ method, variant: 'hit', size: 1000, issues: ['RIY-358'] }, () => {
      const next = alternating(() => flat(2000, letter));
      const search = method === 'startsWith' ? flat(1000, letter) : flat(1000, (i) => letter(i + 1000));
      return () => next()[method](search);
    });
  }

  add({ method: 'String.raw', variant: 'one substitution', size: 100, issues: ['RIY-357'] }, () => () => {
    let total = 0;
    for (let i = 0; i < 100; i++) total += String.raw`a${i}b`.length;
    return total;
  });

  add({ method: 'lastIndexOf', variant: 'one character miss', size: 1000, issues: ['RIY-354'] }, () => {
    const next = alternating(() => flat(1000, letter));
    return () => next().lastIndexOf('/');
  });
  add({ method: 'lastIndexOf', variant: 'repeated prefix miss', size: 1000, issues: ['RIY-354'] }, () => {
    const next = alternating(() => flat(1000, () => 'a'));
    const pattern = flat(64, (i) => (i === 63 ? 'b' : 'a'));
    return () => next().lastIndexOf(pattern);
  });
  add({ method: 'lastIndexOf', kind: 'cons', variant: 'pattern longer than string', size: 100000, issues: ['RIY-354'] }, () => {
    const next = alternating(() => flat(50000, letter));
    const pattern = flat(100001, letter);
    return () => (next() + next()).lastIndexOf(pattern);
  });

  add(
    {
      method: 'charCodeAt',
      kind: 'external',
      variant: 'loop',
      size: 1000,
      issues: ['RIY-342'],
      d8Flags: ['--no-turbofan', '--expose-externalize-string'],
    },
    () => {
      const text = globalThis.createExternalizableString?.(flat(1000, letter)) ?? flat(1000, letter);
      globalThis.externalizeString?.(text);
      return () => {
        let total = 0;
        for (let i = 0; i < text.length; i++) total += text.charCodeAt(i);
        return total;
      };
    },
  );

  add({ method: 'slice', variant: 'twelve characters', size: 1000, issues: ['RIY-285'] }, () => {
    const text = flat(1012, letter);
    return () => {
      let total = 0;
      for (let i = 0; i < 1000; i++) total += text.slice(i, i + 12).length;
      return total;
    };
  });
});
