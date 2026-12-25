defineSuite({ category: 'language', group: 'language', title: 'Functions, control flow, numbers' }, (add) => {
  add({ method: 'idle', variant: 'process baseline' }, () => () => 0);
  add({ method: 'recursion', variant: 'fibonacci', size: 20 }, () => {
    const fibonacci = (n) => (n < 2 ? n : fibonacci(n - 1) + fibonacci(n - 2));
    return () => fibonacci(20);
  });
  add({ method: 'closure', variant: 'create and call', size: 1000 }, () => () => {
    let sum = 0;
    for (let i = 0; i < 1000; i++) sum += ((offset) => () => offset + i)(1)();
    return sum;
  });
  add({ method: 'generator', variant: 'yield', size: 1000, issues: ['RIY-453'] }, () => {
    const count = function* () {
      for (let i = 0; i < 1000; i++) yield i;
    };
    return () => {
      let sum = 0;
      for (const x of count()) sum += x;
      return sum;
    };
  });
  add({ method: 'try catch', variant: 'throw', size: 100 }, () => () => {
    let caught = 0;
    for (let i = 0; i < 100; i++) {
      try {
        throw i;
      } catch {
        caught++;
      }
    }
    return caught;
  });
  add({ method: 'new Error', variant: 'with stack' }, () => () => new Error('failed').stack.length);
  add({ method: 'bind', variant: 'call bound' }, () => {
    const bound = function (x) {
      return this.offset + x;
    }.bind({ offset: 2 });
    return () => bound(3);
  });
  add({ method: 'switch', variant: 'strings', size: 100 }, () => {
    const inputs = ['alpha', 'beta', 'gamma', 'delta', 'other'];
    return () => {
      let sum = 0;
      for (let i = 0; i < 100; i++) {
        switch (inputs[i % 5]) {
          case 'alpha':
            sum += 1;
            break;
          case 'beta':
            sum += 2;
            break;
          case 'gamma':
            sum += 3;
            break;
          case 'delta':
            sum += 4;
            break;
          default:
            sum += 5;
        }
      }
      return sum;
    };
  });
  add({ method: 'integer math', size: 1000 }, () => () => {
    let state = 1;
    for (let i = 0; i < 1000; i++) state = (Math.imul(state, 1103515245) + 12345) >>> 0;
    return state;
  });
  add({ method: 'float math', variant: 'sin sqrt', size: 1000 }, () => () => {
    let sum = 0;
    for (let i = 0; i < 1000; i++) sum += Math.sin(i) * Math.sqrt(i);
    return sum;
  });
  add({ method: 'BigInt', variant: 'factorial', size: 100 }, () => () => {
    let product = 1n;
    for (let i = 1n; i <= 100n; i++) product *= i;
    return product > 0n;
  });
  add({ method: 'Number toString' }, () => () => (12345.678).toString().length + (255).toString(16).length);
  add({ method: 'parseInt' }, () => () => parseInt('12345', 10));
  add({ method: 'parseFloat' }, () => () => parseFloat('12345.678'));
  add({ method: 'Date', variant: 'construct and toISOString' }, () => () => new Date(1700000000000).toISOString().length);
  add({ method: 'Date.parse' }, () => () => Date.parse('2026-01-02T03:04:05.678Z'));
  add({ method: 'Intl.NumberFormat', variant: 'format' }, () => {
    const formatter = new Intl.NumberFormat('en-US');
    return () => formatter.format(1234567.89).length;
  });
});
