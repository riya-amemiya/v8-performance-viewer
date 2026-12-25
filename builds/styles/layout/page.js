const block = (i) =>
  `<div class="${i % 2 === 0 ? 'block' : 'stack'}"><h2 class="${i % 5 === 0 ? 'plain' : 'm-0'}">Block ${i}</h2><p class="muted p-1">Text</p><ul class="rounded text-start"><li>One</li><li class="p-2">Two</li><li>Three</li></ul><a href="#">More</a></div>`;

export default () =>
  `<div class="page"><div class="aside">${Array.from({ length: 80 }, (_, i) => block(i)).join('')}</div><div class="main">${Array.from({ length: 220 }, (_, i) => block(i)).join('')}</div></div>`;
