function serializePos(pos) {
  return `${pos.row},${pos.col}`;
}

function posEqual(a, b) {
  return a.row === b.row && a.col === b.col;
}

function manhattan(a, b) {
  return Math.abs(a.row - b.row) + Math.abs(a.col - b.col);
}

function withinBounds(pos, size = CONFIG.GRID_SIZE) {
  return pos.row >= 0 && pos.row < size && pos.col >= 0 && pos.col < size;
}

function cloneGrid(grid) {
  return grid.map((row) => row.slice());
}

function isPassable(type) {
  return type !== "wall" && type !== "roadblock";
}

function moveCost(type) {
  if (type === "slow") return CONFIG.ENERGY_MOVE_SLOW;
  if (type === "trafficjam") return CONFIG.ENERGY_MOVE_TRAFFICJAM;
  if (type === "start" || type === "goal") return 0;
  return CONFIG.ENERGY_MOVE_EMPTY;
}

function getNeighbors(pos, grid) {
  const deltas = [
    { row: -1, col: 0 },
    { row: 1, col: 0 },
    { row: 0, col: -1 },
    { row: 0, col: 1 }
  ];
  const neighbors = [];
  for (const delta of deltas) {
    const next = { row: pos.row + delta.row, col: pos.col + delta.col };
    if (!withinBounds(next, grid.length)) continue;
    const type = grid[next.row][next.col];
    if (!isPassable(type)) continue;
    neighbors.push({ pos: next, type });
  }
  return neighbors;
}

function bfsValidate(grid, start, goal) {
  const queue = [{ pos: start, path: [start] }];
  const visited = new Set([serializePos(start)]);
  while (queue.length > 0) {
    const current = queue.shift();
    if (posEqual(current.pos, goal)) {
      return current.path;
    }
    for (const neighbor of getNeighbors(current.pos, grid)) {
      const key = serializePos(neighbor.pos);
      if (visited.has(key)) continue;
      visited.add(key);
      queue.push({ pos: neighbor.pos, path: current.path.concat(neighbor.pos) });
    }
  }
  return null;
}

function generateGrid() {
  const size = CONFIG.GRID_SIZE;
  const start = { row: 1, col: 1 };
  const goal = { row: size - 2, col: size - 2 };
  const protectedCells = new Set([
    serializePos(start),
    serializePos(goal),
    serializePos({ row: size - 1, col: size - 1 }),
    serializePos({ row: start.row + 1, col: start.col }),
    serializePos({ row: start.row, col: start.col + 1 }),
    serializePos({ row: goal.row - 1, col: goal.col }),
    serializePos({ row: goal.row, col: goal.col - 1 })
  ]);

  for (let attempt = 0; attempt < 500; attempt += 1) {
    const grid = Array.from({ length: size }, () =>
      Array.from({ length: size }, () => "empty")
    );

    for (let row = 0; row < size; row += 1) {
      for (let col = 0; col < size; col += 1) {
        const key = `${row},${col}`;
        if (protectedCells.has(key)) continue;
        const roll = Math.random();
        if (roll < CONFIG.WALL_DENSITY) grid[row][col] = "wall";
        else if (roll < CONFIG.WALL_DENSITY + CONFIG.SLOW_DENSITY) grid[row][col] = "slow";
        else if (roll < CONFIG.WALL_DENSITY + CONFIG.SLOW_DENSITY + CONFIG.FAST_DENSITY) grid[row][col] = "fast";
      }
    }

    grid[start.row][start.col] = "start";
    grid[goal.row][goal.col] = "goal";
    grid[size - 1][size - 1] = "empty";

    if (bfsValidate(grid, start, goal)) {
      return grid;
    }
  }

  const fallback = Array.from({ length: size }, () => Array.from({ length: size }, () => "empty"));
  fallback[start.row][start.col] = "start";
  fallback[goal.row][goal.col] = "goal";
  return fallback;
}

if (typeof window !== "undefined") {
  Object.assign(window, {
    serializePos,
    posEqual,
    manhattan,
    withinBounds,
    cloneGrid,
    isPassable,
    moveCost,
    getNeighbors,
    bfsValidate,
    generateGrid
  });
}

if (typeof module !== "undefined") {
  module.exports = {
    serializePos,
    posEqual,
    manhattan,
    withinBounds,
    cloneGrid,
    isPassable,
    moveCost,
    getNeighbors,
    bfsValidate,
    generateGrid
  };
}
