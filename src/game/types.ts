export type Direction = 'up' | 'down' | 'left' | 'right';

export interface Vec2 {
  x: number;
  y: number;
}

export interface GridPos {
  col: number;
  row: number;
}

export type StageId = 1 | 2;

export enum TileType {
  FloorHallway = 0,
  WallClassroom = 1,
  WallLocker = 2,
  WallPlant = 3,
  FloorCourtyard = 4,
  ExitGate = 5,
  WallDesk = 6,      // Stage 1: Classroom desks / Stage 2: Bus stop bench
  WallVending = 7,   // Stage 1: Campus vending machine / Stage 2: Sunset street vending machine
  WallBulletin = 8,  // Stage 1: Campus bulletin board / Stage 2: Traffic bollard & crosswalk sign
}

export type AmosId = 1 | 2 | 3;

export type ChasePhase = 'chase' | 'retreat';

export type GameScreenState = 'title' | 'playing' | 'paused' | 'gameover';

export type GameOutcome = 'none' | 'victory' | 'defeat';

export type ItemKind = 'heart' | 'chocolate' | 'energy';

export interface CollectibleItem {
  id: number;
  kind: ItemKind;
  col: number;
  row: number;
  collected: boolean;
  bobOffset: number;
}

export interface PlayerEntity {
  x: number; // Continuous tile coordinates (center of tile is col + 0.5)
  y: number;
  dir: Direction;
  moving: boolean;
  walkCycle: number;
  hp: number;
  maxHp: number;
  stamina: number;
  maxStamina: number;
  energyBoostTimer: number;
  invulnTimer: number;
  hitFlashTimer: number;
}

export interface AmosEntity {
  id: AmosId;
  name: string;
  roleLabel: string;
  x: number;
  y: number;
  dir: Direction;
  targetTile: GridPos;
  walkCycle: number;
  speed: number;
  stunTimer: number;
  spawnTile: GridPos;
}

export interface KeyItem {
  id: number;
  col: number;
  row: number;
  collected: boolean;
  bobOffset: number;
}

export interface PositionSnapshot {
  time: number;
  x: number;
  y: number;
  dir: Direction;
}

export interface ToastNotice {
  id: number;
  text: string;
  tone: 'alert' | 'key' | 'info' | 'unlock' | 'heal' | 'boost';
  timer: number;
  duration: number;
}

export interface Particle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
}

export interface MazeData {
  stage: StageId;
  seed: number;
  width: number;
  height: number;
  tiles: TileType[];
  playerSpawn: GridPos;
  amosSpawns: [GridPos, GridPos, GridPos];
  exitTile: GridPos;
  keyCandidates: [GridPos[], GridPos[], GridPos[]];
}

export interface InputState {
  up: boolean;
  down: boolean;
  left: boolean;
  right: boolean;
  /** Analog direction vector from virtual joystick on mobile/tablet (-1..1) */
  joyDx: number;
  joyDy: number;
}

export type GameEventType =
  | 'key_pickup'
  | 'heart_pickup'
  | 'chocolate_pickup'
  | 'energy_pickup'
  | 'exit_unlock'
  | 'caught'
  | 'phase_retreat'
  | 'phase_chase'
  | 'exit_locked_bump'
  | 'victory'
  | 'defeat'
  | 'footstep';

export interface HudSnapshot {
  screen: GameScreenState;
  outcome: GameOutcome;
  stage: StageId;
  hp: number;
  maxHp: number;
  stamina: number;
  maxStamina: number;
  speedMultiplier: number;
  energyBoostTimer: number;
  keysCollected: number;
  totalKeys: number;
  chasePhase: ChasePhase;
  phaseTimer: number;
  elapsedTime: number;
  timesCaught: number;
  exploredPercent: number;
  toast: ToastNotice | null;
  defeatReason: string;
}

export interface GameState {
  screen: GameScreenState;
  outcome: GameOutcome;
  stage: StageId;
  maze: MazeData;
  explored: Uint8Array;
  exploredCount: number;
  walkableCount: number;
  player: PlayerEntity;
  amosList: [AmosEntity, AmosEntity, AmosEntity];
  keys: KeyItem[];
  items: CollectibleItem[];
  keysCollected: number;
  chasePhase: ChasePhase;
  phaseTimer: number;
  elapsedTime: number;
  timesCaught: number;
  history: PositionSnapshot[];
  toast: ToastNotice | null;
  nextToastId: number;
  hitstopTimer: number;
  shakeTrauma: number;
  footstepAccum: number;
  lockedBumpCooldown: number;
  particles: Particle[];
  particleCursor: number;
  events: GameEventType[];
  defeatReason: string;
}
