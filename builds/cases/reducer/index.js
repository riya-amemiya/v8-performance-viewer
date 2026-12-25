import { reducer, selectVisible } from './store.js';

const actions = Array.from({ length: 40 }, (_, i) => {
  if (i % 4 === 3) return { type: 'theme', theme: i % 8 === 3 ? 'dark' : 'light' };
  return i % 4 === 2 ? { type: 'toggle', id: i - 2 } : { type: 'add', id: i, title: `Item ${i}` };
});

globalThis.run = () => {
  const state = actions.reduce((current, action) => reducer(current, action), undefined);
  return selectVisible({ ...state, filter: 'done' }).length * 100 + state.items.length + state.user.theme.length;
};
