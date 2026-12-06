import { computeDistanceMap, findNearestWalkableTile, isWalkableAt } from './maze';
import { AmosEntity, ChasePhase, Direction, GridPos, MazeData, PlayerEntity } from './types';

export const DIR_VECTORS: Record<Direction, { dc: number; dr: number }> = {
  up: { dc: 0, dr: -1 },
  down: { dc: 0, dr: 1 },
  left: { dc: -1, dr: 0 },
  right: { dc: 1, dr: 0 },
};

export const OPPOSITE_DIR: Record<Direction, Direction> = {
  up: 'down',
  down: 'up',
  left: 'right',
  right: 'left',
};

const ALL_DIRS: readonly Direction[] = ['up', 'left', 'down', 'right'];

/**
 * Computes the Pac-Man-inspired target tile for each of the 3 Amos types:
 * - Amos 1 (Direct Chase): Jiaqi's current tile.
 * - Amos 2 (Reverse Pincer / Mirror): Symmetric reflection of Amos 1 across Jiaqi:
 *     target = 2 * playerTile - amos1Tile
 * - Amos 3 (Predictive Ambush): 4 tiles ahead of Jiaqi's current direction:
 *     target = playerTile + 4 * playerDir
 */
export function computeAmosChaseTarget(
  amosId: 1 | 2 | 3,
  player: PlayerEntity,
  amos1: AmosEntity,
  maze: MazeData
): GridPos {
  const playerTile: GridPos = {
    col: Math.floor(player.x),
    row: Math.floor(player.y),
  };

  if (amosId === 1) {
    return findNearestWalkableTile(maze, playerTile);
  }

  if (amosId === 2) {
    const amos1Tile: GridPos = {
      col: Math.floor(amos1.x),
      row: Math.floor(amos1.y),
    };
    const mirrored: GridPos = {
      col: 2 * playerTile.col - amos1Tile.col,
      row: 2 * playerTile.row - amos1Tile.row,
    };
    return findNearestWalkableTile(maze, mirrored);
  }

  // Amos 3: 4 tiles ahead of Jiaqi's current facing/movement direction
  const dv = DIR_VECTORS[player.dir];
  const predicted: GridPos = {
    col: playerTile.col + dv.dc * 4,
    row: playerTile.row + dv.dr * 4,
  };
  return findNearestWalkableTile(maze, predicted);
}

/**
 * Chooses the best next movement direction for an Amos standing at tile (col, row).
 * - In 'chase' phase: minimizes BFS path distance to its unique target tile.
 * - In 'retreat' phase: maximizes BFS path distance away from Jiaqi!
 */
export function chooseAmosNextDirection(
  amos: AmosEntity,
  maze: MazeData,
  chasePhase: ChasePhase,
  targetTile: GridPos,
  playerDistMap: Float32Array
): Direction {
  const col = Math.floor(amos.x);
  const row = Math.floor(amos.y);
  const reverse = OPPOSITE_DIR[amos.dir];

  const validDirs: Direction[] = [];
  for (const dir of ALL_DIRS) {
    const dv = DIR_VECTORS[dir];
    if (isWalkableAt(maze, col + dv.dc, row + dv.dr)) {
      validDirs.push(dir);
    }
  }

  if (validDirs.length === 0) {
    return amos.dir;
  }
  if (validDirs.length === 1) {
    return validDirs[0];
  }

  // Prefer not making an immediate 180° U-turn unless needed
  const nonReverse = validDirs.filter((d) => d !== reverse);
  const candidates = nonReverse.length > 0 ? nonReverse : validDirs;

  if (chasePhase === 'retreat') {
    // Move strictly away from Jiaqi: maximize BFS distance from Jiaqi
    let bestDir = candidates[0];
    let bestScore = -Infinity;
    for (const dir of candidates) {
      const dv = DIR_VECTORS[dir];
      const nc = col + dv.dc;
      const nr = row + dv.dr;
      const distFromPlayer = playerDistMap[nr * maze.width + nc];
      const score = Number.isFinite(distFromPlayer) ? distFromPlayer : -1;
      if (score > bestScore) {
        bestScore = score;
        bestDir = dir;
      }
    }
    return bestDir;
  }

  // Chase phase: compute BFS distance map from targetTile so Amos navigates corridors smartly
  const targetDistMap = computeDistanceMap(maze, targetTile);
  let bestDir = candidates[0];
  let bestDist = Infinity;

  for (const dir of candidates) {
    const dv = DIR_VECTORS[dir];
    const nc = col + dv.dc;
    const nr = row + dv.dr;
    const d = targetDistMap[nr * maze.width + nc];
    if (d < bestDist) {
      bestDist = d;
      bestDir = dir;
    }
  }

  // If all non-reverse candidates are strictly further than reversing (e.g. target passed behind),
  // allow reversing when distance improvement is substantial (>= 3 tiles)
  if (nonReverse.length > 0 && validDirs.includes(reverse)) {
    const rdv = DIR_VECTORS[reverse];
    const revDist = targetDistMap[(row + rdv.dr) * maze.width + (col + rdv.dc)];
    if (revDist + 3 < bestDist) {
      return reverse;
    }
  }

  return bestDir;
}
