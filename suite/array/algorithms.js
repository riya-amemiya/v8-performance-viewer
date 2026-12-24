defineSuite({ category: 'array', group: 'algorithms', title: 'Algorithms on arrays' }, (add) => {
  add({ method: 'sieve of Eratosthenes', size: 10000 }, () => () => {
    const composite = new Array(10000).fill(false);
    let primes = 0;
    for (let i = 2; i < composite.length; i++) {
      if (composite[i]) continue;
      primes++;
      for (let j = i * i; j < composite.length; j += i) composite[j] = true;
    }
    return primes;
  });
  add({ method: 'matrix multiply', kind: 'packed-double', size: 32 }, () => {
    const left = Array.from({ length: 32 }, () => makeArray('packed-double', 32));
    const right = Array.from({ length: 32 }, () => makeArray('packed-double', 32));
    return () => {
      const product = [];
      for (let i = 0; i < 32; i++) {
        const row = [];
        for (let j = 0; j < 32; j++) {
          let sum = 0;
          for (let k = 0; k < 32; k++) sum += left[i][k] * right[k][j];
          row.push(sum);
        }
        product.push(row);
      }
      return product.length;
    };
  });
  add({ method: 'quicksort', kind: 'packed-smi', size: 1000 }, () => {
    const source = makeArray('packed-smi', 1000, (i) => scrambled(i, 1000));
    const sort = (a, low, high) => {
      if (low >= high) return;
      const pivot = a[(low + high) >>> 1];
      let i = low;
      let j = high;
      while (i <= j) {
        while (a[i] < pivot) i++;
        while (a[j] > pivot) j--;
        if (i <= j) {
          const swapped = a[i];
          a[i++] = a[j];
          a[j--] = swapped;
        }
      }
      sort(a, low, j);
      sort(a, i, high);
    };
    return () => {
      const a = source.slice();
      sort(a, 0, a.length - 1);
      return a[0];
    };
  });
  add({ method: 'binary heap', kind: 'packed-smi', size: 1000 }, () => {
    const source = makeArray('packed-smi', 1000, (i) => scrambled(i, 1000));
    return () => {
      const heap = [];
      for (let n = 0; n < source.length; n++) {
        let i = heap.push(source[n]) - 1;
        while (i > 0) {
          const parent = (i - 1) >> 1;
          if (heap[parent] <= heap[i]) break;
          const swapped = heap[parent];
          heap[parent] = heap[i];
          heap[i] = swapped;
          i = parent;
        }
      }
      return heap[0];
    };
  });
  add({ method: 'breadth-first search', variant: 'array queue', size: 1024 }, () => {
    const neighbors = Array.from({ length: 1024 }, (_, i) => [i * 2 + 1, i * 2 + 2, (i * 7) & 1023].filter((n) => n < 1024));
    return () => {
      const seen = new Array(1024).fill(false);
      const queue = [0];
      seen[0] = true;
      let visited = 0;
      while (queue.length > 0) {
        visited++;
        for (const next of neighbors[queue.shift()]) {
          if (!seen[next]) {
            seen[next] = true;
            queue.push(next);
          }
        }
      }
      return visited;
    };
  });
  add({ method: 'deduplicate', variant: 'Set', size: 1000 }, () => {
    const a = makeArray('packed-smi', 1000, (i) => scrambled(i, 100));
    return () => [...new Set(a)].length;
  });
  add({ method: 'deduplicate', variant: 'filter indexOf', size: 1000 }, () => {
    const a = makeArray('packed-smi', 1000, (i) => scrambled(i, 100));
    return () => a.filter((x, i) => a.indexOf(x) === i).length;
  });
  add({ method: 'chunk', variant: 'slice windows', size: 1000 }, () => {
    const a = makeArray('packed-smi', 1000);
    return () => {
      const chunks = [];
      for (let i = 0; i < a.length; i += 10) chunks.push(a.slice(i, i + 10));
      return chunks.length;
    };
  });
  add({ method: 'zip', variant: 'two arrays', size: 1000 }, () => {
    const a = makeArray('packed-smi', 1000);
    const b = makeArray('packed-string', 1000);
    return () => a.map((x, i) => [x, b[i]]).length;
  });
  add({ method: 'transpose', kind: 'packed-smi', size: 64 }, () => {
    const grid = Array.from({ length: 64 }, () => makeArray('packed-smi', 64));
    return () => grid[0].map((_, column) => grid.map((row) => row[column])).length;
  });
  add({ method: 'prefix sum', kind: 'packed-double', size: 1000 }, () => {
    const a = makeArray('packed-double', 1000);
    return () => {
      const sums = [0];
      for (let i = 0; i < a.length; i++) sums.push(sums[i] + a[i]);
      return sums[a.length];
    };
  });
  add({ method: 'edit distance', size: 64 }, () => {
    const left = 'kitten sitting '.repeat(5).slice(0, 64);
    const right = 'sitting kitten '.repeat(5).slice(0, 64);
    return () => {
      const row = Array.from({ length: 65 }, (_, i) => i);
      for (let i = 1; i <= 64; i++) {
        let diagonal = row[0];
        row[0] = i;
        for (let j = 1; j <= 64; j++) {
          const above = row[j];
          row[j] = Math.min(above + 1, row[j - 1] + 1, diagonal + (left[i - 1] === right[j - 1] ? 0 : 1));
          diagonal = above;
        }
      }
      return row[64];
    };
  });
  add({ method: 'permutations', size: 6 }, () => {
    const permute = (items) =>
      items.length <= 1 ? [items] : items.flatMap((x, i) => permute(items.toSpliced(i, 1)).map((rest) => [x, ...rest]));
    return () => permute([1, 2, 3, 4, 5, 6]).length;
  });
});
