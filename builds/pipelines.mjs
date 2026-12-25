import { execFile } from 'node:child_process';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const run = promisify(execFile);
const externs = fileURLToPath(new URL('externs.js', import.meta.url));
const ES5_BROWSERS = 'ie 11';
const LEGACY_BROWSERS = { chrome: 80 << 16, safari: 13 << 16, firefox: 78 << 16 };

async function inTemporaryDirectory(action) {
  const directory = await mkdtemp(join(tmpdir(), 'builds-'));
  try {
    return await action(directory);
  } finally {
    await rm(directory, { recursive: true });
  }
}

async function rollup(entry) {
  const { rollup: open } = await import('rollup');
  const bundle = await open({ input: entry, onwarn: (warning) => Promise.reject(new Error(warning.message)) });
  const { output } = await bundle.generate({ format: 'es' });
  await bundle.close();
  return output[0].code;
}

async function vite(entry, minify) {
  const { build } = await import('vite');
  const { output } = await build({
    configFile: false,
    logLevel: 'silent',
    build: { write: false, minify, modulePreload: false, rolldownOptions: { input: entry } },
  });
  return output[0].code;
}

async function esbuild(entry, options) {
  const { build } = await import('esbuild');
  const { outputFiles } = await build({ entryPoints: [entry], bundle: true, write: false, format: 'esm', ...options });
  return outputFiles[0].text;
}

function packWith(load, options = {}) {
  return (entry, minimize) =>
    inTemporaryDirectory(async (directory) => {
      const compiler = (await load())({
        mode: 'production',
        context: join(entry, '..'),
        entry,
        performance: false,
        output: { path: directory, filename: 'main.js' },
        optimization: { minimize, ...options },
      });
      const stats = await promisify(compiler.run.bind(compiler))();
      if (stats.hasErrors()) throw new Error(stats.toString('errors-only'));
      await promisify(compiler.close.bind(compiler))();
      return readFile(join(directory, 'main.js'), 'utf8');
    });
}

const webpack = packWith(async () => (await import('webpack')).default);
const webpackSeparate = packWith(async () => (await import('webpack')).default, { concatenateModules: false });
const rspack = packWith(async () => (await import('@rspack/core')).rspack);

async function closure(code, level) {
  const { getNativeImagePath } = await import('google-closure-compiler/lib/utils.js');
  return inTemporaryDirectory(async (directory) => {
    const input = join(directory, 'input.js');
    await writeFile(input, code);
    const { stdout } = await run(getNativeImagePath(), [
      `--js=${input}`,
      `--externs=${externs}`,
      `--compilation_level=${level}`,
      '--language_in=UNSTABLE',
      '--language_out=ECMASCRIPT_NEXT',
      '--warning_level=QUIET',
    ]);
    return stdout;
  });
}

const NEEDS_ES_MODULES = ['commonjs'];
const NEEDS_FIXED_NAMES = ['constants', 'namespace', 'tokenizer'];
const NEEDS_PRIVATE_NAMES = ['entities'];

const afterRollup = (transform) => async (entry) => transform(await rollup(entry));

