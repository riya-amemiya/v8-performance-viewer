// Bun 上で scripts/harness.js を動かすための d8 互換シム。
//
// Usage:
//   bun scripts/harness-bun.js -- <bench-file.js>
//
// harness.js が前提とする d8 シェルのグローバル (print / load / quit /
// version / arguments) を定義してから harness.js を読み込む。

const { readFileSync } = require('node:fs');
const { join } = require('node:path');

// bun は `--` を消費して process.argv に残さないことがあるため、両方に対応する。
const scriptArgs = process.argv.slice(2);
globalThis.arguments = scriptArgs[0] === '--' ? scriptArgs.slice(1) : scriptArgs;
globalThis.print = (...args) => console.log(...args);
globalThis.quit = (code) => process.exit(code ?? 0);
globalThis.version = () => `bun ${Bun.version}`;
// d8 の load() と同じくグローバルスコープで評価し、bench の function 宣言を
// globalThis に生やす (間接 eval は sloppy なグローバルコードとして走る)。
globalThis.load = (file) => (0, eval)(readFileSync(file, 'utf8'));

require(join(__dirname, 'harness.js'));
