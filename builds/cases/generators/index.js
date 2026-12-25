import { buildTree, take, walk } from './tree.js';

const tree = buildTree(7);

globalThis.run = () => {
  let sum = 0;
  for (const value of take(walk(tree), 100)) sum += value;
  return sum;
};
