export const SIZE = 16;

export function at(matrix, row, column) {
  return matrix[row * SIZE + column];
}

export function multiply(a, b, out) {
  for (let row = 0; row < SIZE; row++) {
    for (let column = 0; column < SIZE; column++) {
      let sum = 0;
      for (let k = 0; k < SIZE; k++) sum += at(a, row, k) * at(b, k, column);
      out[row * SIZE + column] = sum;
    }
  }
  return out;
}

export function norm(matrix) {
  let largest = -Infinity;
  let total = 0;
  for (let i = 0; i < matrix.length; i++) {
    total += matrix[i] ** 2;
    if (matrix[i] > largest) largest = matrix[i];
  }
  return Math.sqrt(total) + largest / 1000000;
}
