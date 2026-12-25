import { Tokenizer, TokenType } from './tokenizer.js';

const source = `
function area(width, height) {
  const scale = 1.25;
  if (width > 100) { return width * height * scale; } else { return width * height + 42; }
}
const label = 'total area'; let result = area(120, 80) - area(7, 3);
`.repeat(4);

globalThis.run = () => {
  const tokenizer = new Tokenizer(source);
  const counts = { number: 0, name: 0, keyword: 0, string: 0, operator: 0 };
  for (let token = tokenizer.next(); token.type !== TokenType.end; token = tokenizer.next()) {
    counts[token.type]++;
  }
  return `${counts.number} ${counts.name} ${counts.keyword} ${counts.string} ${counts.operator}`;
};
