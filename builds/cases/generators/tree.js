export function buildTree(depth, value = 1) {
  return depth === 0 ? null : { value, left: buildTree(depth - 1, value * 2), right: buildTree(depth - 1, value * 2 + 1) };
}

export function* walk(node) {
  if (node === null) return;
  yield* walk(node.left);
  yield node.value;
  yield* walk(node.right);
}

export function* take(source, count) {
  let taken = 0;
  for (const value of source) {
    if (taken++ >= count) return;
    yield value;
  }
}
