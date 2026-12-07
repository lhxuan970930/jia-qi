import { chooseAmosNextDirection, computeAmosChaseTarget, DIR_VECTORS, OPPOSITE_DIR } from './ai';
import {
  computeDistanceMap,
  createSeededRng,
  generateRandomMaze,
  isWalkableAt,
  isWalkableTile,
  pickRandomItems,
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
  StageId,
} from './types';

export const PLAYER_MAX_HP = 50;
export const PLAYER_MAX_STAMINA = 100;
export const STAMINA_DRAIN_PER_SEC = 4.2; // Drains smoothly while moving (~24s full-to-empty without chocolates)
export const HEART_HEAL_AMOUNT = 5;
export const CHOCOLATE_STAMINA_AMOUNT = 20;
export const HEART_COUNT = 3;
export const CHOCOLATE_COUNT = 15;
export const ENERGY_DRINK_COUNT = 3;
export const ENERGY_BOOST_MULTIPLIER = 1.5;
export const ENERGY_BOOST_DURATION = 8.0;

export const CAUGHT_DAMAGE = 5;
export const REWIND_SECONDS = 3.0;
export const CHASE_DURATION = 15.0;
export const RETREAT_DURATION = 5.0;
export const BASE_PLAYER_SPEED = 4.2; // tiles/sec (x1.2 at 100 stamina = 5.04, x0.5 at 0 stamina = 2.1)
export const VISION_RADIUS_TILES = 3.55;
export const REVEAL_RADIUS_TILES = 3.65;
export const CAUGHT_DISTANCE_TILES = 0.58;
export const INVULN_AFTER_HIT = 1.85;
export const PARTICLE_POOL_SIZE = 72;

export const CAUGHT_TOAST_MESSAGE = '你被抓到了，為了不被騷擾，主動後退';
export const DEFEAT_MESSAGE = '最終不堪其擾倒下了';
export const HEART_TOAST_MESSAGE = '恭喜恢復生命值';
export const CHOCOLATE_TOAST_MESSAGE = '血糖值恢復!';
export const ENERGY_TOAST_MESSAGE = '恭喜獲得生命的泉源 加祺重獲新生了';

/**
 * Computes current speed multiplier from stamina (0 -> 0.5x, 100 -> 1.2x)
 * multiplied by 1.5x when Energy Drink buff is active!
 */
export function computePlayerSpeedMultiplier(stamina: number, energyBoostTimer: number): number {
  const clamped = Math.max(0, Math.min(PLAYER_MAX_STAMINA, stamina));
  const staminaFactor = 0.5 + (clamped / PLAYER_MAX_STAMINA) * (1.2 - 0.5);
  const boostFactor = energyBoostTimer > 0 ? ENERGY_BOOST_MULTIPLIER : 1.0;
  return staminaFactor * boostFactor;
}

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
  stage: StageId = 1,
  seed?: number
): GameState {
  const actualSeed =
    seed !== undefined ? seed : ((Date.now() ^ Math.floor(Math.random() * 0xffffffff)) >>> 0);
  const maze = generateRandomMaze(stage, actualSeed);
  const rng = createSeededRng((actualSeed ^ 0x9e3779b9) >>> 0);
  const keyPositions = pickRandomKeyPositions(maze, rng);
  const items = pickRandomItems(
    maze,
    keyPositions,
    rng,
    HEART_COUNT,
    CHOCOLATE_COUNT,
    ENERGY_DRINK_COUNT
  );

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

  // Stage 2 slightly increases Amos pace while staying fair and escapable
  const stageSpeedBonus = stage === 2 ? 0.22 : 0;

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
      speed: 3.15 + stageSpeedBonus,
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
      speed: 3.0 + stageSpeedBonus,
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
      speed: 3.05 + stageSpeedBonus,
      stunTimer: 0,
      spawnTile: { ...maze.amosSpawns[2] },
    },
  ];

  const state: GameState = {
    screen: initialScreen,
    outcome: 'none',
    stage,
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
      stamina: PLAYER_MAX_STAMINA,
      maxStamina: PLAYER_MAX_STAMINA,
      energyBoostTimer: 0,
      invulnTimer: 0,
      hitFlashTimer: 0,
    },
    amosList,
    keys,
    items,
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
  tone: 'alert' | 'key' | 'info' | 'unlock' | 'heal' | 'boost',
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
 * Attempts to advance Jiaqi smoothly along a single cardinal axis with generous lane-centering
 * corner assist so turning into 1-tile corridors feels effortless on both keyboard and joystick.
 */
