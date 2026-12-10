const STEPS = [[1, 0], [-1, 0], [0, 1], [0, -1]];

/** Shuffles in place. */
function shuffle(list, random) {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

/**
 * Carves a maze in which every room can be reached from every other.
 * Rooms sit on odd tiles, so `rooms` per side gives 2 * rooms + 1 tiles per side.
 * @returns {{ size, start: [column, row], rooms: [column, row][], isWall(column, row) }}
 */
export function generateMaze(rooms, random = Math.random) {
  const size = rooms * 2 + 1;
  const open = new Set();
  const key = (column, row) => row * size + column;
  const isWall = (column, row) =>
    column < 0 || row < 0 || column >= size || row >= size || !open.has(key(column, row));

  const start = [1, 1];
  const visited = [start];
  const path = [start];
  open.add(key(...start));
  while (path.length > 0) {
    const [column, row] = path.at(-1);
    const unvisited = STEPS.filter(([dx, dz]) => {
      const c = column + dx * 2;
      const r = row + dz * 2;
      return c > 0 && r > 0 && c < size && r < size && isWall(c, r);
    });
    if (unvisited.length === 0) {
      path.pop();
      continue;
    }
    const [dx, dz] = unvisited[Math.floor(random() * unvisited.length)];
    const next = [column + dx * 2, row + dz * 2];
    open.add(key(column + dx, row + dz));
    open.add(key(...next));
    visited.push(next);
    path.push(next);
  }
  return { size, start, rooms: visited, isWall };
}

/** Directions, as [dx, dz], that lead out of a tile. */
export function exits(maze, [column, row]) {
  return STEPS.filter(([dx, dz]) => !maze.isWall(column + dx, row + dz));
}

/** Picks distinct rooms for items, dead ends first, never the start. */
export function chooseItemRooms(maze, count, random = Math.random) {
  const candidates = maze.rooms.filter(
    ([c, r]) => c !== maze.start[0] || r !== maze.start[1]
  );
  const isDeadEnd = (room) => exits(maze, room).length === 1;
  return [
    ...shuffle(candidates.filter(isDeadEnd), random),
    ...shuffle(candidates.filter((room) => !isDeadEnd(room)), random),
  ].slice(0, count);
}
