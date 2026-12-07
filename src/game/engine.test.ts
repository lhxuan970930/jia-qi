import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CAUGHT_DAMAGE,
  CAUGHT_TOAST_MESSAGE,
  CHASE_DURATION,
  CHOCOLATE_COUNT,
  CHOCOLATE_STAMINA_AMOUNT,
  CHOCOLATE_TOAST_MESSAGE,
  computePlayerSpeedMultiplier,
  createInitialGameState,
  DEFEAT_MESSAGE,
  ENERGY_DRINK_COUNT,
  ENERGY_TOAST_MESSAGE,
  HEART_COUNT,
  HEART_HEAL_AMOUNT,
  HEART_TOAST_MESSAGE,
  PLAYER_MAX_HP,
  PLAYER_MAX_STAMINA,
  RETREAT_DURATION,
  stepGame,
} from './engine';
import { computeAmosChaseTarget } from './ai';
import { computeDistanceMap } from './maze';
import { computeStationaryBoardLayout } from './renderer';
import { InputState, TileType } from './types';

const IDLE_INPUT: InputState = {
  up: false,
  down: false,
  left: false,
  right: false,
  joyDx: 0,
  joyDy: 0,
};

test('Random maze differs across seeds, includes 6 obstacle varieties, and connects all entities in Stage 1 & 2', () => {
  const s1a = createInitialGameState('playing', 1, 101);
  const s1b = createInitialGameState('playing', 1, 202);
  const s2 = createInitialGameState('playing', 2, 303);

  // Layouts must genuinely differ when refreshed with a new seed
  let diffTiles = 0;
  for (let i = 0; i < s1a.maze.tiles.length; i++) {
    if (s1a.maze.tiles[i] !== s1b.maze.tiles[i]) diffTiles++;
  }
  assert.ok(diffTiles > 15, `Expected randomized maze layouts to differ (${diffTiles} differing tiles)`);

  for (const state of [s1a, s2]) {
    const dist = computeDistanceMap(state.maze, state.maze.playerSpawn);
    assert.equal(state.keys.length, 3);
    for (const key of state.keys) {
      assert.ok(Number.isFinite(dist[key.row * state.maze.width + key.col]), 'Key must be reachable');
    }
    for (const amos of state.amosList) {
      const d = dist[Math.floor(amos.y) * state.maze.width + Math.floor(amos.x)];
      assert.ok(Number.isFinite(d) && d >= 10, `${amos.name} must start in a distant reachable corner`);
    }
    const exitDist = dist[state.maze.exitTile.row * state.maze.width + state.maze.exitTile.col];
    assert.ok(Number.isFinite(exitDist) && exitDist >= 10, 'Exit gate must be reachable');

    // Verify all 6 distinct obstacle types appear in the maze
    const presentWalls = new Set(state.maze.tiles);
    for (const wallType of [
      TileType.WallClassroom,
      TileType.WallLocker,
      TileType.WallPlant,
      TileType.WallDesk,
      TileType.WallVending,
      TileType.WallBulletin,
    ]) {
      assert.ok(presentWalls.has(wallType), `Obstacle type ${wallType} should appear in maze`);
    }
  }
});

test('Stamina initializes at 100, drains while moving, and scales speed 1.2x (100) to 0.5x (0) + 1.5x Energy boost', () => {
  assert.ok(Math.abs(computePlayerSpeedMultiplier(100, 0) - 1.2) < 1e-6);
  assert.ok(Math.abs(computePlayerSpeedMultiplier(0, 0) - 0.5) < 1e-6);
  assert.ok(Math.abs(computePlayerSpeedMultiplier(100, 5) - 1.8) < 1e-6); // 1.2 * 1.5
  assert.ok(Math.abs(computePlayerSpeedMultiplier(0, 5) - 0.75) < 1e-6); // 0.5 * 1.5

  const state = createInitialGameState('playing', 1, 42);
  assert.equal(state.player.stamina, PLAYER_MAX_STAMINA);

  // Idle does not drain stamina
  for (let i = 0; i < 20; i++) {
    stepGame(state, IDLE_INPUT, 0.05);
  }
  assert.equal(state.player.stamina, PLAYER_MAX_STAMINA);

  // Moving drains stamina
  const moveRight: InputState = { ...IDLE_INPUT, right: true };
  for (let i = 0; i < 20; i++) {
    stepGame(state, moveRight, 0.05);
  }
  assert.ok(state.player.stamina < PLAYER_MAX_STAMINA, 'Moving should decrease stamina');
});

