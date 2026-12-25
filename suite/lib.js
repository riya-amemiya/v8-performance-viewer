globalThis.suiteCases = [];

globalThis.ELEMENT_KINDS = ['packed-smi', 'packed-double', 'packed-object', 'packed-string', 'holey-smi', 'holey-double', 'holey-object'];

function suiteCase(name) {
  return globalThis.suiteCases.find((entry) => entry.name === name);
}

function defineSuite({ category, group, title }, register) {
  register(({ method, kind, variant, size, issues = [], d8Flags = [], async = false, requires }, create) => {
    const details = [kind, variant, size === undefined ? undefined : `n${size}`].filter((part) => part !== undefined);
    const slug = method
      .replace(/([a-z])([A-Z])/g, '$1-$2')
      .replace(/[^A-Za-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .toLowerCase();
    globalThis.suiteCases.push({
      name: [category, group, slug, ...details].join('-').replace(/ /g, '-'),
      category,
      group: `${category}-${group}`,
      title,
      method,
      kind,
      variant,
      size,
      label: [method, ...details, ...issues].join(' '),
      issues,
      d8Flags,
      async,
      requires,
      create,
    });
  });
}

function elementOf(kind, i) {
  switch (kind.slice(kind.indexOf('-') + 1)) {
    case 'double':
      return i + 0.5;
    case 'object':
      return { id: i };
    case 'string':
      return `key${i}`;
    default:
      return i;
  }
}

function makeArray(kind, length, valueAt = (i) => elementOf(kind, i)) {
  const array = [];
  for (let i = 0; i < length; i++) array.push(valueAt(i));
  if (kind.startsWith('holey')) delete array[1];
  if (kind.startsWith('dictionary')) {
    Object.defineProperty(array, 0, { value: array[0], writable: false, enumerable: true, configurable: true });
  }
  return array;
}

function absentFrom(kind) {
  switch (kind.slice(kind.indexOf('-') + 1)) {
    case 'double':
      return -0.5;
    case 'object':
      return { id: -1 };
    case 'string':
      return 'missing';
    default:
      return -1;
  }
}

function mapperFor(kind) {
  switch (kind.slice(kind.indexOf('-') + 1)) {
    case 'double':
      return (x) => x * 1.5;
    case 'object':
      return (x) => x.id;
    case 'string':
      return (x) => x.length;
    default:
      return (x) => x + 1;
  }
}

function numberFrom(kind) {
  switch (kind.slice(kind.indexOf('-') + 1)) {
    case 'object':
      return (x) => x.id;
    case 'string':
      return (x) => x.length;
    default:
      return (x) => x;
  }
}

function scrambled(i, modulus) {
  return (Math.imul(i + 1, 2654435761) >>> 0) % modulus;
}
