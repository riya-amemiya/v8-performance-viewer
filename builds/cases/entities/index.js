import { Mover, Particle } from './entity.js';

globalThis.run = () => {
  const entities = [];
  for (let i = 0; i < 60; i++) {
    entities.push(i % 2 === 0 ? new Mover(i, i) : new Particle(i, -i));
  }
  for (let frame = 0; frame < 30; frame++) {
    for (let i = 0; i < entities.length; i++) entities[i].update(2);
  }
  return entities.reduce((sum, { x, y, bounces, alive }) => sum + x + y + bounces + (alive ? 1 : 0), 0);
};
