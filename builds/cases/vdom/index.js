import { h, Row } from './element.js';
import { render } from './render.js';

const items = Array.from({ length: 30 }, (_, i) => ({
  id: i,
  name: i % 5 === 0 ? `Tom & Jerry ${i}` : `Item ${i}`,
  count: i % 9,
  hidden: i % 11 === 0,
  tags: ['new', 'sale', 'blue'].slice(0, i % 4),
}));

globalThis.run = () => render(h('ul', { id: 'list' }, items.map((item) => h(Row, { item, selected: item.id === 3 })))).length;
