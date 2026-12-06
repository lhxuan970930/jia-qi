import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CAUGHT_DAMAGE,
  CAUGHT_TOAST_MESSAGE,
  CHASE_DURATION,
  createInitialGameState,
  DEFEAT_MESSAGE,
  PLAYER_MAX_HP,
  RETREAT_DURATION,
  stepGame,
} from './engine';
import { computeAmosChaseTarget } from './ai';
import { computeDistanceMap } from './maze';
import { InputState } from './types';

const IDLE_INPUT: InputState = {
  up: false,
  down: false,
  left: false,
  right: false,
  dragDx: 0,
  dragDy: 0,
};

test('Stage 1 maze connects player spawn to all 3 Amos corners, 3 keys, and exit', () => {
  const state = createInitialGameState('playing', 42);
  const dist = computeDistanceMap(state.maze, state.maze.playerSpawn);

  assert.equal(state.keys.length, 3);
  for (const key of state.keys) {
    const d = dist[key.row * state.maze.width + key.col];
    assert.ok(Number.isFinite(d) && d >= 8, `Key ${key.id} must be reachable and far from spawn`);
  }

  for (const amos of state.amosList) {
    const col = Math.floor(amos.x);
    const row = Math.floor(amos.y);
    const d = dist[row * state.maze.width + col];
    assert.ok(Number.isFinite(d) && d >= 10, `${amos.name} must start in a distant reachable corner`);
  }

  const exitDist = dist[state.maze.exitTile.row * state.maze.width + state.maze.exitTile.col];
  assert.ok(Number.isFinite(exitDist) && exitDist >= 10, 'Exit gate must be reachable');
});

test('Amos 1, 2, 3 implement distinct Pac-Man targeting rules', () => {
  const state = createInitialGameState('playing', 7);
  // Place Jiaqi at (12.5, 9.5) facing right, Amos 1 at (10.5, 9.5)
  state.player.x = 12.5;
  state.player.y = 9.5;
  state.player.dir = 'right';
  state.amosList[0].x = 10.5;
  state.amosList[0].y = 9.5;

  const t1 = computeAmosChaseTarget(1, state.player, state.amosList[0], state.maze);
  const t2 = computeAmosChaseTarget(2, state.player, state.amosList[0], state.maze);
  const t3 = computeAmosChaseTarget(3, state.player, state.amosList[0], state.maze);

  // Amos 1 targets player tile directly (12, 9)
  assert.deepEqual(t1, { col: 12, row: 9 });
  // Amos 2 targets symmetric reflection across player: 2*(12,9) - (10,9) = (14,9)
  assert.deepEqual(t2, { col: 14, row: 9 });
  // Amos 3 targets 4 tiles ahead of player facing right: (12+4, 9) = (16, 9)
  assert.deepEqual(t3, { col: 16, row: 9 });
});

test('Chase lasts 15 seconds then switches to 5 seconds Retreat, then back to Chase', () => {
  const state = createInitialGameState('playing', 99);
  state.player.invulnTimer = 999; // Isolate phase timer from caught hitstop
  assert.equal(state.chasePhase, 'chase');
  assert.equal(state.phaseTimer, CHASE_DURATION);

  // Advance 15.1s in 0.05s steps
  for (let i = 0; i < 302; i++) {
    stepGame(state, IDLE_INPUT, 0.05);
  }
  assert.equal(state.chasePhase, 'retreat');
  assert.ok(state.phaseTimer <= RETREAT_DURATION && state.phaseTimer > 4.5);

  // Advance 5.1s -> back to chase
  for (let i = 0; i < 102; i++) {
    stepGame(state, IDLE_INPUT, 0.05);
  }
  assert.equal(state.chasePhase, 'chase');
  assert.ok(state.phaseTimer <= CHASE_DURATION && state.phaseTimer > 14.5);
});

test('Player survives first 5 seconds with zero input at full HP', () => {
  const state = createInitialGameState('playing', 42);
  for (let i = 0; i < 100; i++) {
    stepGame(state, IDLE_INPUT, 0.05);
  }
  assert.equal(state.screen, 'playing');
  assert.equal(state.player.hp, PLAYER_MAX_HP);
});

