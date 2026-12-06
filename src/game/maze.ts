import { GridPos, MazeData, TileType } from './types';

/**
 * Stage 1: Cozy Campus Maze (25 x 19)
 * Legend:
 *  '#' = Classroom / Campus Building Wall
 *  'L' = Hallway Lockers Wall
 *  'P' = Potted Plants / Hedge Wall
 *  '.' = Wooden Campus Hallway Floor
 *  ',' = Central Sunlit Courtyard Floor
 *  'S' = Jiaqi Spawn (center courtyard)
 *  '1' = Amos 1 Spawn (Top-Left corner)
 *  '2' = Amos 2 Spawn (Top-Right corner)
 *  '3' = Amos 3 Spawn (Bottom-Left corner)
 *  'E' = Campus Exit Gate (Bottom-Right corner)
 *
 * Designed as a braided Pac-Man style campus maze with multiple loops,
 * classroom wings, courtyard plaza, and zero single-way death traps.
 */
const STAGE_1_LAYOUT: readonly string[] = [
  '#########################',
  '#1....L.....#.....L....2#',
  '#.###.#.###.#.###.#.###.#',
  '#.#...#...#.#.#...#...#.#',
  '#.#.L.###.#...#.###.L.#.#',
  '#...#.....#.#.#.....#...#',
  '###.#.#####.#.#####.#.###',
  '#...#....P,,,,,P....#...#',
  '#.###.##.,,,,,,.,##.###.#',
  '#.....#..,,S,,..#.#.....#',
  '#.###.##.,,,,,,.,##.###.#',
  '#...#....P,,,,,P....#...#',
  '###.#.#####.#.#####.#.###',
  '#...#.....#.#.#.....#...#',
  '#.#.L.###.#...#.###.L.#.#',
  '#.#...#...#.#.#...#...#.#',
  '#.###.#.###.#.###.#.###.#',
  '#3....L.....#.....L....E#',
  '#########################',
];

export function isWalkableTile(tile: TileType): boolean {
  return (
    tile === TileType.FloorHallway ||
    tile === TileType.FloorCourtyard ||
    tile === TileType.ExitGate
  );
}

export function isWalkableAt(maze: MazeData, col: number, row: number): boolean {
  if (col < 0 || row < 0 || col >= maze.width || row >= maze.height) {
    return false;
  }
  return isWalkableTile(maze.tiles[row * maze.width + col]);
}

