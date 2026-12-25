const card = (i) => `<article class="card${i % 7 === 0 ? ' selected' : ''}">
  <h3 class="card-title"><a href="#${i}">Card ${i}</a></h3>
  <div class="card-body"><p>Summary</p><ul><li>One</li><li>Two</li><li>Three</li></ul></div>
  <div class="card-actions"><button class="primary"><span>Open</span></button><button${i % 3 === 0 ? ' disabled' : ''}>Close</button></div>
</article>`;

export default () =>
  `<nav class="sidebar"><div class="group"><h2>Menu</h2>${'<a href="#">Link</a><button>Go</button>'.repeat(20)}</div></nav>${Array.from({ length: 300 }, (_, i) => card(i)).join('')}`;
