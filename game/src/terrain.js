// Battle maps: three hand-built drowned-causeway layouts, varied per mission.
// Legend: . causeway  = old road  ~ deep water  r reeds  ^ high ground
//         F fort ruin  B oil barrel  # rubble  G tide-gate  X exit beacon
import { COLS, ROWS, TERRAIN, inBounds, tileKey } from './config.js';

const LAYOUTS = [
  [
    '....rr..^^..',
    '.==.rr..^F..',
    '.==..~~..B..',
    '.==.r~~.rr..',
    '....r~~..F..',
    '.F..~~~.rr..',
    '.==..~~..B..',
    '.==.rr..^^..',
    '....rr..^...',
  ],
  [
    '..^^....rr..',
    '.^F..==.rrB.',
    '....===..~~.',
    '.rr.===.r~~.',
    '.rr.B==.r~F.',
    '....===..~~.',
    '.F..===.rr..',
    '..rr....^^..',
    '....B...^F..',
  ],
  [
    '.rr...~~..F.',
    '.rr.^~~~....',
    '....^~~.rrB.',
    '.F..~~~.rr..',
    '.==.~~~..#..',
    '.==..~~..F..',
    '.==.r~~.rr..',
    '....rr...^^.',
    '.B..rr..^F..',
  ],
];

export function buildMap(mission) {
  const base = LAYOUTS[mission.map % LAYOUTS.length];
  const grid = base.map((line) => line.split(''));
  // Deterministic per-mission variation: swap a few reed/high tiles by index.
  const swaps = [[2, 0], [9, 8], [5, 8], [10, 0]];
  const [sc, sr] = swaps[mission.id % swaps.length];
  if (grid[sr][sc] === '.') grid[sr][sc] = mission.id % 2 ? 'r' : '^';
  if (mission.objective === 'gate') { grid[4][11] = 'G'; grid[3][11] = 'F'; grid[5][11] = 'F'; }
  if (mission.objective === 'escort') { grid[4][11] = 'X'; }
  if (mission.objective === 'hold') { grid[4][6] = 'F'; grid[3][6] = '^'; grid[5][6] = '^'; }
  return grid;
}

export function terrainAt(map, col, row) {
  if (!inBounds(col, row)) return TERRAIN['#'];
  return TERRAIN[map[row][col]] || TERRAIN['.'];
}
export function isPassable(map, col, row) {
  return inBounds(col, row) && terrainAt(map, col, row).move < 90;
}

// Dijkstra over terrain move costs; occupied tiles block, allies may be passed.
export function reachableTiles(map, unit, units) {
  const occupied = new Map();
  for (const u of units) if (u.hp > 0 && u !== unit) occupied.set(tileKey(u.col, u.row), u);
  const dist = new Map([[tileKey(unit.col, unit.row), 0]]);
  const prev = new Map();
  const frontier = [{ col: unit.col, row: unit.row, cost: 0 }];
  while (frontier.length) {
    frontier.sort((a, b) => a.cost - b.cost);
    const cur = frontier.shift();
    if (cur.cost > (dist.get(tileKey(cur.col, cur.row)) ?? 99)) continue;
    for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const col = cur.col + dc, row = cur.row + dr;
      if (!isPassable(map, col, row)) continue;
      const blocker = occupied.get(tileKey(col, row));
      if (blocker && blocker.side !== unit.side) continue;
      const cost = cur.cost + terrainAt(map, col, row).move;
      if (cost > unit.moveLeft) continue;
      const key = tileKey(col, row);
      if (cost < (dist.get(key) ?? 99)) {
        dist.set(key, cost);
        prev.set(key, tileKey(cur.col, cur.row));
        frontier.push({ col, row, cost });
      }
    }
  }
  const tiles = [];
  for (const [key, cost] of dist) {
    const [col, row] = key.split(',').map(Number);
    if (occupied.has(key)) continue; // can pass allies, cannot stop on them
    tiles.push({ col, row, cost });
  }
  return { tiles, dist, prev };
}

export function pathTo(reach, unit, col, row) {
  const path = [];
  let key = tileKey(col, row);
  const start = tileKey(unit.col, unit.row);
  while (key && key !== start) {
    const [c, r] = key.split(',').map(Number);
    path.unshift({ col: c, row: r });
    key = reach.prev.get(key);
  }
  return path;
}

export function tilesInRange(col, row, minRange, maxRange) {
  const out = [];
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    const d = Math.abs(c - col) + Math.abs(r - row);
    if (d >= minRange && d <= maxRange) out.push({ col: c, row: r });
  }
  return out;
}
export function lineTiles(from, to, length) {
  const dc = Math.sign(to.col - from.col), dr = Math.sign(to.row - from.row);
  const out = [];
  for (let i = 1; i <= length; i++) {
    const col = from.col + dc * i, row = from.row + dr * i;
    if (!inBounds(col, row)) break;
    out.push({ col, row });
  }
  return out;
}
