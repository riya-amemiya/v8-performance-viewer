import { CODE, isDigit, isIdentifierStart, isWhitespace } from './chars.js';

export const TokenType = Object.freeze({ number: 'number', name: 'name', keyword: 'keyword', string: 'string', operator: 'operator', end: 'end' });

const KEYWORDS = new Set(['const', 'let', 'if', 'else', 'return', 'function']);

export class Tokenizer {
  constructor(source) {
    this.source = source;
    this.position = 0;
  }

  readWhile(predicate) {
    const start = this.position;
    while (this.position < this.source.length && predicate(this.source.charCodeAt(this.position))) {
      this.position++;
    }
    return this.source.slice(start, this.position);
  }

  next() {
    this.readWhile(isWhitespace);
    if (this.position >= this.source.length) {
      return { type: TokenType.end, value: undefined };
    }
    const code = this.source.charCodeAt(this.position);
    if (isDigit(code)) {
      return { type: TokenType.number, value: Number(this.readWhile((c) => isDigit(c) || c === CODE.dot)) };
    }
    if (isIdentifierStart(code)) {
      const value = this.readWhile((c) => isIdentifierStart(c) || isDigit(c));
      return { type: KEYWORDS.has(value) ? TokenType.keyword : TokenType.name, value };
    }
    if (code === CODE.quote) {
      this.position++;
      const value = this.readWhile((c) => c !== CODE.quote);
      this.position++;
      return { type: TokenType.string, value };
    }
    this.position++;
    return { type: TokenType.operator, value: this.source[this.position - 1] };
  }
}
