import { schedule } from './scheduler.js';

const tasks = Array.from({ length: 500 }, (_, i) => ({ at: (i * 31) % 100, level: i % 4 }));

globalThis.run = () => schedule(tasks, 50);
