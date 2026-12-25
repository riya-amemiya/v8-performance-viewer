'use strict';

Object.defineProperty(exports, '__esModule', { value: true });

exports.distance = function distance(ax, ay, bx, by) {
  return Math.sqrt((ax - bx) ** 2 + (ay - by) ** 2);
};

exports.inside = function inside(x, y, size) {
  return x >= 0 && y >= 0 && x < size && y < size;
};

exports.ORIGIN = { x: 0, y: 0 };
