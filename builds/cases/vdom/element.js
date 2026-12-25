export const Fragment = Symbol('Fragment');

export function h(type, props, ...children) {
  return { type, props: props ?? {}, key: props?.key, children: children.flat() };
}

export function Badge({ count, tone = 'neutral' }) {
  return h('span', { className: `badge badge-${tone}`, title: undefined }, count);
}

export function Row({ item, selected }) {
  return h(
    'li',
    { key: item.id, className: selected ? 'row selected' : 'row', hidden: item.hidden, 'data-id': item.id },
    h('strong', null, item.name),
    item.count > 0 && h(Badge, { count: item.count, tone: item.count > 5 ? 'hot' : undefined }),
    h(Fragment, null, item.tags.map((tag) => h('em', null, tag))),
  );
}
