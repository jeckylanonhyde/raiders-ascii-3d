import { MESA } from './layouts.js';

const FIRST = 2; // columns inside the side walls
const LAST = 33;

const labels = new Map(); // 'column,row' -> mesa number
const groups = [];

for (let row = 0; row < MESA.length; row++) {
  for (let column = FIRST; column <= LAST; column++) {
    if (MESA[row][column] !== '#' || labels.has(`${column},${row}`)) continue;
    const tiles = [];
    const queue = [[column, row]];
    labels.set(`${column},${row}`, groups.length);
    while (queue.length) {
      const [c, r] = queue.pop();
      tiles.push([c, r]);
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          const key = `${c + dc},${r + dr}`;
          if (c + dc < FIRST || c + dc > LAST || labels.has(key)) continue;
          if (MESA[r + dr]?.[c + dc] !== '#') continue;
          labels.set(key, groups.length);
          queue.push([c + dc, r + dr]);
        }
      }
    }
    groups.push(tiles);
  }
}

/** The mesa number under a position, or -1 over empty air. */
export function mesaAt(x, z) {
  return labels.get(`${Math.floor(x)},${Math.floor(z)}`) ?? -1;
}

/** Each mesa as { tiles, x, z }, with x and z its middle. */
export const MESAS = groups.map((tiles) => ({
  tiles,
  x: tiles.reduce((sum, [c]) => sum + c + 0.5, 0) / tiles.length,
  z: tiles.reduce((sum, [, r]) => sum + r + 0.5, 0) / tiles.length,
}));

export const SAUCER = mesaAt(18, 24);

/** Mesas that can hide the Ark: free-standing, and not an entrance or exit. */
export const ARK_MESAS = MESAS.map((_, i) => i).filter((i) =>
  MESAS[i].tiles.every(([c, r]) => c > FIRST && c < LAST && r > 0 && r < MESA.length - 1)
);