test('Item spawns match exact counts (3 Hearts, 15 Chocolates, 3 Energy Drinks) and apply exact effects & toasts', () => {
  assert.equal(CHOCOLATE_COUNT, 15);
  const state = createInitialGameState('playing', 1, 77);
  const hearts = state.items.filter((i) => i.kind === 'heart');
  const chocs = state.items.filter((i) => i.kind === 'chocolate');
  const energies = state.items.filter((i) => i.kind === 'energy');

  assert.equal(hearts.length, HEART_COUNT);
  assert.equal(chocs.length, 15);
  assert.equal(energies.length, ENERGY_DRINK_COUNT);

  // Stress-test 30 random Stage 2 seeds to guarantee Stage 2 is always playable with 15 chocolates
  for (let seed = 1000; seed < 1030; seed++) {
    const s2 = createInitialGameState('playing', 2, seed);
    assert.equal(s2.stage, 2);
    assert.equal(s2.items.filter((i) => i.kind === 'chocolate').length, 15);
    assert.equal(s2.keys.length, 3);
    const dist = computeDistanceMap(s2.maze, s2.maze.playerSpawn);
    assert.ok(Number.isFinite(dist[s2.maze.exitTile.row * s2.maze.width + s2.maze.exitTile.col]));
  }

  // Move Amos far away during item tests
  state.amosList[0].x = 1.5;
  state.amosList[0].y = 1.5;
  state.amosList[1].x = 23.5;
  state.amosList[1].y = 1.5;
  state.amosList[2].x = 1.5;
  state.amosList[2].y = 17.5;

  // Test Heart pickup: +5 HP and exact toast
  state.player.hp = 35;
  state.player.x = hearts[0].col + 0.5;
  state.player.y = hearts[0].row + 0.5;
  let events = stepGame(state, IDLE_INPUT, 0.05);
  assert.ok(events.includes('heart_pickup'));
  assert.equal(state.player.hp, 35 + HEART_HEAL_AMOUNT);
  assert.equal(state.toast?.text, HEART_TOAST_MESSAGE);

  // Test Chocolate pickup: +20 Stamina and exact toast
  state.player.stamina = 45;
  state.player.x = chocs[0].col + 0.5;
  state.player.y = chocs[0].row + 0.5;
  events = stepGame(state, IDLE_INPUT, 0.05);
  assert.ok(events.includes('chocolate_pickup'));
  assert.equal(state.player.stamina, 45 + CHOCOLATE_STAMINA_AMOUNT);
  assert.equal(state.toast?.text, CHOCOLATE_TOAST_MESSAGE);

  // Test Energy Drink pickup: 1.5x current speed boost and exact toast
  const multBefore = computePlayerSpeedMultiplier(state.player.stamina, 0);
  state.player.x = energies[0].col + 0.5;
  state.player.y = energies[0].row + 0.5;
  events = stepGame(state, IDLE_INPUT, 0.05);
  assert.ok(events.includes('energy_pickup'));
  assert.ok(state.player.energyBoostTimer > 0);
  const multAfter = computePlayerSpeedMultiplier(state.player.stamina, state.player.energyBoostTimer);
  assert.ok(Math.abs(multAfter - multBefore * 1.5) < 1e-6);
  assert.equal(state.toast?.text, ENERGY_TOAST_MESSAGE);
});

test('Amos 1, 2, 3 implement distinct Pac-Man targeting rules', () => {
  const state = createInitialGameState('playing', 1, 7);
  state.player.x = 12.5;
  state.player.y = 9.5;
  state.player.dir = 'right';
  state.amosList[0].x = 10.5;
  state.amosList[0].y = 9.5;

  const t1 = computeAmosChaseTarget(1, state.player, state.amosList[0], state.maze);
  const t2 = computeAmosChaseTarget(2, state.player, state.amosList[0], state.maze);
  const t3 = computeAmosChaseTarget(3, state.player, state.amosList[0], state.maze);

  assert.deepEqual(t1, { col: 12, row: 9 });
  assert.ok(t2.col >= 13, 'Amos 2 should mirror Amos 1 across Jiaqi to the right');
  assert.ok(t3.col >= 14, 'Amos 3 should target ahead of Jiaqi facing right');
});

test('Chase lasts 15 seconds then switches to 5 seconds Retreat, then back to Chase', () => {
  const state = createInitialGameState('playing', 1, 99);
  state.player.invulnTimer = 999;
  assert.equal(state.chasePhase, 'chase');
  assert.equal(state.phaseTimer, CHASE_DURATION);

  for (let i = 0; i < 302; i++) {
    stepGame(state, IDLE_INPUT, 0.05);
  }
  assert.equal(state.chasePhase, 'retreat');
  assert.ok(state.phaseTimer <= RETREAT_DURATION && state.phaseTimer > 4.5);

  for (let i = 0; i < 102; i++) {
    stepGame(state, IDLE_INPUT, 0.05);
  }
  assert.equal(state.chasePhase, 'chase');
  assert.ok(state.phaseTimer <= CHASE_DURATION && state.phaseTimer > 14.5);
});

test('Player survives first 4 seconds with zero input at full HP', () => {
  const state = createInitialGameState('playing', 1, 42);
  for (let i = 0; i < 80; i++) {
    stepGame(state, IDLE_INPUT, 0.05);
  }
  assert.equal(state.screen, 'playing');
  assert.equal(state.player.hp, PLAYER_MAX_HP);
});

