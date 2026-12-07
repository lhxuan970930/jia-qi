import { CollectibleItem, GridPos, ItemKind, MazeData, StageId, TileType } from './types';

export const MAZE_WIDTH = 25;
export const MAZE_HEIGHT = 19;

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

function shuffleInPlace<T>(arr: T[], rng: () => number): T[] {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

/**
 * Generates a fresh randomized braided Pac-Man-style maze (25 x 19) for Stage 1 or Stage 2.
 * - Randomized recursive backtracker on odd-coordinate grid cells
 * - Opens ~45% of interior dead-end / loop-breaking walls so Pac-Man chasing & flanking shines
 * - Carves a safe sunlit central courtyard / crosswalk plaza around Jiaqi's spawn
 * - Assigns 6 distinct obstacle types (Classroom/Brick Wall, Lockers/Bikes, Potted Plants/Trees,
 *   Classroom Desks/Bus Bench, Vending Machine, Bulletin Board/Traffic Bollard) for rich variety
 * - Guarantees full BFS reachability to all 3 Amos corners, Exit, Keys, and all items.
 */
export function generateRandomMaze(stage: StageId, seed: number): MazeData {
  const width = MAZE_WIDTH;
  const height = MAZE_HEIGHT;
  const rng = createSeededRng(seed);
  const tiles: TileType[] = new Array(width * height).fill(TileType.WallClassroom);

  const playerSpawn: GridPos = { col: 12, row: 9 };
  const amos1: GridPos = { col: 1, row: 1 };
  const amos2: GridPos = { col: width - 2, row: 1 };
  const amos3: GridPos = { col: 1, row: height - 2 };
  const exitTile: GridPos = { col: width - 2, row: height - 2 };

  // 1. Recursive backtracker (randomized DFS) on odd cells (1,3..23) x (1,3..17)
  const visited = new Uint8Array(width * height);
  const stack: GridPos[] = [{ col: 1, row: 1 }];
  visited[1 * width + 1] = 1;
  tiles[1 * width + 1] = TileType.FloorHallway;

  const dirs = [
    [0, -2],
    [0, 2],
    [-2, 0],
    [2, 0],
  ];

  while (stack.length > 0) {
    const cur = stack[stack.length - 1];
    const neighbors: Array<{ nc: number; nr: number; wc: number; wr: number }> = [];

    for (let i = 0; i < 4; i++) {
      const nc = cur.col + dirs[i][0];
      const nr = cur.row + dirs[i][1];
      if (nc >= 1 && nc <= width - 2 && nr >= 1 && nr <= height - 2) {
        if (visited[nr * width + nc] === 0) {
          neighbors.push({
            nc,
            nr,
            wc: cur.col + dirs[i][0] / 2,
            wr: cur.row + dirs[i][1] / 2,
          });
        }
      }
    }

    if (neighbors.length === 0) {
      stack.pop();
    } else {
      const pick = neighbors[Math.floor(rng() * neighbors.length)];
      visited[pick.nr * width + pick.nc] = 1;
      tiles[pick.wr * width + pick.wc] = TileType.FloorHallway;
      tiles[pick.nr * width + pick.nc] = TileType.FloorHallway;
      stack.push({ col: pick.nc, row: pick.nr });
    }
  }

  // 2. Braid the maze: break dead ends & add random Pac-Man loops so escaping feels strategic
  const cardinals = [
    [0, -1],
    [0, 1],
    [-1, 0],
    [1, 0],
  ];

  for (let row = 1; row < height - 1; row += 2) {
    for (let col = 1; col < width - 1; col += 2) {
      let openCount = 0;
      const wallNeighbors: GridPos[] = [];
      for (const [dc, dr] of cardinals) {
        const nc = col + dc;
        const nr = row + dr;
        if (nc <= 0 || nc >= width - 1 || nr <= 0 || nr >= height - 1) continue;
        if (isWalkableTile(tiles[nr * width + nc])) {
          openCount++;
        } else {
          wallNeighbors.push({ col: nc, row: nr });
        }
      }
      // Eliminate most dead ends (85%) and add extra cross-corridor loops (24%)
      if (wallNeighbors.length > 0 && (openCount <= 1 ? rng() < 0.85 : rng() < 0.24)) {
        const chosen = wallNeighbors[Math.floor(rng() * wallNeighbors.length)];
        tiles[chosen.row * width + chosen.col] = TileType.FloorHallway;
      }
    }
  }

  // 3. Carve a cozy central courtyard / sunlit plaza (3x3 around spawn + 4 cardinal exits)
  for (let r = playerSpawn.row - 1; r <= playerSpawn.row + 1; r++) {
    for (let c = playerSpawn.col - 1; c <= playerSpawn.col + 1; c++) {
      tiles[r * width + c] = TileType.FloorCourtyard;
    }
  }
  // Ensure 4 clear corridors radiating out from central plaza
  tiles[(playerSpawn.row - 2) * width + playerSpawn.col] = TileType.FloorHallway;
  tiles[(playerSpawn.row + 2) * width + playerSpawn.col] = TileType.FloorHallway;
  tiles[playerSpawn.row * width + (playerSpawn.col - 2)] = TileType.FloorHallway;
  tiles[playerSpawn.row * width + (playerSpawn.col + 2)] = TileType.FloorHallway;

  // Give Stage 2 extra sidewalk crosswalk patches along the middle horizontal avenue
  if (stage === 2) {
    for (let c = 2; c < width - 2; c++) {
      if (isWalkableTile(tiles[playerSpawn.row * width + c])) {
        tiles[playerSpawn.row * width + c] = TileType.FloorCourtyard;
      }
    }
  }

  // Ensure exact corners for 3 Amos & Exit are open
  tiles[amos1.row * width + amos1.col] = TileType.FloorHallway;
  tiles[amos2.row * width + amos2.col] = TileType.FloorHallway;
  tiles[amos3.row * width + amos3.col] = TileType.FloorHallway;
  tiles[exitTile.row * width + exitTile.col] = TileType.ExitGate;

  // 4. Decorate interior walls with 6 rich, varied obstacle types!
  // Outer perimeter stays Classroom/School Wall (with occasional lockers/plants on inner border)
  const decorativeObstacles: TileType[] = [
    TileType.WallClassroom,
    TileType.WallClassroom,
    TileType.WallLocker,
    TileType.WallPlant,
    TileType.WallDesk,
    TileType.WallVending,
    TileType.WallBulletin,
  ];

  const interiorWallIndices: number[] = [];
  for (let row = 1; row < height - 1; row++) {
    for (let col = 1; col < width - 1; col++) {
      const idx = row * width + col;
      if (!isWalkableTile(tiles[idx])) {
        interiorWallIndices.push(idx);
      }
    }
  }

  // Shuffle interior wall indices so every single obstacle variety is guaranteed to appear
  shuffleInPlace(interiorWallIndices, rng);
  const guaranteedTypes: TileType[] = [
    TileType.WallLocker,
    TileType.WallPlant,
    TileType.WallDesk,
    TileType.WallVending,
    TileType.WallBulletin,
    TileType.WallClassroom,
  ];
  for (let i = 0; i < interiorWallIndices.length; i++) {
    const idx = interiorWallIndices[i];
    if (i < guaranteedTypes.length * 3) {
      tiles[idx] = guaranteedTypes[i % guaranteedTypes.length];
    } else {
      tiles[idx] = decorativeObstacles[Math.floor(rng() * decorativeObstacles.length)];
    }
  }

  // 5. Collect key candidate pools across distinct outer corner quadrants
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

  const tempMaze: MazeData = {
    stage,
    seed,
    width,
    height,
    tiles,
    playerSpawn,
    amosSpawns: [amos1, amos2, amos3],
    exitTile,
    keyCandidates: [[], [], []],
  };

  const reachable = computeDistanceMap(tempMaze, playerSpawn);

  for (let row = 1; row < height - 1; row++) {
    for (let col = 1; col < width - 1; col++) {
      if (!isWalkableTile(tiles[row * width + col])) continue;
      if (reserved.has(`${col},${row}`)) continue;
      const distFromSpawn = reachable[row * width + col];
      if (!Number.isFinite(distFromSpawn) || distFromSpawn < 7) continue;

      const isOuterZone = (col <= 8 || col >= width - 9) && (row <= 6 || row >= height - 7);
      if (!isOuterZone) continue;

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

  tempMaze.keyCandidates = [sectorNW, sectorNE, [...sectorSW, ...sectorSE]];
  return tempMaze;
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

/**
 * Randomly scatters Hearts (3), Chocolates (10), and Energy Drinks (3) across reachable maze tiles,
 * ensuring zero overlap with spawn, Amos corners, Exit, or Keys.
 */
export function pickRandomItems(
  maze: MazeData,
  keyPositions: GridPos[],
  rng: () => number,
  heartCount = 3,
  chocolateCount = 10,
  energyCount = 3
): CollectibleItem[] {
  const forbidden = new Set<string>([
    `${maze.playerSpawn.col},${maze.playerSpawn.row}`,
    `${maze.exitTile.col},${maze.exitTile.row}`,
    ...maze.amosSpawns.map((s) => `${s.col},${s.row}`),
    ...keyPositions.map((k) => `${k.col},${k.row}`),
  ]);

  const reachable = computeDistanceMap(maze, maze.playerSpawn);
  const available: GridPos[] = [];

  for (let row = 1; row < maze.height - 1; row++) {
    for (let col = 1; col < maze.width - 1; col++) {
      if (!isWalkableAt(maze, col, row)) continue;
      if (forbidden.has(`${col},${row}`)) continue;
      const d = reachable[row * maze.width + col];
      if (!Number.isFinite(d) || d < 2) continue;
      available.push({ col, row });
    }
  }

  shuffleInPlace(available, rng);

  const items: CollectibleItem[] = [];
  let cursor = 0;
  let nextId = 1;

  const pushKind = (kind: ItemKind, count: number) => {
    for (let i = 0; i < count && cursor < available.length; i++, cursor++) {
      const pos = available[cursor];
      items.push({
        id: nextId++,
        kind,
        col: pos.col,
        row: pos.row,
        collected: false,
        bobOffset: rng() * Math.PI * 2,
      });
    }
  };

  pushKind('heart', heartCount);
  pushKind('chocolate', chocolateCount);
  pushKind('energy', energyCount);

  return items;
}
