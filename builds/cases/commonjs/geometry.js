export function distance(ax, ay, bx, by) {
  return Math.sqrt((ax - bx) ** 2 + (ay - by) ** 2);
}

export function inside(x, y, size) {
  return x >= 0 && y >= 0 && x < size && y < size;
}

export const ORIGIN = { x: 0, y: 0 };
