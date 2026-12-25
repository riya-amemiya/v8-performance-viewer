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
  add({ method: 'merge sort', kind: 'packed-smi', size: 1000 }, () => {
    const source = makeArray('packed-smi', 1000, (i) => scrambled(i, 1000));
    const sort = (a) => {
      if (a.length < 2) return a;
      const middle = a.length >> 1;
      const left = sort(a.slice(0, middle));
      const right = sort(a.slice(middle));
      const merged = [];
      let i = 0;
      let j = 0;
      while (i < left.length && j < right.length) merged.push(left[i] <= right[j] ? left[i++] : right[j++]);
      while (i < left.length) merged.push(left[i++]);
      while (j < right.length) merged.push(right[j++]);
      return merged;
    };
    return () => sort(source)[0];
  });
  add({ method: 'insertion sort', kind: 'packed-smi', size: 100 }, () => {
    const source = makeArray('packed-smi', 100, (i) => scrambled(i, 100));
    return () => {
      const a = source.slice();
      for (let i = 1; i < a.length; i++) {
        const value = a[i];
        let j = i - 1;
        while (j >= 0 && a[j] > value) {
          a[j + 1] = a[j];
          j--;
        }
        a[j + 1] = value;
      }
      return a[0];
    };
  });
  add({ method: 'radix sort', kind: 'packed-smi', size: 1000 }, () => {
    const source = makeArray('packed-smi', 1000, (i) => scrambled(i, 1 << 16));
    const pass = (a, shift) => {
      const buckets = Array.from({ length: 256 }, () => []);
      for (let i = 0; i < a.length; i++) buckets[(a[i] >> shift) & 255].push(a[i]);
      return buckets.flat();
    };
    return () => pass(pass(source, 0), 8)[0];
  });
  add({ method: 'matrix multiply', kind: 'packed-double', variant: 'flat arrays', size: 32 }, () => {
    const left = makeArray('packed-double', 1024);
    const right = makeArray('packed-double', 1024);
    return () => {
      const product = [];
      for (let i = 0; i < 32; i++) {
        for (let j = 0; j < 32; j++) {
          let sum = 0;
          for (let k = 0; k < 32; k++) sum += left[i * 32 + k] * right[k * 32 + j];
          product.push(sum);
        }
      }
      return product.length;
    };
  });
  add({ method: 'breadth-first search', variant: 'index into queue', size: 1024 }, () => {
    const neighbors = Array.from({ length: 1024 }, (_, i) => [i * 2 + 1, i * 2 + 2, (i * 7) & 1023].filter((n) => n < 1024));
    return () => {
      const seen = new Array(1024).fill(false);
      const queue = [0];
      seen[0] = true;
      for (let head = 0; head < queue.length; head++) {
        for (const next of neighbors[queue[head]]) {
          if (!seen[next]) {
            seen[next] = true;
            queue.push(next);
          }
        }
      }
      return queue.length;
    };
  });
  add({ method: 'topological sort', size: 1000 }, () => {
    const edges = Array.from({ length: 1000 }, (_, i) => [i + 1, i + 7, i + 31].filter((n) => n < 1000));
    return () => {
      const incoming = new Array(1000).fill(0);
      for (const targets of edges) for (const target of targets) incoming[target]++;
      const order = [];
      for (let i = 0; i < incoming.length; i++) if (incoming[i] === 0) order.push(i);
      for (let head = 0; head < order.length; head++) {
        for (const target of edges[order[head]]) if (--incoming[target] === 0) order.push(target);
      }
      return order.length;
    };
  });
  add({ method: 'union find', size: 1000 }, () => () => {
    const parents = Array.from({ length: 1000 }, (_, i) => i);
    const find = (i) => {
      let root = i;
      while (parents[root] !== root) {
        parents[root] = parents[parents[root]];
        root = parents[root];
      }
      return root;
    };
    let groups = 1000;
    for (let i = 0; i < 1000; i++) {
      const a = find(i);
      const b = find(scrambled(i, 1000));
      if (a !== b) {
        parents[a] = b;
        groups--;
      }
    }
    return groups;
  });
  add({ method: 'knapsack', kind: 'packed-smi', size: 1000 }, () => {
    const weights = Array.from({ length: 20 }, (_, i) => 10 + scrambled(i, 50));
    const worths = Array.from({ length: 20 }, (_, i) => 1 + scrambled(i + 20, 100));
    return () => {
      const best = new Array(1001).fill(0);
      for (let i = 0; i < weights.length; i++) {
        for (let room = 1000; room >= weights[i]; room--) best[room] = Math.max(best[room], best[room - weights[i]] + worths[i]);
      }
      return best[1000];
    };
  });
  add({ method: 'longest increasing subsequence', kind: 'packed-smi', size: 1000 }, () => {
    const a = makeArray('packed-smi', 1000, (i) => scrambled(i, 1000));
    return () => {
      const tails = [];
      for (let i = 0; i < a.length; i++) {
        let low = 0;
        let high = tails.length;
        while (low < high) {
          const middle = (low + high) >>> 1;
          if (tails[middle] < a[i]) low = middle + 1;
          else high = middle;
        }
        tails[low] = a[i];
      }
      return tails.length;
    };
  });
  add({ method: 'sliding window maximum', kind: 'packed-smi', size: 1000 }, () => {
    const a = makeArray('packed-smi', 1000, (i) => scrambled(i, 1000));
    return () => {
      const window = [];
      const maxima = [];
      for (let i = 0; i < a.length; i++) {
        while (window.length > 0 && a[window[window.length - 1]] <= a[i]) window.pop();
        window.push(i);
        if (window[0] <= i - 16) window.shift();
        if (i >= 15) maxima.push(a[window[0]]);
      }
      return maxima.length;
    };
  });
  add({ method: 'game of life', kind: 'packed-smi', size: 32 }, () => {
    const start = Array.from({ length: 32 }, (_, i) => Array.from({ length: 32 }, (_, j) => (scrambled(i * 32 + j, 3) === 0 ? 1 : 0)));
    return () =>
      start.map((row, i) =>
        row.map((alive, j) => {
          let neighbors = -alive;
          for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) neighbors += start[(i + y) & 31][(j + x) & 31];
          return neighbors === 3 || (neighbors === 2 && alive === 1) ? 1 : 0;
        }),
      ).length;
  });
  add({ method: 'flood fill', kind: 'packed-smi', variant: 'stack', size: 64 }, () => {
    const start = Array.from({ length: 64 }, () => new Array(64).fill(0));
    return () => {
      const grid = start.map((row) => row.slice());
      const stack = [[0, 0]];
      let filled = 0;
      while (stack.length > 0) {
        const [i, j] = stack.pop();
        if (grid[i]?.[j] !== 0) continue;
        grid[i][j] = 1;
        filled++;
        stack.push([i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]);
      }
      return filled;
    };
  });
  add({ method: 'n queens', size: 6 }, () => {
    const place = (columns) =>
      columns.length === 6
        ? 1
        : [0, 1, 2, 3, 4, 5]
            .filter((column) => columns.every((other, i) => other !== column && Math.abs(other - column) !== columns.length - i))
            .reduce((count, column) => count + place([...columns, column]), 0);
    return () => place([]);
  });
  add({ method: 'convolution', kind: 'packed-double', size: 1000 }, () => {
    const signal = makeArray('packed-double', 1000);
    const weights = [0.1, 0.2, 0.4, 0.2, 0.1];
    return () => {
      const output = [];
      for (let i = 0; i + weights.length <= signal.length; i++) {
        let sum = 0;
        for (let j = 0; j < weights.length; j++) sum += signal[i + j] * weights[j];
        output.push(sum);
      }
      return output.length;
    };
  });
  add({ method: 'shuffle', kind: 'packed-smi', variant: 'Fisher-Yates', size: 1000 }, () => {
    const a = makeArray('packed-smi', 1000);
    return () => {
      for (let i = a.length - 1; i > 0; i--) {
        const j = scrambled(i, i + 1);
        const swapped = a[i];
        a[i] = a[j];
        a[j] = swapped;
      }
      return a.length;
    };
  });
  add({ method: 'partition', kind: 'packed-smi', variant: 'two arrays', size: 1000 }, () => {
    const a = makeArray('packed-smi', 1000);
    return () => {
      const even = [];
      const odd = [];
      for (const x of a) (x % 2 === 0 ? even : odd).push(x);
      return even.length - odd.length;
    };
  });
  add({ method: 'rotate', kind: 'packed-smi', variant: 'slice and concat', size: 1000 }, () => {
    const a = makeArray('packed-smi', 1000);
    return () => a.slice(100).concat(a.slice(0, 100)).length;
  });
  add({ method: 'rotate', kind: 'packed-smi', variant: 'three reversals', size: 1000 }, () => {
    const a = makeArray('packed-smi', 1000);
    const reverse = (from, to) => {
      for (let i = from, j = to - 1; i < j; i++, j--) {
        const swapped = a[i];
        a[i] = a[j];
        a[j] = swapped;
      }
    };
    return () => {
      reverse(0, 100);
      reverse(100, a.length);
      reverse(0, a.length);
      return a[0];
    };
  });
  add({ method: 'run-length encode', kind: 'packed-smi', size: 1000 }, () => {
    const a = makeArray('packed-smi', 1000, (i) => (i / 5) | 0);
    return () => {
      const runs = [];
      for (const x of a) {
        const last = runs.at(-1);
        if (last !== undefined && last[0] === x) last[1]++;
        else runs.push([x, 1]);
      }
      return runs.length;
    };
  });
});
