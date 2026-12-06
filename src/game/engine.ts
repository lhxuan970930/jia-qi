import { chooseAmosNextDirection, computeAmosChaseTarget, DIR_VECTORS, OPPOSITE_DIR } from './ai';
import {
  buildStage1Maze,
  computeDistanceMap,
  createSeededRng,
  isWalkableAt,
  isWalkableTile,
  pickRandomKeyPositions,
} from './maze';
import {
  AmosEntity,
  Direction,
  GameEventType,
  GameScreenState,
  GameState,
  HudSnapshot,
  InputState,
  KeyItem,
  Particle,
} from './types';

export const PLAYER_MAX_HP = 50;
export const CAUGHT_DAMAGE = 5;
export const REWIND_SECONDS = 3.0;
export const CHASE_DURATION = 15.0;
export const RETREAT_DURATION = 5.0;
export const PLAYER_SPEED = 4.45; // tiles/sec
export const VISION_RADIUS_TILES = 3.45;
export const REVEAL_RADIUS_TILES = 3.55;
export const CAUGHT_DISTANCE_TILES = 0.58;
export const INVULN_AFTER_HIT = 1.85;
export const PARTICLE_POOL_SIZE = 72;

export const CAUGHT_TOAST_MESSAGE = '你被抓到了，為了不被騷擾，主動後退';
export const DEFEAT_MESSAGE = '最終不堪其擾倒下了';

export function createParticlePool(): Particle[] {
  const pool: Particle[] = [];
  for (let i = 0; i < PARTICLE_POOL_SIZE; i++) {
    pool.push({
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      life: 0,
      maxLife: 0.4,
      size: 4,
      color: '#F5C451',
    });
  }
  return pool;
}

export function spawnParticles(
  state: GameState,
  x: number,
  y: number,
  count: number,
  color: string,
  speedRange = 2.4
): void {
  for (let i = 0; i < count; i++) {
    const p = state.particles[state.particleCursor];
    state.particleCursor = (state.particleCursor + 1) % state.particles.length;
    const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.5;
    const spd = 0.6 + Math.random() * speedRange;
    p.active = true;
    p.x = x;
    p.y = y;
    p.vx = Math.cos(angle) * spd;
    p.vy = Math.sin(angle) * spd;
    p.life = 0.35 + Math.random() * 0.25;
    p.maxLife = p.life;
    p.size = 3 + Math.floor(Math.random() * 4);
    p.color = color;
  }
}

export function createInitialGameState(
  initialScreen: GameScreenState = 'title',
  seed?: number
): GameState {
  const maze = buildStage1Maze();
  const rng = createSeededRng(seed ?? (Date.now() ^ (Math.random() * 0xffffffff)));
  const keyPositions = pickRandomKeyPositions(maze, rng);

  const keys: KeyItem[] = keyPositions.map((pos, idx) => ({
    id: idx + 1,
    col: pos.col,
    row: pos.row,
    collected: false,
    bobOffset: idx * 2.1,
  }));

  let walkableCount = 0;
  for (let i = 0; i < maze.tiles.length; i++) {
    if (isWalkableTile(maze.tiles[i])) walkableCount++;
  }

  const explored = new Uint8Array(maze.width * maze.height);

  const playerX = maze.playerSpawn.col + 0.5;
  const playerY = maze.playerSpawn.row + 0.5;

  const amosList: [AmosEntity, AmosEntity, AmosEntity] = [
    {
      id: 1,
      name: 'Amos 1',
      roleLabel: '直接追蹤型',
      x: maze.amosSpawns[0].col + 0.5,
      y: maze.amosSpawns[0].row + 0.5,
      dir: 'right',
      targetTile: { ...maze.playerSpawn },
      walkCycle: 0,
      speed: 3.3,
      stunTimer: 0,
      spawnTile: { ...maze.amosSpawns[0] },
    },
    {
      id: 2,
      name: 'Amos 2',
      roleLabel: '反向包夾型',
      x: maze.amosSpawns[1].col + 0.5,
      y: maze.amosSpawns[1].row + 0.5,
      dir: 'left',
      targetTile: { ...maze.playerSpawn },
      walkCycle: 0,
      speed: 3.15,
      stunTimer: 0,
      spawnTile: { ...maze.amosSpawns[1] },
    },
    {
      id: 3,
      name: 'Amos 3',
      roleLabel: '預判追擊型',
      x: maze.amosSpawns[2].col + 0.5,
      y: maze.amosSpawns[2].row + 0.5,
      dir: 'right',
      targetTile: { ...maze.playerSpawn },
      walkCycle: 0,
      speed: 3.2,
      stunTimer: 0,
      spawnTile: { ...maze.amosSpawns[2] },
    },
  ];

  const state: GameState = {
    screen: initialScreen,
    outcome: 'none',
    stage: 1,
    maze,
    explored,
    exploredCount: 0,
    walkableCount,
    player: {
      x: playerX,
      y: playerY,
      dir: 'down',
      moving: false,
      walkCycle: 0,
      hp: PLAYER_MAX_HP,
      maxHp: PLAYER_MAX_HP,
      invulnTimer: 0,
      hitFlashTimer: 0,
    },
    amosList,
    keys,
    keysCollected: 0,
    chasePhase: 'chase',
    phaseTimer: CHASE_DURATION,
    elapsedTime: 0,
    timesCaught: 0,
    history: [{ time: 0, x: playerX, y: playerY, dir: 'down' }],
    toast: null,
    nextToastId: 1,
    hitstopTimer: 0,
    shakeTrauma: 0,
    footstepAccum: 0,
    lockedBumpCooldown: 0,
    particles: createParticlePool(),
    particleCursor: 0,
    events: [],
    defeatReason: '',
  };

  revealFogAroundPlayer(state);
  return state;
}