export function createSeededRng(seed: number): () => number {
  let state = seed >>> 0 || 123456789;
  return () => {
    state = (1664525 * state + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

export function buildStage1Maze(): MazeData {
  const height = STAGE_1_LAYOUT.length;
  const width = STAGE_1_LAYOUT[0].length;
  const tiles: TileType[] = new Array(width * height).fill(TileType.WallClassroom);

  let playerSpawn: GridPos = { col: 12, row: 9 };
  let amos1: GridPos = { col: 1, row: 1 };
  let amos2: GridPos = { col: width - 2, row: 1 };
  let amos3: GridPos = { col: 1, row: height - 2 };
  let exitTile: GridPos = { col: width - 2, row: height - 2 };

  for (let row = 0; row < height; row++) {
    const line = STAGE_1_LAYOUT[row];
    for (let col = 0; col < width; col++) {
      const ch = line[col];
      const idx = row * width + col;
      switch (ch) {
        case '#':
          tiles[idx] = TileType.WallClassroom;
          break;
        case 'L':
          tiles[idx] = TileType.WallLocker;
          break;
        case 'P':
          tiles[idx] = TileType.WallPlant;
          break;
        case ',':
          tiles[idx] = TileType.FloorCourtyard;
          break;
        case 'S':
          tiles[idx] = TileType.FloorCourtyard;
          playerSpawn = { col, row };
          break;
        case '1':
          tiles[idx] = TileType.FloorHallway;
          amos1 = { col, row };
          break;
        case '2':
          tiles[idx] = TileType.FloorHallway;
          amos2 = { col, row };
          break;
        case '3':
          tiles[idx] = TileType.FloorHallway;
          amos3 = { col, row };
          break;
        case 'E':
          tiles[idx] = TileType.ExitGate;
          exitTile = { col, row };
          break;
        default:
          tiles[idx] = TileType.FloorHallway;
          break;
      }
    }
  }

  // Ensure Row 9 left/right wings connect cleanly into courtyard
  tiles[9 * width + 6] = TileType.FloorHallway;
  tiles[9 * width + 7] = TileType.FloorHallway;
  tiles[9 * width + 8] = TileType.FloorCourtyard;
  tiles[9 * width + 16] = TileType.FloorCourtyard;
  tiles[9 * width + 17] = TileType.FloorHallway;
  tiles[9 * width + 18] = TileType.FloorHallway;
  // Also open vertical courtyard doors at col 12 rows 6 and 12
  tiles[6 * width + 12] = TileType.FloorHallway;
  tiles[12 * width + 12] = TileType.FloorHallway;

  // Candidate pools for the 3 keys in distinct corner sectors of the campus
  const sectorNW: GridPos[] = [];
  const sectorNE: GridPos[] = [];
  const sectorSW: GridPos[] = [];
  const sectorSE: GridPos[] = [];

  const reserved = new Set([
    `${playerSpawn.col},${playerSpawn.row}`,
    `${amos1.col},${amos1.row}`,
    `${amos2.col},${amos2.row}`,
    `${amos3.col},${amos3.row}`,
    `${exitTile.col},${exitTile.row}`,
  ]);

  const reachable = computeDistanceMap(
    {
      width,
      height,
      tiles,
      playerSpawn,
      amosSpawns: [amos1, amos2, amos3],
      exitTile,
      keyCandidates: [[], [], []],
    },
    playerSpawn
  );

  for (let row = 1; row < height - 1; row++) {
    for (let col = 1; col < width - 1; col++) {
      if (!isWalkableTile(tiles[row * width + col])) continue;
      if (reserved.has(`${col},${row}`)) continue;
      const distFromSpawn = reachable[row * width + col];
      if (distFromSpawn < 8 || !Number.isFinite(distFromSpawn)) continue;

      const isOuterCornerZone =
        (col <= 7 || col >= width - 8) && (row <= 6 || row >= height - 7);
      if (!isOuterCornerZone) continue;

      if (col < 12 && row < 9) {
        sectorNW.push({ col, row });
      } else if (col > 12 && row < 9) {
        sectorNE.push({ col, row });
      } else if (col < 12 && row > 9) {
        sectorSW.push({ col, row });
      } else if (col > 12 && row > 9) {
        sectorSE.push({ col, row });
      }
    }
  }

  // Merge SE into one of the three pools or pick 3 of the 4 corners randomly per run
  // We store 3 distinct corner pools so every run randomly places keys across corners.
  const keyCandidates: [GridPos[], GridPos[], GridPos[]] = [
    sectorNW,
    sectorNE,
    [...sectorSW, ...sectorSE],
  ];

  return {
    width,
    height,
    tiles,
    playerSpawn,
    amosSpawns: [amos1, amos2, amos3],
    exitTile,
    keyCandidates,
  };
}

/**
 * BFS distance map from a source tile across all walkable tiles.
 */
export function computeDistanceMap(maze: MazeData, from: GridPos): Float32Array {
  const total = maze.width * maze.height;
  const dist = new Float32Array(total);
  dist.fill(Infinity);

  if (!isWalkableAt(maze, from.col, from.row)) {
    return dist;
  }

  const queueCol = new Int16Array(total);
  const queueRow = new Int16Array(total);
  let head = 0;
  let tail = 0;

  const startIdx = from.row * maze.width + from.col;
  dist[startIdx] = 0;
  queueCol[tail] = from.col;
  queueRow[tail] = from.row;
  tail++;

  const dirs = [
    [0, -1],
    [0, 1],
    [-1, 0],
    [1, 0],
  ];

  while (head < tail) {
    const c = queueCol[head];
    const r = queueRow[head];
    head++;
    const currentDist = dist[r * maze.width + c];

    for (let i = 0; i < 4; i++) {
      const nc = c + dirs[i][0];
      const nr = r + dirs[i][1];
      if (!isWalkableAt(maze, nc, nr)) continue;
      const nIdx = nr * maze.width + nc;
      if (dist[nIdx] === Infinity) {
        dist[nIdx] = currentDist + 1;
        queueCol[tail] = nc;
        queueRow[tail] = nr;
        tail++;
      }
    }
  }

  return dist;
}

/**
 * Finds the nearest walkable tile to an arbitrary (possibly out-of-bounds or wall) grid coordinate.
 */
export function findNearestWalkableTile(maze: MazeData, target: GridPos): GridPos {
  const clampedCol = Math.max(1, Math.min(maze.width - 2, Math.round(target.col)));
  const clampedRow = Math.max(1, Math.min(maze.height - 2, Math.round(target.row)));

  if (isWalkableAt(maze, clampedCol, clampedRow)) {
    return { col: clampedCol, row: clampedRow };
  }

  let best: GridPos = maze.playerSpawn;
  let bestDistSq = Infinity;

  for (let row = 1; row < maze.height - 1; row++) {
    for (let col = 1; col < maze.width - 1; col++) {
      if (!isWalkableAt(maze, col, row)) continue;
      const dc = col - clampedCol;
      const dr = row - clampedRow;
      const dSq = dc * dc + dr * dr;
      if (dSq < bestDistSq) {
        bestDistSq = dSq;
        best = { col, row };
      }
    }
  }

  return best;
}

/**
 * Picks 3 random key positions spread across distinct corner sectors.
 */
export function pickRandomKeyPositions(maze: MazeData, rng: () => number): GridPos[] {
  const picked: GridPos[] = [];
  const used = new Set<string>();

  for (let i = 0; i < 3; i++) {
    const pool = maze.keyCandidates[i].filter((p) => !used.has(`${p.col},${p.row}`));
    if (pool.length > 0) {
      const choice = pool[Math.floor(rng() * pool.length)];
      picked.push({ ...choice });
      used.add(`${choice.col},${choice.row}`);
    }
  }

  // Fallback safeguard if a pool were ever empty
  if (picked.length < 3) {
    for (let row = 1; row < maze.height - 1 && picked.length < 3; row++) {
      for (let col = 1; col < maze.width - 1 && picked.length < 3; col++) {
        const key = `${col},${row}`;
        if (
          isWalkableAt(maze, col, row) &&
          !used.has(key) &&
          (col !== maze.playerSpawn.col || row !== maze.playerSpawn.row) &&
          (col !== maze.exitTile.col || row !== maze.exitTile.row)
        ) {
          picked.push({ col, row });
          used.add(key);
        }
      }
    }
  }

  return picked;
}
