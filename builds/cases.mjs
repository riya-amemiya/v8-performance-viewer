import { existsSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const at = (path) => fileURLToPath(new URL(path, import.meta.url));

export const caseNames = readdirSync(at('cases')).sort();
export const styleNames = readdirSync(at('styles')).sort();

export function sourceOf(name, language = 'js') {
  return at(language === 'js' ? `cases/${name}/index.js` : `styles/${name}/index.css`);
}

export function pageOf(name) {
  return at(`styles/${name}/page.js`);
}

export function entryOf(name) {
  const bundled = at(`cases/${name}/bundled.js`);
  return existsSync(bundled) ? bundled : sourceOf(name);
}

export function outputOf(name, pipeline, language = 'js') {
  return at(`out/${language}/${name}/${pipeline}.${language}`);
}

export const outputRoot = at('out');
