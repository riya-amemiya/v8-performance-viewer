import { multiply, norm, SIZE } from './matrix.js';

const a = Float64Array.from({ length: SIZE * SIZE }, (_, i) => (i % 13) * 0.25);
const b = Float64Array.from({ length: SIZE * SIZE }, (_, i) => (i % 7) * 0.5);
const out = new Float64Array(SIZE * SIZE);

globalThis.run = () => norm(multiply(a, b, out));