export const pipelines = [
  { id: 'rollup', label: 'Rollup', stage: 'bundle', tools: ['rollup'], unsupported: NEEDS_ES_MODULES, build: rollup },
  { id: 'vite', label: 'Vite', stage: 'bundle', tools: ['vite'], build: (entry) => vite(entry, false) },
  { id: 'esbuild', label: 'esbuild', stage: 'bundle', tools: ['esbuild'], build: (entry) => esbuild(entry, {}) },
  { id: 'rspack', label: 'Rspack', stage: 'bundle', tools: ['@rspack/core'], build: (entry) => rspack(entry, false) },
  { id: 'webpack', label: 'webpack', stage: 'bundle', tools: ['webpack'], build: (entry) => webpack(entry, false) },
  {
    id: 'webpack-separate',
    label: 'webpack, separate modules',
    stage: 'bundle',
    tools: ['webpack'],
    build: (entry) => webpackSeparate(entry, false),
  },
  { id: 'vite-min', label: 'Vite', stage: 'minify', tools: ['vite'], build: (entry) => vite(entry, 'oxc') },
  { id: 'esbuild-min', label: 'esbuild', stage: 'minify', tools: ['esbuild'], build: (entry) => esbuild(entry, { minify: true }) },
  {
    id: 'esbuild-names',
    label: 'esbuild, keepNames',
    stage: 'minify',
    tools: ['esbuild'],
    build: (entry) => esbuild(entry, { minify: true, keepNames: true }),
  },
  { id: 'rspack-min', label: 'Rspack', stage: 'minify', tools: ['@rspack/core'], build: (entry) => rspack(entry, true) },
  { id: 'webpack-min', label: 'webpack', stage: 'minify', tools: ['webpack'], build: (entry) => webpack(entry, true) },
  {
    id: 'rollup-terser',
    label: 'Rollup, Terser',
    stage: 'minify',
    tools: ['rollup', 'terser'],
    unsupported: NEEDS_ES_MODULES,
    build: afterRollup(async (code) => (await (await import('terser')).minify(code, { module: true })).code),
  },
  {
    id: 'rollup-uglify',
    label: 'Rollup, UglifyJS',
    stage: 'minify',
    tools: ['rollup', 'uglify-js'],
    unsupported: NEEDS_ES_MODULES,
    build: afterRollup(async (code) => {
      const result = (await import('uglify-js')).default.minify(code, { module: true });
      if (result.error) throw result.error;
      return result.code;
    }),
  },
  {
    id: 'rollup-swc',
    label: 'Rollup, SWC',
    stage: 'minify',
    tools: ['rollup', '@swc/core'],
    unsupported: NEEDS_ES_MODULES,
    build: afterRollup(async (code) => (await (await import('@swc/core')).minify(code, { module: true, compress: true, mangle: true })).code),
  },
  {
    id: 'closure-simple',
    label: 'Rollup, Closure simple',
    stage: 'minify',
    tools: ['rollup', 'google-closure-compiler'],
    unsupported: [...NEEDS_ES_MODULES, ...NEEDS_PRIVATE_NAMES],
    build: afterRollup((code) => closure(code, 'SIMPLE')),
  },
  {
    id: 'closure-advanced',
    label: 'Rollup, Closure advanced',
    stage: 'minify',
    tools: ['rollup', 'google-closure-compiler'],
    unsupported: [...NEEDS_ES_MODULES, ...NEEDS_PRIVATE_NAMES, ...NEEDS_FIXED_NAMES],
    build: afterRollup((code) => closure(code, 'ADVANCED')),
  },
  {
    id: 'typescript-es2015',
    label: 'Rollup, TypeScript to ES2015',
    stage: 'lower',
    tools: ['rollup', 'typescript'],
    unsupported: NEEDS_ES_MODULES,
    build: afterRollup((code) =>
      inTemporaryDirectory(async (directory) => {
        await writeFile(join(directory, 'input.js'), code);
        await run(process.execPath, [
          fileURLToPath(new URL('../bin/tsc', import.meta.resolve('typescript'))),
          ...['--allowJs', '--noCheck', '--ignoreConfig', '--target', 'es2015', '--module', 'esnext'],
          ...['--outDir', join(directory, 'out'), join(directory, 'input.js')],
        ]);
        return readFile(join(directory, 'out', 'input.js'), 'utf8');
      }),
    ),
  },
  {
    id: 'esbuild-es2015',
    label: 'esbuild to ES2015',
    stage: 'lower',
    tools: ['esbuild'],
    build: (entry) => esbuild(entry, { minify: true, target: 'es2015' }),
  },
  {
    id: 'babel-es5',
    label: 'Rollup, Babel to ES5',
    stage: 'lower',
    tools: ['rollup', '@babel/core', '@babel/preset-env'],
    unsupported: NEEDS_ES_MODULES,
    build: afterRollup(async (code) => {
      const { transformAsync } = await import('@babel/core');
      const { code: lowered } = await transformAsync(code, {
        configFile: false,
        babelrc: false,
        compact: false,
        presets: [[fileURLToPath(import.meta.resolve('@babel/preset-env')), { targets: ES5_BROWSERS, modules: false }]],
      });
      return lowered;
    }),
  },
  {
    id: 'swc-es5',
    label: 'Rollup, SWC to ES5',
    stage: 'lower',
    tools: ['rollup', '@swc/core'],
    unsupported: NEEDS_ES_MODULES,
    build: afterRollup(async (code) => {
      const { transform } = await import('@swc/core');
      return (await transform(code, { configFile: false, swcrc: false, jsc: { target: 'es5', externalHelpers: false } })).code;
    }),
  },
];

export function pipelinesFor(name) {
  return pipelines.filter(({ unsupported = [] }) => !unsupported.includes(name));
}

const sassWith = (style) => async (css) => (await import('sass')).compileString(css, { style }).css;
const less = async (css) => (await (await import('less')).default.render(css)).css;
const lightning = (targets) => async (css) =>
  (await import('lightningcss')).transform({ filename: 'index.css', code: Buffer.from(css), minify: true, targets }).code.toString();
const cssnano = async (css) => {
  const [{ default: postcss }, { default: preset }] = await Promise.all([import('postcss'), import('cssnano')]);
  return (await postcss([preset()]).process(css, { from: undefined })).css;
};
const chain = (...steps) => (css) => steps.reduce(async (current, step) => step(await current), css);

export const stylePipelines = [
  { id: 'sass', label: 'Sass', stage: 'compile', tools: ['sass'], build: sassWith('expanded') },
  { id: 'less', label: 'Less', stage: 'compile', tools: ['less'], build: less },
  { id: 'sass-compressed', label: 'Sass, compressed', stage: 'minify', tools: ['sass'], build: sassWith('compressed') },
  { id: 'cssnano', label: 'cssnano', stage: 'minify', tools: ['postcss', 'cssnano'], build: cssnano },
  { id: 'lightningcss', label: 'Lightning CSS', stage: 'minify', tools: ['lightningcss'], build: lightning(undefined) },
  {
    id: 'esbuild',
    label: 'esbuild',
    stage: 'minify',
    tools: ['esbuild'],
    build: async (css) => (await (await import('esbuild')).transform(css, { loader: 'css', minify: true })).code,
  },
  { id: 'sass-cssnano', label: 'Sass, cssnano', stage: 'minify', tools: ['sass', 'postcss', 'cssnano'], build: chain(sassWith('expanded'), cssnano) },
  {
    id: 'sass-lightningcss',
    label: 'Sass, Lightning CSS',
    stage: 'minify',
    tools: ['sass', 'lightningcss'],
    build: chain(sassWith('expanded'), lightning(undefined)),
  },
  { id: 'less-cssnano', label: 'Less, cssnano', stage: 'minify', tools: ['less', 'postcss', 'cssnano'], build: chain(less, cssnano) },
  {
    id: 'lightningcss-legacy',
    label: 'Lightning CSS to Chrome 80',
    stage: 'lower',
    tools: ['lightningcss'],
    build: lightning(LEGACY_BROWSERS),
  },
];
