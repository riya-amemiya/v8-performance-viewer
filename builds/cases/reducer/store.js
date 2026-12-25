export const initialState = { items: [], filter: 'all', totals: { count: 0, done: 0 }, user: { name: 'guest', theme: 'light' } };

export function reducer(state = initialState, { type, ...payload }) {
  switch (type) {
    case 'add':
      return { ...state, items: [...state.items, { id: payload.id, title: payload.title, done: false }], totals: { ...state.totals, count: state.totals.count + 1 } };
    case 'toggle':
      return { ...state, items: state.items.map((item) => (item.id === payload.id ? { ...item, done: !item.done } : item)) };
    case 'theme':
      return { ...state, user: { ...state.user, theme: payload.theme } };
    default:
      return state;
  }
}

export function selectVisible({ items, filter }) {
  return filter === 'all' ? items : items.filter(({ done }) => done === (filter === 'done'));
}