test('Getting caught deducts 5 HP, rewinds to 3 seconds prior position, and displays exact toast', () => {
  const state = createInitialGameState('playing', 1, 15);
  const startX = state.player.x;
  const startY = state.player.y;

  const moveRight: InputState = { ...IDLE_INPUT, right: true };
  for (let i = 0; i < 64; i++) {
    stepGame(state, moveRight, 0.05);
  }

  state.amosList[0].x = state.player.x;
  state.amosList[0].y = state.player.y;
  state.player.invulnTimer = 0;

  const events = stepGame(state, IDLE_INPUT, 0.05);
  assert.ok(events.includes('caught'));
  assert.equal(state.player.hp, PLAYER_MAX_HP - CAUGHT_DAMAGE);
  assert.equal(state.toast?.text, CAUGHT_TOAST_MESSAGE);
  assert.ok(
    Math.hypot(state.player.x - startX, state.player.y - startY) < 1.5,
    `Expected rewind near (${startX}, ${startY}), got (${state.player.x}, ${state.player.y})`
  );
});

test('Reaching 0 HP triggers defeat with exact collapse message', () => {
  const state = createInitialGameState('playing', 2, 23);
  state.player.hp = 5;
  state.player.invulnTimer = 0;
  state.amosList[0].x = state.player.x;
  state.amosList[0].y = state.player.y;

  const events = stepGame(state, IDLE_INPUT, 0.05);
  assert.ok(events.includes('defeat'));
  assert.equal(state.player.hp, 0);
  assert.equal(state.screen, 'gameover');
  assert.equal(state.outcome, 'defeat');
  assert.equal(state.defeatReason, DEFEAT_MESSAGE);
});

test('Collecting all 3 keys unlocks the exit and stepping onto exit wins the stage', () => {
  const state = createInitialGameState('playing', 2, 31);
  state.amosList[0].x = 1.5;
  state.amosList[0].y = 1.5;
  state.amosList[1].x = 23.5;
  state.amosList[1].y = 1.5;
  state.amosList[2].x = 1.5;
  state.amosList[2].y = 17.5;

  for (const key of state.keys) {
    state.player.x = key.col + 0.5;
    state.player.y = key.row + 0.5;
    stepGame(state, IDLE_INPUT, 0.05);
  }
  assert.equal(state.keysCollected, 3);

  state.player.x = state.maze.exitTile.col + 0.5;
  state.player.y = state.maze.exitTile.row + 0.5;
  const events = stepGame(state, IDLE_INPUT, 0.05);
  assert.ok(events.includes('victory'));
  assert.equal(state.screen, 'gameover');
  assert.equal(state.outcome, 'victory');
});

test('Stationary board layout fits entire 25x19 maze cleanly across phone, tablet, iPad Pro, and desktop', () => {
  const viewports: Array<[number, number, string]> = [
    [390, 844, 'Phone Portrait'],
    [768, 1024, 'iPad Portrait'],
    [1024, 768, 'iPad Landscape'],
    [1180, 820, 'iPad Air Landscape'],
    [1366, 1024, 'iPad Pro Landscape'],
    [1440, 900, 'Desktop'],
  ];
  for (const [w, h, label] of viewports) {
    const layout = computeStationaryBoardLayout(w, h, 25, 19, true);
    assert.ok(layout.tilePx >= 12, `${label} tilePx too small: ${layout.tilePx}`);
    assert.ok(layout.originX >= 0 && layout.originX + layout.worldW <= w, `${label} overflows horizontally`);
    assert.ok(layout.originY >= 0 && layout.originY + layout.worldH <= h, `${label} overflows vertically`);
  }
});

test('Virtual joystick matches desktop keyboard speed 1:1 even at sloppy thumb angles', () => {
  const kbState = createInitialGameState('playing', 1, 42);
  const joyState = createInitialGameState('playing', 1, 42);

  // Run 10 frames straight right on keyboard vs angled 28-deg right-down on virtual joystick
  const kbInput: InputState = { ...IDLE_INPUT, right: true };
  const angledJoyInput: InputState = { ...IDLE_INPUT, joyDx: 0.88, joyDy: 0.47 };

  for (let i = 0; i < 10; i++) {
    stepGame(kbState, kbInput, 0.05);
    stepGame(joyState, angledJoyInput, 0.05);
  }

  assert.ok(
    Math.abs(joyState.player.x - kbState.player.x) < 0.01,
    `Joystick X (${joyState.player.x.toFixed(3)}) should match keyboard X (${kbState.player.x.toFixed(3)})`
  );
  assert.ok(
    Math.abs(joyState.player.y - kbState.player.y) < 0.01,
    `Joystick should self-center cleanly like keyboard without rubbing wall`
  );
});