export function revealFogAroundPlayer(state: GameState): void {
  const { maze, player, explored } = state;
  const rSq = REVEAL_RADIUS_TILES * REVEAL_RADIUS_TILES;
  const minCol = Math.max(0, Math.floor(player.x - REVEAL_RADIUS_TILES - 1));
  const maxCol = Math.min(maze.width - 1, Math.ceil(player.x + REVEAL_RADIUS_TILES + 1));
  const minRow = Math.max(0, Math.floor(player.y - REVEAL_RADIUS_TILES - 1));
  const maxRow = Math.min(maze.height - 1, Math.ceil(player.y + REVEAL_RADIUS_TILES + 1));

  for (let row = minRow; row <= maxRow; row++) {
    for (let col = minCol; col <= maxCol; col++) {
      const idx = row * maze.width + col;
      if (explored[idx] === 1) continue;
      const dx = col + 0.5 - player.x;
      const dy = row + 0.5 - player.y;
      if (dx * dx + dy * dy <= rSq) {
        explored[idx] = 1;
        if (isWalkableTile(maze.tiles[idx])) {
          state.exploredCount++;
        }
      }
    }
  }
}

function pushToast(
  state: GameState,
  text: string,
  tone: 'alert' | 'key' | 'info' | 'unlock',
  duration = 2.8
): void {
  state.toast = {
    id: state.nextToastId++,
    text,
    tone,
    timer: duration,
    duration,
  };
}

function canOccupyPoint(state: GameState, x: number, y: number, radius = 0.31): boolean {
  const { maze } = state;
  const minCol = Math.floor(x - radius);
  const maxCol = Math.floor(x + radius);
  const minRow = Math.floor(y - radius);
  const maxRow = Math.floor(y + radius);

  for (let r = minRow; r <= maxRow; r++) {
    for (let c = minCol; c <= maxCol; c++) {
      if (!isWalkableAt(maze, c, r)) {
        return false;
      }
    }
  }
  return true;
}

/**
 * Moves Jiaqi's world coordinates (visually shifting the map under her while she stays centered).
 * Includes smooth Pac-Man corridor alignment assist so turning around corners feels silky.
 */
