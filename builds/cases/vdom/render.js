import { Fragment } from './element.js';

const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };

function escape(text) {
  return /[&<>"]/.test(text) ? text.replace(/[&<>"]/g, (character) => ESCAPES[character]) : text;
}

function attributes(props) {
  let output = '';
  for (const name of Object.keys(props)) {
    const value = props[name];
    if (name === 'key' || typeof value === 'undefined' || value === null || value === false) continue;
    output += value === true ? ` ${name}` : ` ${name === 'className' ? 'class' : name}="${escape(String(value))}"`;
  }
  return output;
}

export function render(node) {
  if (typeof node === 'undefined' || node === null || typeof node === 'boolean') return '';
  if (typeof node === 'string' || typeof node === 'number') return escape(String(node));
  if (typeof node.type === 'function') return render(node.type({ ...node.props, children: node.children }));
  const content = node.children.map(render).join('');
  return node.type === Fragment ? content : `<${node.type}${attributes(node.props)}>${content}</${node.type}>`;
}
