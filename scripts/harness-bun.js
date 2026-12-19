const { readFileSync } = require('node:fs');
const { join } = require('node:path');

const scriptArgs = process.argv.slice(2);
globalThis.arguments = scriptArgs[0] === '--' ? scriptArgs.slice(1) : scriptArgs;
globalThis.print = (...args) => console.log(...args);
globalThis.quit = (code) => process.exit(code ?? 0);
globalThis.version = () => `bun ${Bun.version}`;
globalThis.load = (file) => (0, eval)(readFileSync(file, 'utf8'));

require(join(__dirname, 'harness.js'));