function movePlayerOnMap(state: GameState, input: InputState, dt: number): void {
  const { player } = state;
  let vx = 0;
  let vy = 0;

  if (input.left) vx -= 1;
  if (input.right) vx += 1;
  if (input.up) vy -= 1;
  if (input.down) vy += 1;

  if (vx === 0 && vy === 0 && (Math.abs(input.dragDx) > 0.05 || Math.abs(input.dragDy) > 0.05)) {
    vx = input.dragDx;
    vy = input.dragDy;
  }

  const mag = Math.hypot(vx, vy);
  if (mag < 0.01) {
    player.moving = false;
    return;
  }

  vx /= mag;
  vy /= mag;

  // Update primary facing direction
  if (Math.abs(vx) >= Math.abs(vy)) {
    player.dir = vx > 0 ? 'right' : 'left';
  } else {
    player.dir = vy > 0 ? 'down' : 'up';
  }

  const step = PLAYER_SPEED * dt;
  const prevX = player.x;
  const prevY = player.y;

  // Axis-separated movement with corner nudge assist
  if (Math.abs(vx) > 0.01) {
    const nextX = player.x + vx * step;
    if (canOccupyPoint(state, nextX, player.y)) {
      player.x = nextX;
    } else {
      // Gentle corridor centering assist along Y when trying to slip into a horizontal hallway
      const tileCenterY = Math.floor(player.y) + 0.5;
      const diffY = tileCenterY - player.y;
      if (Math.abs(diffY) > 0.02 && Math.abs(diffY) < 0.42) {
        const assistY = player.y + Math.sign(diffY) * Math.min(Math.abs(diffY), step * 0.9);
        if (canOccupyPoint(state, player.x, assistY)) {
          player.y = assistY;
        }
      }
    }
  }

  if (Math.abs(vy) > 0.01) {
    const nextY = player.y + vy * step;
    if (canOccupyPoint(state, player.x, nextY)) {
      player.y = nextY;
    } else {
      // Gentle corridor centering assist along X when trying to slip into a vertical hallway
      const tileCenterX = Math.floor(player.x) + 0.5;
      const diffX = tileCenterX - player.x;
      if (Math.abs(diffX) > 0.02 && Math.abs(diffX) < 0.42) {
        const assistX = player.x + Math.sign(diffX) * Math.min(Math.abs(diffX), step * 0.9);
        if (canOccupyPoint(state, assistX, player.y)) {
          player.x = assistX;
        }
      }
    }
  }

  const movedDist = Math.hypot(player.x - prevX, player.y - prevY);
  player.moving = movedDist > 0.0005;
  if (player.moving) {
    player.walkCycle += movedDist * 3.8;
    state.footstepAccum += movedDist;
    if (state.footstepAccum >= 1.15) {
      state.footstepAccum -= 1.15;
      state.events.push('footstep');
    }
  }
}

function recordPlayerHistory(state: GameState): void {
  const { history, player, elapsedTime } = state;
  const last = history[history.length - 1];
  if (!last || elapsedTime - last.time >= 0.05) {
    history.push({
      time: elapsedTime,
      x: player.x,
      y: player.y,
      dir: player.dir,
    });
  }

  // Keep ~6 seconds of history (plenty for 3-second rewind)
  const cutoff = elapsedTime - 6.0;
  while (history.length > 2 && history[1].time < cutoff) {
    history.shift();
  }
}

/**
 * Finds Jiaqi's recorded position ~3.0 seconds prior to the current elapsed time.
 */
export function getPositionThreeSecondsAgo(state: GameState): PositionSnapshotLike {
  const targetTime = state.elapsedTime - REWIND_SECONDS;
  const { history } = state;
  if (history.length === 0) {
    return {
      x: state.maze.playerSpawn.col + 0.5,
      y: state.maze.playerSpawn.row + 0.5,
      dir: state.player.dir,
    };
  }

  let chosen = history[0];
  for (let i = history.length - 1; i >= 0; i--) {
    if (history[i].time <= targetTime) {
      chosen = history[i];
      break;
    }
  }
  return { x: chosen.x, y: chosen.y, dir: chosen.dir };
}

interface PositionSnapshotLike {
  x: number;
  y: number;
  dir: Direction;
}