test('During Retreat phase, Amos actively moves away from Jiaqi', () => {
  const state = createInitialGameState('playing', 11);
  state.chasePhase = 'retreat';
  state.phaseTimer = RETREAT_DURATION;

  // Put Amos 1 near the courtyard left entrance (9.5, 9.5), Jiaqi at (12.5, 9.5)
  state.player.x = 12.5;
  state.player.y = 9.5;
  state.amosList[0].x = 9.5;
  state.amosList[0].y = 9.5;
  state.amosList[0].dir = 'right';

  const startDist = Math.hypot(state.amosList[0].x - state.player.x, state.amosList[0].y - state.player.y);
  for (let i = 0; i < 20; i++) {
    stepGame(state, IDLE_INPUT, 0.05);
  }
  const endDist = Math.hypot(state.amosList[0].x - state.player.x, state.amosList[0].y - state.player.y);
  assert.ok(endDist > startDist, `Expected retreating Amos to increase distance (${startDist} -> ${endDist})`);
});

test('Getting caught deducts 5 HP, rewinds to 3 seconds prior position, and displays exact toast', () => {
  const state = createInitialGameState('playing', 15);
  const startX = state.player.x;
  const startY = state.player.y;

  // Walk right for 3.2 seconds
  const moveRight: InputState = { ...IDLE_INPUT, right: true };
  for (let i = 0; i < 64; i++) {
    stepGame(state, moveRight, 0.05);
  }
  const movedX = state.player.x;
  assert.ok(movedX > startX + 1.5, 'Jiaqi should have moved away from spawn');

  // Force Amos 1 directly onto Jiaqi's position to simulate getting caught
  state.amosList[0].x = state.player.x;
  state.amosList[0].y = state.player.y;
  state.player.invulnTimer = 0;

  const events = stepGame(state, IDLE_INPUT, 0.05);
  assert.ok(events.includes('caught'));
  assert.equal(state.player.hp, PLAYER_MAX_HP - CAUGHT_DAMAGE);
  assert.equal(state.toast?.text, CAUGHT_TOAST_MESSAGE);
  // Position should have rewound close to startX (3s earlier)
  assert.ok(
    Math.hypot(state.player.x - startX, state.player.y - startY) < 1.2,
    `Expected rewind near (${startX}, ${startY}), got (${state.player.x}, ${state.player.y})`
  );
});

test('Reaching 0 HP triggers defeat with exact collapse message', () => {
  const state = createInitialGameState('playing', 23);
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

test('Collecting all 3 keys unlocks the exit and stepping onto exit wins Stage 1', () => {
  const state = createInitialGameState('playing', 31);
  // Move Amos far away so they don't interfere
  state.amosList[0].x = 1.5;
  state.amosList[0].y = 1.5;
  state.amosList[1].x = 23.5;
  state.amosList[1].y = 1.5;
  state.amosList[2].x = 1.5;
  state.amosList[2].y = 17.5;

  // Stepping onto exit before 3 keys should not win
  state.player.x = state.maze.exitTile.col + 0.5;
  state.player.y = state.maze.exitTile.row + 0.5;
  stepGame(state, IDLE_INPUT, 0.05);
  assert.equal(state.screen, 'playing');

  // Pick up all 3 keys
  for (const key of state.keys) {
    state.player.x = key.col + 0.5;
    state.player.y = key.row + 0.5;
    stepGame(state, IDLE_INPUT, 0.05);
  }
  assert.equal(state.keysCollected, 3);

  // Step onto exit again -> Victory
  state.player.x = state.maze.exitTile.col + 0.5;
  state.player.y = state.maze.exitTile.row + 0.5;
  const events = stepGame(state, IDLE_INPUT, 0.05);
  assert.ok(events.includes('victory'));
  assert.equal(state.screen, 'gameover');
  assert.equal(state.outcome, 'victory');
});

test('Fog of war progressively expands explored tiles as map scrolls', () => {
  const state = createInitialGameState('playing', 55);
  const initialExplored = state.exploredCount;
  assert.ok(initialExplored > 0, 'Initial area around Jiaqi should be revealed');

  const moveRight: InputState = { ...IDLE_INPUT, right: true };
  for (let i = 0; i < 40; i++) {
    stepGame(state, moveRight, 0.05);
  }
  assert.ok(
    state.exploredCount > initialExplored,
    `Explored tile count should grow (${initialExplored} -> ${state.exploredCount})`
  );
});
