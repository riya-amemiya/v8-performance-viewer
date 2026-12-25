const PATTERN = /[&<>"']/g;
const ENTITIES = new Map([['&', '&amp;'], ['<', '&lt;'], ['>', '&gt;'], ['"', '&quot;'], ["'", '&#39;']]);

class Safe {
  constructor(text) {
    this.text = text;
  }

  toString() {
    return this.text;
  }
}

function stringify(value) {
  if (Array.isArray(value)) return value.map(stringify).join('');
  return value instanceof Safe ? value.text : String(value).replace(PATTERN, (character) => ENTITIES.get(character));
}

export function html(strings, ...values) {
  return new Safe(strings.reduce((output, part, i) => output + stringify(values[i - 1]) + part));
}