function updateAmosEntities(state: GameState, dt: number): void {
  const { maze, player, amosList, chasePhase } = state;
  const playerTile = {
    col: Math.floor(player.x),
    row: Math.floor(player.y),
  };
  const playerDistMap = computeDistanceMap(maze, playerTile);

  for (let i = 0; i < amosList.length; i++) {
    const amos = amosList[i];
    if (amos.stunTimer > 0) {
      amos.stunTimer = Math.max(0, amos.stunTimer - dt);
      continue;
    }

    amos.targetTile = computeAmosChaseTarget(amos.id, player, amosList[0], maze);

    const effectiveSpeed = chasePhase === 'retreat' ? amos.speed * 0.92 : amos.speed;
    let remaining = effectiveSpeed * dt;

    let guard = 0;
    while (remaining > 0.0001 && guard < 4) {
      guard++;
      const col = Math.floor(amos.x);
      const row = Math.floor(amos.y);
      const centerX = col + 0.5;
      const centerY = row + 0.5;

      const dv = DIR_VECTORS[amos.dir];
      const nextCol = col + dv.dc;
      const nextRow = row + dv.dr;

      // Distance along current direction to current tile center
      const distToCenter =
        dv.dc !== 0 ? (centerX - amos.x) * dv.dc : (centerY - amos.y) * dv.dr;

      // Check if we are arriving at or crossing tile center (decision point)
      if (distToCenter >= 0 && distToCenter <= remaining) {
        amos.x = centerX;
        amos.y = centerY;
        remaining -= distToCenter;
        amos.walkCycle += distToCenter * 3.4;

        // Pick next direction at tile center
        amos.dir = chooseAmosNextDirection(
          amos,
          maze,
          chasePhase,
          amos.targetTile,
          playerDistMap
        );

        const newDv = DIR_VECTORS[amos.dir];
        if (!isWalkableAt(maze, col + newDv.dc, row + newDv.dr)) {
          break;
        }

        // Advance slightly past center so we don't re-trigger on same frame
        const nudge = Math.min(remaining, 0.45);
        amos.x += newDv.dc * nudge;
        amos.y += newDv.dr * nudge;
        amos.walkCycle += nudge * 3.4;
        remaining -= nudge;
      } else {
        // If current direction leads into a wall before reaching center, snap to center and choose
        if (!isWalkableAt(maze, nextCol, nextRow) && distToCenter < 0) {
          amos.x = centerX;
          amos.y = centerY;
          amos.dir = chooseAmosNextDirection(
            amos,
            maze,
            chasePhase,
            amos.targetTile,
            playerDistMap
          );
          break;
        }
        const moveStep = Math.min(remaining, 0.48);
        amos.x += dv.dc * moveStep;
        amos.y += dv.dr * moveStep;
        amos.walkCycle += moveStep * 3.4;
        remaining -= moveStep;
      }
    }
  }
}

function handleCaughtByAmos(state: GameState, catcher: AmosEntity): void {
  const { player } = state;
  player.hp = Math.max(0, player.hp - CAUGHT_DAMAGE);
  player.hitFlashTimer = 0.25;
  state.timesCaught += 1;
  state.hitstopTimer = 0.06;
  state.shakeTrauma = 0.85;

  spawnParticles(state, player.x, player.y, 18, '#E05A47', 3.2);

  if (player.hp <= 0) {
    state.screen = 'gameover';
    state.outcome = 'defeat';
    state.defeatReason = DEFEAT_MESSAGE;
    state.events.push('defeat');
    pushToast(state, DEFEAT_MESSAGE, 'alert', 4.0);
    return;
  }

  // Rewind Jiaqi to 3 seconds ago
  const rewindTarget = getPositionThreeSecondsAgo(state);
  player.x = rewindTarget.x;
  player.y = rewindTarget.y;
  player.dir = rewindTarget.dir;
  player.invulnTimer = INVULN_AFTER_HIT;

  // Reset history to the rewound anchor so subsequent rewinds don't jump back forward
  state.history = [
    {
      time: state.elapsedTime,
      x: player.x,
      y: player.y,
      dir: player.dir,
    },
  ];

  // Brief pause on the catching Amos so it doesn't stick on top of Jiaqi
  catcher.stunTimer = 0.75;
  catcher.dir = OPPOSITE_DIR[catcher.dir];

  revealFogAroundPlayer(state);
  spawnParticles(state, player.x, player.y, 12, '#86BBD8', 2.4);

  pushToast(state, CAUGHT_TOAST_MESSAGE, 'alert', 3.2);
  state.events.push('caught');
}

function updateParticles(state: GameState, dt: number): void {
  for (let i = 0; i < state.particles.length; i++) {
    const p = state.particles[i];
    if (!p.active) continue;
    p.life -= dt;
    if (p.life <= 0) {
      p.active = false;
      continue;
    }
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= 0.92;
    p.vy *= 0.92;
  }
}

/**
 * Advances the entire game simulation by rawDt seconds (clamped <= 0.05s).
 * Returns array of discrete sound/feedback events fired during this frame.
 */
