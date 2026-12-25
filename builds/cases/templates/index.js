import { html } from './html.js';

const products = Array.from({ length: 25 }, (_, i) => ({ sku: `SKU-${i}`, name: i % 3 === 0 ? `Nuts & <Bolts> ${i}` : `Product ${i}`, price: i * 1.5 }));

const row = ({ sku, name, price }) => html`<tr data-sku="${sku}"><td>${name}</td><td class="price">$${price.toFixed(2)}</td></tr>`;

const link = ({ sku, name }) => `/products/${sku.toLowerCase()}?name=${name}&ref=${sku}-list`;

globalThis.run = () => html`<table><tbody>${products.map(row)}</tbody></table>`.text.length + products.reduce((sum, product) => sum + link(product).length, 0);