function tryMoveCardinal(
  state: GameState,
  dir: Direction,
  step: number
): boolean {
  const { player } = state;
  const dv = DIR_VECTORS[dir];

  if (dv.dc !== 0) {
    const nextX = player.x + dv.dc * step;
    if (canOccupyPoint(state, nextX, player.y)) {
      player.x = nextX;
      // Gently self-center vertically while walking a horizontal corridor for crisp upcoming turns
      const centerY = Math.floor(player.y) + 0.5;
      const diffY = centerY - player.y;
      if (Math.abs(diffY) > 0.005) {
        const alignY = player.y + Math.sign(diffY) * Math.min(Math.abs(diffY), step * 0.45);
        if (canOccupyPoint(state, player.x, alignY)) {
          player.y = alignY;
        }
      }
      return true;
    }

    // Corner-glide assist: if the next tile ahead along this lane is walkable, slide toward lane center
    const targetCol = Math.floor(player.x + dv.dc * 0.55);
    const curRow = Math.floor(player.y);
    const centerY = curRow + 0.5;
    const diffY = centerY - player.y;
    if (isWalkableAt(state.maze, targetCol, curRow) && Math.abs(diffY) > 0.005 && Math.abs(diffY) < 0.48) {
      const slideStep = Math.min(Math.abs(diffY), step * 1.15);
      const assistY = player.y + Math.sign(diffY) * slideStep;
      if (canOccupyPoint(state, player.x, assistY)) {
        player.y = assistY;
        const leftover = Math.max(0, step - slideStep * 0.5);
        if (leftover > 0 && canOccupyPoint(state, player.x + dv.dc * leftover, player.y)) {
          player.x += dv.dc * leftover;
        }
        return true;
      }
    }
    return false;
  } else {
    const nextY = player.y + dv.dr * step;
    if (canOccupyPoint(state, player.x, nextY)) {
      player.y = nextY;
      // Gently self-center horizontally while walking a vertical corridor
      const centerX = Math.floor(player.x) + 0.5;
      const diffX = centerX - player.x;
      if (Math.abs(diffX) > 0.005) {
        const alignX = player.x + Math.sign(diffX) * Math.min(Math.abs(diffX), step * 0.45);
        if (canOccupyPoint(state, alignX, player.y)) {
          player.x = alignX;
        }
      }
      return true;
    }

    // Corner-glide assist into vertical corridor
    const curCol = Math.floor(player.x);
    const targetRow = Math.floor(player.y + dv.dr * 0.55);
    const centerX = curCol + 0.5;
    const diffX = centerX - player.x;
    if (isWalkableAt(state.maze, curCol, targetRow) && Math.abs(diffX) > 0.005 && Math.abs(diffX) < 0.48) {
      const slideStep = Math.min(Math.abs(diffX), step * 1.15);
      const assistX = player.x + Math.sign(diffX) * slideStep;
      if (canOccupyPoint(state, assistX, player.y)) {
        player.x = assistX;
        const leftover = Math.max(0, step - slideStep * 0.5);
        if (leftover > 0 && canOccupyPoint(state, player.x, player.y + dv.dr * leftover)) {
          player.y += dv.dr * leftover;
        }
        return true;
      }
    }
    return false;
  }
}

/**
 * Moves Jiaqi directly across the maze corridors using keyboard or virtual joystick.
 * Uses full-speed 4-way maze steering with automatic corner-glide turn assist so touch joystick
 * feels just as snappy and smooth as desktop keyboard controls!
 */