export function stepGame(state: GameState, input: InputState, rawDt: number): GameEventType[] {
  state.events.length = 0;
  const dt = Math.min(Math.max(rawDt, 0), 0.05);

  // Decay screen shake & update particles even during hitstop/title
  state.shakeTrauma = Math.max(0, state.shakeTrauma - dt * 2.2);
  updateParticles(state, dt);

  if (state.screen !== 'playing') {
    return state.events;
  }

  if (state.toast) {
    state.toast.timer -= dt;
    if (state.toast.timer <= 0) {
      state.toast = null;
    }
  }

  if (state.player.hitFlashTimer > 0) {
    state.player.hitFlashTimer = Math.max(0, state.player.hitFlashTimer - dt);
  }

  if (state.hitstopTimer > 0) {
    state.hitstopTimer = Math.max(0, state.hitstopTimer - dt);
    return state.events;
  }

  state.elapsedTime += dt;
  if (state.player.invulnTimer > 0) {
    state.player.invulnTimer = Math.max(0, state.player.invulnTimer - dt);
  }
  if (state.lockedBumpCooldown > 0) {
    state.lockedBumpCooldown = Math.max(0, state.lockedBumpCooldown - dt);
  }

  // 1. Update 15s Chase / 5s Retreat phase timer
  state.phaseTimer -= dt;
  if (state.phaseTimer <= 0) {
    if (state.chasePhase === 'chase') {
      state.chasePhase = 'retreat';
      state.phaseTimer = RETREAT_DURATION;
      for (const a of state.amosList) {
        a.dir = OPPOSITE_DIR[a.dir];
      }
      state.events.push('phase_retreat');
      pushToast(state, 'Amos 暫時往反方向退卻 5 秒！趁現在前進！', 'info', 2.2);
    } else {
      state.chasePhase = 'chase';
      state.phaseTimer = CHASE_DURATION;
      state.events.push('phase_chase');
      pushToast(state, 'Amos 再次開始追擊（15 秒）！', 'info', 2.0);
    }
  }

  // 2. Move map beneath Jiaqi & record position history
  movePlayerOnMap(state, input, dt);
  recordPlayerHistory(state);
  revealFogAroundPlayer(state);

  // 3. Check Key pickups
  for (const key of state.keys) {
    if (key.collected) continue;
    const dist = Math.hypot(state.player.x - (key.col + 0.5), state.player.y - (key.row + 0.5));
    if (dist < 0.62) {
      key.collected = true;
      state.keysCollected += 1;
      spawnParticles(state, key.col + 0.5, key.row + 0.5, 16, '#F4C430', 2.8);
      state.events.push('key_pickup');
      if (state.keysCollected >= state.keys.length) {
        state.events.push('exit_unlock');
        pushToast(state, '已集齊三把鑰匙！快前往右下角校園出口！', 'unlock', 3.4);
      } else {
        pushToast(
          state,
          `找到第 ${state.keysCollected} 把鑰匙（${state.keysCollected} / ${state.keys.length}）`,
          'key',
          2.2
        );
      }
    }
  }

  // 4. Check Exit arrival
  const exitDist = Math.hypot(
    state.player.x - (state.maze.exitTile.col + 0.5),
    state.player.y - (state.maze.exitTile.row + 0.5)
  );
  if (exitDist < 0.6) {
    if (state.keysCollected >= state.keys.length) {
      state.screen = 'gameover';
      state.outcome = 'victory';
      spawnParticles(
        state,
        state.maze.exitTile.col + 0.5,
        state.maze.exitTile.row + 0.5,
        24,
        '#4ADE80',
        3.5
      );
      state.events.push('victory');
      return state.events;
    } else if (state.lockedBumpCooldown <= 0) {
      state.lockedBumpCooldown = 2.5;
      const missing = state.keys.length - state.keysCollected;
      pushToast(state, `出口還鎖著，還需要找到 ${missing} 把鑰匙！`, 'info', 2.2);
      state.events.push('exit_locked_bump');
    }
  }

  // 5. Update 3 Amos entities
  updateAmosEntities(state, dt);

  // 6. Check Amos collision with Jiaqi
  if (state.player.invulnTimer <= 0) {
    for (const amos of state.amosList) {
      const dist = Math.hypot(state.player.x - amos.x, state.player.y - amos.y);
      if (dist < CAUGHT_DISTANCE_TILES) {
        handleCaughtByAmos(state, amos);
        break;
      }
    }
  }

  return state.events;
}

export function extractHudSnapshot(state: GameState): HudSnapshot {
  const exploredPercent =
    state.walkableCount > 0
      ? Math.min(100, Math.round((state.exploredCount / state.walkableCount) * 100))
      : 0;

  return {
    screen: state.screen,
    outcome: state.outcome,
    hp: state.player.hp,
    maxHp: state.player.maxHp,
    keysCollected: state.keysCollected,
    totalKeys: state.keys.length,
    chasePhase: state.chasePhase,
    phaseTimer: Math.max(0, Math.ceil(state.phaseTimer)),
    elapsedTime: Math.floor(state.elapsedTime),
    timesCaught: state.timesCaught,
    exploredPercent,
    toast: state.toast ? { ...state.toast } : null,
    defeatReason: state.defeatReason,
  };
}
