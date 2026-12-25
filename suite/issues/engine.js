function leb(value) {
  return value < 128 ? [value] : [(value & 127) | 128, ...leb(value >>> 7)];
}

function wasmSection(id, items) {
  const body = [...leb(items.length), ...items.flat()];
  return [id, ...leb(body.length), ...body];
}

function wasmModule(parameterType, bodies, id = 0) {
  return new Uint8Array([
    ...[0, 97, 115, 109, 1, 0, 0, 0],
    ...[0, 6, 1, 120, id & 255, (id >>> 8) & 255, (id >>> 16) & 255, id >>> 24],
    ...wasmSection(1, [[96, 1, parameterType, 1, 127]]),
    ...wasmSection(3, bodies.map(() => [0])),
    ...wasmSection(7, [[1, 102, 0, 0]]),
    ...wasmSection(10, bodies.map((body) => [...leb(body.length), ...body])),
  ]);
}

function branchTableLoop(size) {
  return [
    ...[1, 1, 127, 3, 64, 2, 64],
    ...Array.from({ length: size + 1 }, () => [2, 64]).flat(),
    ...[32, 0, 65, 29, 108, 65, 255, 1, 113],
    ...[14, ...leb(size), ...Array.from({ length: size + 1 }, (_, depth) => leb(depth)).flat()],
    ...Array.from({ length: size + 1 }, (_, i) => [11, 32, 1, 65, i & 63, 106, 33, 1, 12, ...leb(size - i)]).flat(),
    ...[11, 32, 0, 65, 1, 107, 34, 0, 13, 0, 11, 32, 1, 11],
  ];
}

function truncations(count) {
  return [0, 65, 0, ...Array.from({ length: count }, () => [32, 0, 170, 106]).flat(), 11];
}

defineSuite({ category: 'issue', group: 'engine-wasm', title: 'Reported WebAssembly paths' }, (add) => {
  add({ method: 'br_table', variant: 'Liftoff', size: 256, issues: ['RIY-300'], d8Flags: ['--liftoff-only'] }, () => {
    const { f } = new WebAssembly.Instance(new WebAssembly.Module(wasmModule(127, [branchTableLoop(256)]))).exports;
    return () => f(10000);
  });
  add(
    {
      method: 'compile',
      kind: 'Liftoff bailout',
      variant: 'eager tier-up',
      size: 16,
      issues: ['RIY-81'],
      d8Flags: ['--no-enable-sse4-1', '--no-wasm-dynamic-tiering', '--no-wasm-lazy-compilation'],
    },
    () => {
      const bodies = Array(16).fill(truncations(20));
      const state = { id: 0 };
      return () => new WebAssembly.Module(wasmModule(124, bodies, state.id++));
    },
  );
  add(
    {
      method: 'full GC',
      kind: 'live modules',
      variant: 'metadata histogram',
      size: 1000,
      issues: ['RIY-91'],
      d8Flags: ['--dump-counters', '--gc-global', '--no-incremental-marking'],
    },
    () => {
      const modules = Array.from({ length: 1000 }, (_, id) => new WebAssembly.Module(wasmModule(127, [[0, 32, 0, 11]], id)));
      return () => modules.length + new ArrayBuffer(1 << 26).byteLength;
    },
  );
});

defineSuite({ category: 'issue', group: 'engine-gc', title: 'Reported garbage collection paths' }, (add) => {
  add(
    {
      method: 'full GC',
      kind: 'live arrays',
      variant: 'marked across pages',
      size: 131072,
      issues: ['RIY-75'],
      d8Flags: ['--gc-global', '--no-incremental-marking'],
    },
    () => {
      const arrays = Array.from({ length: 131072 }, (_, id) => Array(32).fill(id));
      for (let i = 0; i < 8; i++) arrays[0][0] += new ArrayBuffer(1 << 26).byteLength;
      const live = arrays.map((_, i) => arrays[Math.imul(i, 7919) & 131071]);
      return () => live.length + new ArrayBuffer(1 << 26).byteLength;
    },
  );
});