function movePlayer(state: GameState, input: InputState, dt: number): void {
  const { player } = state;
  let vx = 0;
  let vy = 0;
  let usingJoystick = false;

  if (input.left) vx -= 1;
  if (input.right) vx += 1;
  if (input.up) vy -= 1;
  if (input.down) vy += 1;

  if (vx === 0 && vy === 0 && (Math.abs(input.joyDx) > 0.12 || Math.abs(input.joyDy) > 0.12)) {
    vx = input.joyDx;
    vy = input.joyDy;
    usingJoystick = true;
  }

  const mag = Math.hypot(vx, vy);
  if (mag < 0.12) {
    player.moving = false;
    return;
  }

  const mult = computePlayerSpeedMultiplier(player.stamina, player.energyBoostTimer);
  // Match desktop keyboard 100% full speed immediately once past the joystick deadzone
  const step = BASE_PLAYER_SPEED * mult * dt;
  const prevX = player.x;
  const prevY = player.y;

  const horizDir: Direction | null = vx > 0.15 ? 'right' : vx < -0.15 ? 'left' : null;
  const vertDir: Direction | null = vy > 0.15 ? 'down' : vy < -0.15 ? 'up' : null;

  // Build priority list of desired cardinal directions:
  // 1) Dominant axis first (with gentle hysteresis for joystick diagonal stability)
  // 2) Secondary axis if angling toward a turn (lets you glide seamlessly around corners!)
  const candidates: Direction[] = [];
  const absX = Math.abs(vx);
  const absY = Math.abs(vy);

  if (horizDir && vertDir) {
    const preferHoriz = usingJoystick
      ? player.dir === 'left' || player.dir === 'right'
        ? absX >= absY * 0.85
        : absX > absY * 1.15
      : absX >= absY;

    if (preferHoriz) {
      candidates.push(horizDir, vertDir);
    } else {
      candidates.push(vertDir, horizDir);
    }
  } else if (horizDir) {
    candidates.push(horizDir);
  } else if (vertDir) {
    candidates.push(vertDir);
  }

  // If primary desired direction is temporarily blocked before an intersection, also allow
  // continuing along current travel direction if it's perpendicular and wasn't already listed
  let movedDir: Direction | null = null;
  for (const dir of candidates) {
    if (tryMoveCardinal(state, dir, step)) {
      movedDir = dir;
      break;
    }
  }

  // Always face the intended primary direction when stopped against a wall, or the moved direction
  if (movedDir) {
    player.dir = movedDir;
  } else if (candidates.length > 0) {
    player.dir = candidates[0];
  }

  const movedDist = Math.hypot(player.x - prevX, player.y - prevY);
  player.moving = movedDist > 0.0005;
  if (player.moving) {
    // Drain stamina strictly while Jiaqi is moving
    player.stamina = Math.max(0, player.stamina - STAMINA_DRAIN_PER_SEC * dt);

    player.walkCycle += movedDist * 3.8;
    state.footstepAccum += movedDist;
    if (state.footstepAccum >= 1.15) {
      state.footstepAccum -= 1.15;
      state.events.push('footstep');
    }

    // Subtle energy drink sparkle trail
    if (player.energyBoostTimer > 0 && Math.random() < 0.35) {
      spawnParticles(state, player.x, player.y + 0.15, 1, '#38BDF8', 0.9);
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

  const cutoff = elapsedTime - 6.0;
  while (history.length > 2 && history[1].time < cutoff) {
    history.shift();
  }
}

export function getPositionThreeSecondsAgo(state: GameState): {
  x: number;
  y: number;
  dir: Direction;
} {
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

function updateAmosEntities(state: GameState, dt: number): void {
  const { maze, player, amosList, chasePhase } = state;
  const playerTile = {
    col: Math.floor(player.x),
    row: Math.floor(player.y),
  };
  let playerDistMap: Float32Array | null = null;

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

      const distToCenter =
        dv.dc !== 0 ? (centerX - amos.x) * dv.dc : (centerY - amos.y) * dv.dr;

      if (distToCenter >= 0 && distToCenter <= remaining) {
        amos.x = centerX;
        amos.y = centerY;
        remaining -= distToCenter;
        amos.walkCycle += distToCenter * 3.4;

        if (!playerDistMap) {
          playerDistMap = computeDistanceMap(maze, playerTile);
        }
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

        const nudge = Math.min(remaining, 0.45);
        amos.x += newDv.dc * nudge;
        amos.y += newDv.dr * nudge;
        amos.walkCycle += nudge * 3.4;
        remaining -= nudge;
      } else {
        if (!isWalkableAt(maze, nextCol, nextRow) && distToCenter < 0) {
          amos.x = centerX;
          amos.y = centerY;
          if (!playerDistMap) {
            playerDistMap = computeDistanceMap(maze, playerTile);
          }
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

  const rewindTarget = getPositionThreeSecondsAgo(state);
  player.x = rewindTarget.x;
  player.y = rewindTarget.y;
  player.dir = rewindTarget.dir;
  player.invulnTimer = INVULN_AFTER_HIT;

  state.history = [
    {
      time: state.elapsedTime,
      x: player.x,
      y: player.y,
      dir: player.dir,
    },
  ];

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

export function stepGame(state: GameState, input: InputState, rawDt: number): GameEventType[] {
  state.events.length = 0;
  const dt = Math.min(Math.max(rawDt, 0), 0.05);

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
  if (state.player.energyBoostTimer > 0) {
    state.player.energyBoostTimer = Math.max(0, state.player.energyBoostTimer - dt);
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

  // 2. Move Jiaqi directly across the maze & drain stamina while moving
  movePlayer(state, input, dt);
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
        const exitName = state.stage === 2 ? '回家的大門' : '校園出口';
        pushToast(state, `已集齊三把鑰匙！快前往右下角${exitName}！`, 'unlock', 3.4);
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

  // 4. Check Collectible Item pickups (Heart, Chocolate, Energy Drink)
  for (const item of state.items) {
    if (item.collected) continue;
    const dist = Math.hypot(state.player.x - (item.col + 0.5), state.player.y - (item.row + 0.5));
    if (dist < 0.6) {
      item.collected = true;
      if (item.kind === 'heart') {
        state.player.hp = Math.min(state.player.maxHp, state.player.hp + HEART_HEAL_AMOUNT);
        spawnParticles(state, item.col + 0.5, item.row + 0.5, 14, '#F43F5E', 2.5);
        pushToast(state, HEART_TOAST_MESSAGE, 'heal', 2.6);
        state.events.push('heart_pickup');
      } else if (item.kind === 'chocolate') {
        state.player.stamina = Math.min(
          state.player.maxStamina,
          state.player.stamina + CHOCOLATE_STAMINA_AMOUNT
        );
        spawnParticles(state, item.col + 0.5, item.row + 0.5, 12, '#8B5A2B', 2.2);
        pushToast(state, CHOCOLATE_TOAST_MESSAGE, 'key', 2.4);
        state.events.push('chocolate_pickup');
      } else if (item.kind === 'energy') {
        state.player.energyBoostTimer = ENERGY_BOOST_DURATION;
        spawnParticles(state, item.col + 0.5, item.row + 0.5, 18, '#38BDF8', 3.1);
        pushToast(state, ENERGY_TOAST_MESSAGE, 'boost', 3.2);
        state.events.push('energy_pickup');
      }
    }
  }

  // 5. Check Exit arrival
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

  // 6. Update 3 Amos entities
  updateAmosEntities(state, dt);

  // 7. Check Amos collision with Jiaqi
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
    stage: state.stage,
    hp: state.player.hp,
    maxHp: state.player.maxHp,
    stamina: Math.round(state.player.stamina),
    maxStamina: state.player.maxStamina,
    speedMultiplier: Number(
      computePlayerSpeedMultiplier(state.player.stamina, state.player.energyBoostTimer).toFixed(2)
    ),
    energyBoostTimer: Math.ceil(state.player.energyBoostTimer),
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
