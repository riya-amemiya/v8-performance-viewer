const { readFileSync, readSync } = require('node:fs');
const { join } = require('node:path');
const vm = require('node:vm');

const scriptArgs = process.argv.slice(2);
globalThis.arguments = scriptArgs[0] === '--' ? scriptArgs.slice(1) : scriptArgs;
globalThis.print = (...args) => console.log(...args);
globalThis.quit = (code) => process.exit(code ?? 0);
globalThis.readline = () => readSync(0, Buffer.alloc(1));
if (typeof Bun === 'undefined') {
  globalThis.version = () => `node ${process.versions.node} (V8 ${process.versions.v8})`;
  globalThis.load = (file) => vm.runInThisContext(readFileSync(file, 'utf8'), { filename: file });
} else {
  globalThis.version = () => `bun ${Bun.version}`;
  globalThis.load = (file) => (0, eval)(readFileSync(file, 'utf8'));
}

require(join(__dirname, 'harness.js'));
