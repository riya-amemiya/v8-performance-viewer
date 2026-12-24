export function arg(name, fallback) {
  const index = process.argv.indexOf(name);
  if (index !== -1 && index + 1 < process.argv.length) {
    return process.argv[index + 1];
  }
  if (fallback === undefined) {
    throw new Error(`missing required argument ${name}`);
  }
  return fallback;
}
