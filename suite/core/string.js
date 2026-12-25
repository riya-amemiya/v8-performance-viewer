defineSuite({ category: 'string', group: 'methods', title: 'Strings and regular expressions' }, (add) => {
  const words = Array.from({ length: 200 }, (_, i) => `word${scrambled(i, 1000)}`);
  const text = words.join(' ');
  const unicode = '日本語のテキスト🍣'.repeat(50);

  add({ method: 'concatenate', variant: 'loop', size: 1000 }, () => () => {
    let result = '';
    for (let i = 0; i < 1000; i++) result += 'ab';
    return result.charCodeAt(500);
  });
  add({ method: 'template literal' }, () => {
    const user = { name: 'Ada', age: 36 };
    return () => `${user.name} is ${user.age} years old`.length;
  });
  add({ method: 'split', variant: 'space' }, () => () => text.split(' ').length);
  add({ method: 'split', variant: 'characters', issues: ['RIY-374'] }, () => () => text.split('').length);
  add({ method: 'indexOf', variant: 'miss' }, () => () => text.indexOf('missing'));
  add({ method: 'includes', variant: 'last word' }, () => () => text.includes(words.at(-1)));
  add({ method: 'replaceAll', variant: 'string' }, () => () => text.replaceAll('word', 'term').length);
  add({ method: 'replace', variant: 'global regexp' }, () => () => text.replace(/\d+/g, '#').length);
  add({ method: 'replace', variant: 'callback' }, () => () => text.replace(/\d+/g, (digits) => digits + 1).length);
  add({ method: 'match', variant: 'global regexp' }, () => () => text.match(/word\d/g).length);
  add({ method: 'matchAll', variant: 'named groups' }, () => () => [...text.matchAll(/word(?<digits>\d+)/g)].length);
  add({ method: 'regexp test', variant: 'alternation' }, () => () => /alpha|beta|gamma/.test(text));
  add({ method: 'slice', variant: 'windows' }, () => () => {
    let total = 0;
    for (let i = 0; i < 100; i++) total += text.slice(i, i + 20).length;
    return total;
  });
  add({ method: 'charCodeAt', variant: 'loop' }, () => () => {
    let hash = 0;
    for (let i = 0; i < text.length; i++) hash = (hash * 31 + text.charCodeAt(i)) | 0;
    return hash;
  });
  add({ method: 'for of', variant: 'two-byte', issues: ['RIY-453'] }, () => () => {
    let count = 0;
    for (const character of unicode) if (character !== ' ') count++;
    return count;
  });
  add({ method: 'toUpperCase' }, () => () => text.toUpperCase().length);
  add({ method: 'trim' }, () => {
    const padded = `   ${text}   `;
    return () => padded.trim().length;
  });
  add({ method: 'padStart' }, () => () => '42'.padStart(20, '0').length);
  add({ method: 'normalize', variant: 'two-byte' }, () => () => unicode.normalize('NFKC').length);
  add({ method: 'encodeURIComponent', variant: 'two-byte' }, () => () => encodeURIComponent('日本語のテキスト'.repeat(20)).length);
  add({ method: 'localeCompare' }, () => () => words[0].localeCompare(words[1]));
});
