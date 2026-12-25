const panel = (i) =>
  `<section class="panel"><h3 class="title">Panel ${i}</h3><p class="value">${i * 3}</p><span class="badge">new</span><div class="meter"></div></section>`;

export default () => ['', 'dark'].map((theme) => `<div class="${theme}">${Array.from({ length: 250 }, (_, i) => panel(i)).join('')}</div>`).join('');
