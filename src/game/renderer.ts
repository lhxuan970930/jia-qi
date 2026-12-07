import { VISION_RADIUS_TILES } from './engine';
import { isWalkableTile } from './maze';
import {
  createTileAtlasForStage,
  drawAmosPixelSprite,
  drawJiaqiPixelSprite,
  drawPixelChocolate,
  drawPixelEnergyDrink,
  drawPixelHeart,
  drawPixelKey,
  getTileCanvas,
  TileAtlas,
} from './sprites';
import { AmosEntity, Direction, GameState, StageId } from './types';

interface BoardLayout {
  tilePx: number;
  originX: number;
  originY: number;
  worldW: number;
  worldH: number;
}

/**
 * Computes a 100% stationary maze rectangle fitted cleanly into the viewport so the walls NEVER move —
 * only Jiaqi and Amos move across the corridors on desktop, tablet, and mobile!
 */
export function computeStationaryBoardLayout(
  viewW: number,
  viewH: number,
  mazeCols: number,
  mazeRows: number,
  hasTouchJoystick: boolean
): BoardLayout {
  const isPortrait = viewH > viewW;

  let padLeft = 16;
  let padRight = 16;
  let padTop = 16;
  let padBottom = 16;

  if (isPortrait) {
    // Phones & portrait tablets (e.g. 390x844, 768x1024): HUD at top, joystick at bottom
    padLeft = viewW < 500 ? 8 : 16;
    padRight = viewW < 500 ? 8 : 16;
    padTop = viewW < 500 ? 174 : 200;
    padBottom = hasTouchJoystick ? 156 : 20;
  } else if (viewW >= 960) {
    // Landscape tablets (1024x768, 1180x820, 1366x1024) & desktop (1440x900):
    // Reserve dedicated side columns so top-left minimap, bottom-left joystick, and top-right HUD never cover the maze
    padLeft = viewW < 1120 ? 156 : 216;
    padRight = viewW < 1120 ? 228 : 258;
    padTop = 20;
    padBottom = 20;
  } else {
    // Compact landscape phones (< 960px wide)
    padLeft = hasTouchJoystick ? 148 : 136;
    padRight = 192;
    padTop = 12;
    padBottom = 12;
  }

  const availW = Math.max(200, viewW - padLeft - padRight);
  const availH = Math.max(150, viewH - padTop - padBottom);

  const rawTile = Math.floor(Math.min(availW / mazeCols, availH / mazeRows));
  const tilePx = Math.max(12, Math.min(46, rawTile));

  const worldW = mazeCols * tilePx;
  const worldH = mazeRows * tilePx;

  const originX = Math.floor(padLeft + (availW - worldW) / 2);
  const originY = Math.floor(padTop + (availH - worldH) / 2);

  return { tilePx, originX, originY, worldW, worldH };
}

export class CampusRenderer {
  private atlases: Record<StageId, TileAtlas>;
  private jiaqiBuf: HTMLCanvasElement;
  private jiaqiCtx: CanvasRenderingContext2D;
  private amosBuf: HTMLCanvasElement;
  private amosCtx: CanvasRenderingContext2D;

  // Pre-baked circular radial white mist buffer centered around Jiaqi's moving screen position
  private fogRingBuf: HTMLCanvasElement;
  private fogRingCtx: CanvasRenderingContext2D;
  private fogRingStage: StageId | null = null;
  private fogRingTilePx = 0;
  private fogRingSize = 0;

  constructor() {
    this.atlases = {
      1: createTileAtlasForStage(1),
      2: createTileAtlasForStage(2),
    };

    this.jiaqiBuf = document.createElement('canvas');
    this.jiaqiBuf.width = 16;
    this.jiaqiBuf.height = 24;
    this.jiaqiCtx = this.jiaqiBuf.getContext('2d')!;
    this.jiaqiCtx.imageSmoothingEnabled = false;

    this.amosBuf = document.createElement('canvas');
    this.amosBuf.width = 16;
    this.amosBuf.height = 26;
    this.amosCtx = this.amosBuf.getContext('2d')!;
    this.amosCtx.imageSmoothingEnabled = false;

    this.fogRingBuf = document.createElement('canvas');
    this.fogRingCtx = this.fogRingBuf.getContext('2d')!;
  }

  private getWalkFrame(moving: boolean, walkCycle: number): number {
    if (!moving) return 0;
    const phase = Math.floor(walkCycle) % 4;
    if (phase === 1) return 1;
    if (phase === 3) return 2;
    return 0;
  }

  private getFogColor(stage: StageId): { solid: string; rgb: string } {
    return stage === 2
      ? { solid: '#F7EFE6', rgb: '247, 239, 230' }
      : { solid: '#F7F5F0', rgb: '247, 245, 240' };
  }

  private ensureFogRingCache(stage: StageId, tilePx: number): void {
    const outerR = Math.max(24, Math.ceil(tilePx * (VISION_RADIUS_TILES + 1.1)));
    const size = outerR * 2;
    if (this.fogRingStage === stage && this.fogRingTilePx === tilePx && this.fogRingSize === size) {
      return;
    }

    this.fogRingStage = stage;
    this.fogRingTilePx = tilePx;
    this.fogRingSize = size;
    this.fogRingBuf.width = size;
    this.fogRingBuf.height = size;

    const cx = outerR;
    const cy = outerR;
    const innerR = Math.max(8, tilePx * (VISION_RADIUS_TILES - 0.9));
    const { rgb } = this.getFogColor(stage);

    const fctx = this.fogRingCtx;
    fctx.clearRect(0, 0, size, size);
    const grad = fctx.createRadialGradient(cx, cy, innerR, cx, cy, outerR);
    grad.addColorStop(0, `rgba(${rgb}, 0)`);
    grad.addColorStop(0.55, `rgba(${rgb}, 0.16)`);
    grad.addColorStop(0.84, `rgba(${rgb}, 0.28)`);
    grad.addColorStop(1, `rgba(${rgb}, 0)`);
    fctx.fillStyle = grad;
    fctx.fillRect(0, 0, size, size);
  }

  /**
   * Renders the full stationary maze where walls NEVER shift — Jiaqi and Amos move freely
   * inside the fixed campus / after-school maze across desktop, tablet, and mobile viewports.
   */
  public renderMainViewport(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    state: GameState,
    nowSec: number,
    hasTouchJoystick = false
  ): void {
    ctx.imageSmoothingEnabled = false;

    const { maze, player, keys, items, amosList, explored, stage } = state;
    const atlas = this.atlases[stage];
    const isTitle = state.screen === 'title';
    const exitUnlocked = state.keysCollected >= keys.length;
    const fogColor = this.getFogColor(stage);

    ctx.fillStyle = fogColor.solid;
    ctx.fillRect(0, 0, width, height);

    const layout = computeStationaryBoardLayout(
      width,
      height,
      maze.width,
      maze.height,
      !isTitle && hasTouchJoystick
    );
    const { tilePx, worldW, worldH } = layout;

    const shakeMag = state.shakeTrauma * state.shakeTrauma * Math.max(5, tilePx * 0.22);
    const shakeX = shakeMag > 0.2 ? Math.sin(nowSec * 67) * shakeMag : 0;
    const shakeY = shakeMag > 0.2 ? Math.cos(nowSec * 53) * shakeMag : 0;

    // Stationary maze origin (only shakes briefly on hit; never scrolls with player movement!)
    const worldOriginX = layout.originX + Math.round(shakeX);
    const worldOriginY = layout.originY + Math.round(shakeY);

    const playerScreenX = Math.round(worldOriginX + player.x * tilePx);
    const playerScreenY = Math.round(worldOriginY + player.y * tilePx);

    // Crisp stationary board frame so the fixed campus maze boundaries are always anchored on screen
    if (!isTitle) {
      ctx.fillStyle = stage === 2 ? '#EFE2D3' : '#EBE4D6';
      ctx.fillRect(worldOriginX - 4, worldOriginY - 4, worldW + 8, worldH + 8);
      ctx.strokeStyle = stage === 2 ? '#7C4D35' : '#5C4432';
      ctx.lineWidth = 3;
      ctx.strokeRect(worldOriginX - 3, worldOriginY - 3, worldW + 6, worldH + 6);
    }

    // 1. Draw Campus / After-School Map Tiles
    const visSkipSq = (VISION_RADIUS_TILES + 1.25) ** 2;
    for (let row = 0; row < maze.height; row++) {
      for (let col = 0; col < maze.width; col++) {
        const idx = row * maze.width + col;
        if (!isTitle) {
          const dx = col + 0.5 - player.x;
          const dy = row + 0.5 - player.y;
          if (explored[idx] === 0 && dx * dx + dy * dy > visSkipSq) {
            continue;
          }
        }

        const tileImg = getTileCanvas(atlas, maze.tiles[idx], exitUnlocked);
        ctx.drawImage(
          tileImg,
          worldOriginX + col * tilePx,
          worldOriginY + row * tilePx,
          tilePx,
          tilePx
        );
      }
    }

    // Glowing exit beacon when unlocked
    if (exitUnlocked) {
      const ex = worldOriginX + (maze.exitTile.col + 0.5) * tilePx;
      const ey = worldOriginY + (maze.exitTile.row + 0.5) * tilePx;
      const pulse = 0.24 + 0.14 * Math.sin(nowSec * 5);
      ctx.fillStyle =
        stage === 2
          ? `rgba(251, 191, 36, ${pulse.toFixed(2)})`
          : `rgba(74, 222, 128, ${pulse.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(ex, ey, tilePx * 0.65, 0, Math.PI * 2);
      ctx.fill();
    }

    // 2. Draw Uncollected Golden Keys
    const itemScale = Math.max(0.85, (tilePx / 44) * 2.0);
    const keyScale = Math.max(0.95, (tilePx / 44) * 2.3);

    for (const key of keys) {
      if (key.collected) continue;
      const kIdx = key.row * maze.width + key.col;
      const dist = Math.hypot(key.col + 0.5 - player.x, key.row + 0.5 - player.y);
      if (!isTitle && explored[kIdx] === 0 && dist > VISION_RADIUS_TILES + 0.8) continue;

      const kx = worldOriginX + key.col * tilePx;
      const ky = worldOriginY + key.row * tilePx;
      const bob = Math.sin(nowSec * 4.2 + key.bobOffset) * Math.max(1.5, tilePx * 0.08);

      ctx.fillStyle = 'rgba(74, 55, 40, 0.22)';
      ctx.beginPath();
      ctx.ellipse(
        kx + tilePx * 0.5,
        ky + tilePx * 0.76,
        tilePx * 0.2,
        tilePx * 0.08,
        0,
        0,
        Math.PI * 2
      );
      ctx.fill();

      drawPixelKey(
        ctx,
        kx + (tilePx - 16 * keyScale) / 2,
        ky + (tilePx - 16 * keyScale) / 2 + bob,
        keyScale
      );
    }

    // 3. Draw Collectible Items (Hearts, Chocolates, Energy Drinks)
    for (const item of items) {
      if (item.collected) continue;
      const iIdx = item.row * maze.width + item.col;
      const dist = Math.hypot(item.col + 0.5 - player.x, item.row + 0.5 - player.y);
      if (!isTitle && explored[iIdx] === 0 && dist > VISION_RADIUS_TILES + 0.8) continue;

      const ix = worldOriginX + item.col * tilePx;
      const iy = worldOriginY + item.row * tilePx;
      const bob = Math.sin(nowSec * 3.8 + item.bobOffset) * Math.max(1.2, tilePx * 0.07);

      ctx.fillStyle = 'rgba(74, 55, 40, 0.2)';
      ctx.beginPath();
      ctx.ellipse(
        ix + tilePx * 0.5,
        iy + tilePx * 0.78,
        tilePx * 0.18,
        tilePx * 0.07,
        0,
        0,
        Math.PI * 2
      );
      ctx.fill();

      const drawX = ix + (tilePx - 16 * itemScale) / 2;
      const drawY = iy + (tilePx - 16 * itemScale) / 2 + bob;

      if (item.kind === 'heart') {
        drawPixelHeart(ctx, drawX, drawY, itemScale);
      } else if (item.kind === 'chocolate') {
        drawPixelChocolate(ctx, drawX, drawY, itemScale);
      } else {
        drawPixelEnergyDrink(ctx, drawX, drawY, itemScale);
      }
    }

    // 4. Depth-sort characters (Jiaqi + 3 Amos) by Y
    type DrawActor =
      | { kind: 'jiaqi'; y: number }
      | { kind: 'amos'; y: number; amos: AmosEntity };

    const actors: DrawActor[] = [{ kind: 'jiaqi', y: player.y }];
    for (const amos of amosList) {
      const d = Math.hypot(amos.x - player.x, amos.y - player.y);
      if (isTitle || d <= VISION_RADIUS_TILES + 1.15) {
        actors.push({ kind: 'amos', y: amos.y, amos });
      }
    }
    actors.sort((a, b) => a.y - b.y);

    const charW = Math.max(18, Math.round(tilePx * 0.96));
    const jiaqiH = Math.round(charW * 1.5);
    const amosH = Math.round(charW * 1.62);
    const footOffset = Math.round(tilePx * 0.32);

    for (const actor of actors) {
      if (actor.kind === 'jiaqi') {
        const jFrame = this.getWalkFrame(player.moving, player.walkCycle);
        drawJiaqiPixelSprite(this.jiaqiCtx, player.dir as Direction, jFrame);

        const pxX = Math.round(playerScreenX - charW / 2);
        const pxY = Math.round(playerScreenY - jiaqiH + footOffset);

        if (player.energyBoostTimer > 0) {
          const auraPulse = 0.28 + 0.14 * Math.sin(nowSec * 9);
          ctx.fillStyle = `rgba(56, 189, 248, ${auraPulse.toFixed(2)})`;
          ctx.beginPath();
          ctx.ellipse(
            playerScreenX,
            playerScreenY + tilePx * 0.22,
            tilePx * 0.42,
            tilePx * 0.2,
            0,
            0,
            Math.PI * 2
          );
          ctx.fill();
        }

        ctx.fillStyle = 'rgba(62, 46, 36, 0.28)';
        ctx.beginPath();
        ctx.ellipse(
          playerScreenX,
          playerScreenY + tilePx * 0.25,
          tilePx * 0.27,
          tilePx * 0.11,
          0,
          0,
          Math.PI * 2
        );
        ctx.fill();

        const blinkOff = player.invulnTimer > 0 && Math.floor(nowSec * 14) % 2 === 0;
        if (!blinkOff) {
          ctx.drawImage(this.jiaqiBuf, pxX, pxY, charW, jiaqiH);
        }

        if (player.hitFlashTimer > 0) {
          ctx.fillStyle = `rgba(255, 110, 95, ${(player.hitFlashTimer * 2.2).toFixed(2)})`;
          ctx.beginPath();
          ctx.arc(playerScreenX, playerScreenY - tilePx * 0.2, tilePx * 0.5, 0, Math.PI * 2);
          ctx.fill();
        }
      } else {
        const amos = actor.amos;
        const aFrame = this.getWalkFrame(amos.stunTimer <= 0, amos.walkCycle);
        drawAmosPixelSprite(
          this.amosCtx,
          amos.id,
          amos.dir,
          aFrame,
          state.chasePhase === 'retreat'
        );

        const sx = Math.round(worldOriginX + amos.x * tilePx);
        const sy = Math.round(worldOriginY + amos.y * tilePx);

        ctx.fillStyle = 'rgba(42, 32, 28, 0.3)';
        ctx.beginPath();
        ctx.ellipse(
          sx,
          sy + tilePx * 0.27,
          tilePx * 0.3,
          tilePx * 0.12,
          0,
          0,
          Math.PI * 2
        );
        ctx.fill();

        ctx.drawImage(
          this.amosBuf,
          Math.round(sx - charW / 2),
          Math.round(sy - amosH + footOffset),
          charW,
          amosH
        );

        if (tilePx >= 24) {
          const tag = amos.id === 1 ? 'Amos①' : amos.id === 2 ? 'Amos②' : 'Amos③';
          ctx.font = 'bold 10px "Noto Sans TC", sans-serif';
          ctx.textAlign = 'center';
          ctx.fillStyle = 'rgba(28, 22, 18, 0.76)';
          ctx.fillRect(Math.round(sx - 21), Math.round(sy - amosH + footOffset - 14), 42, 13);
          ctx.fillStyle = state.chasePhase === 'retreat' ? '#93D5FF' : '#FFF7EB';
          ctx.fillText(tag, sx, Math.round(sy - amosH + footOffset - 4));
        }
      }
    }

    // 5. Pooled Particles
    for (let i = 0; i < state.particles.length; i++) {
      const p = state.particles[i];
      if (!p.active) continue;
      const alpha = Math.max(0, p.life / p.maxLife);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      const pxPos = Math.round(worldOriginX + p.x * tilePx);
      const pyPos = Math.round(worldOriginY + p.y * tilePx);
      const pSize = Math.max(2, Math.round((p.size * tilePx) / 44));
      ctx.fillRect(pxPos - pSize / 2, pyPos - pSize / 2, pSize, pSize);
    }
    ctx.globalAlpha = 1;

    // 6. White Fog of War centered on Jiaqi's moving screen position!
    if (!isTitle) {
      this.renderWhiteFogOfWar(
        ctx,
        width,
        height,
        state,
        tilePx,
        worldOriginX,
        worldOriginY,
        playerScreenX,
        playerScreenY,
        nowSec
      );
    }

    // 7. Low-HP subtle peripheral border pulse
    if (state.screen === 'playing' && player.hp <= 15 && player.hp > 0) {
      const pulse = 0.14 + 0.08 * Math.sin(nowSec * 5.5);
      ctx.strokeStyle = `rgba(210, 52, 42, ${pulse.toFixed(2)})`;
      ctx.lineWidth = 20;
      ctx.strokeRect(0, 0, width, height);
    }
  }

  private renderWhiteFogOfWar(
    ctx: CanvasRenderingContext2D,
    _width: number,
    _height: number,
    state: GameState,
    tilePx: number,
    worldOriginX: number,
    worldOriginY: number,
    playerScreenX: number,
    playerScreenY: number,
    nowSec: number
  ): void {
    const { maze, explored, player, stage } = state;
    const { solid, rgb } = this.getFogColor(stage);
    const worldW = maze.width * tilePx;
    const worldH = maze.height * tilePx;

    ctx.save();
    ctx.beginPath();
    ctx.rect(worldOriginX, worldOriginY, worldW, worldH);
    ctx.clip();

    // Unexplored tiles stay covered in white fog; already-explored walls & corridors stay
    // clearly visible beneath a light translucent veil so the stationary maze never looks like it moves!
    for (let row = 0; row < maze.height; row++) {
      for (let col = 0; col < maze.width; col++) {
        const idx = row * maze.width + col;
        const dx = col + 0.5 - player.x;
        const dy = row + 0.5 - player.y;
        const dist = Math.hypot(dx, dy);

        const tx = worldOriginX + col * tilePx;
        const ty = worldOriginY + row * tilePx;

        if (explored[idx] === 0) {
          ctx.fillStyle = solid;
          ctx.fillRect(tx, ty, tilePx + 1, tilePx + 1);
        } else if (dist > VISION_RADIUS_TILES - 0.25) {
          const t = Math.min(1, (dist - (VISION_RADIUS_TILES - 0.25)) / 1.4);
          const alpha = 0.34 * t;
          ctx.fillStyle = `rgba(${rgb}, ${alpha.toFixed(2)})`;
          ctx.fillRect(tx, ty, tilePx + 1, tilePx + 1);
        }
      }
    }

    // Soft feathered white mist ring around Jiaqi's active vision boundary
    this.ensureFogRingCache(stage, tilePx);
    const half = this.fogRingSize / 2;
    const rx = Math.round(playerScreenX - half);
    const ry = Math.round(playerScreenY - half);
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(this.fogRingBuf, rx, ry, this.fogRingSize, this.fogRingSize);
    ctx.imageSmoothingEnabled = false;

    // Gentle pixel mist wisps around the fog edge
    ctx.fillStyle = 'rgba(255, 255, 255, 0.36)';
    const outerR = tilePx * (VISION_RADIUS_TILES + 0.85);
    const puffScale = Math.max(0.45, tilePx / 44);
    const drift = nowSec * 14;
    for (let i = 0; i < 8; i++) {
      const angle = (i / 8) * Math.PI * 2 + nowSec * 0.08;
      const distR = outerR * (0.86 + 0.14 * Math.sin(i * 2.3 + nowSec * 0.5));
      const mx = Math.round(
        playerScreenX + Math.cos(angle) * distR + Math.sin(drift * 0.06 + i) * 10 * puffScale
      );
      const my = Math.round(playerScreenY + Math.sin(angle) * distR);
      const w1 = Math.round(36 * puffScale);
      const h1 = Math.round(9 * puffScale);
      ctx.fillRect(mx - w1 / 2, my - h1 / 2, w1, h1);
    }

    ctx.restore();
  }

  /**
   * Renders the Top-Left Rectangular Black Minimap:
   * Shows ONLY Jiaqi, 3 Amos, 3 Keys, Exit, and progressively expanding explored corridors!
   */
  public renderMinimap(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    state: GameState,
    nowSec: number
  ): void {
    const { maze, explored, player, amosList, keys } = state;
    ctx.imageSmoothingEnabled = false;

    ctx.fillStyle = '#090B10';
    ctx.fillRect(0, 0, width, height);

    const padX = 8;
    const padY = 8;
    const cellW = (width - padX * 2) / maze.width;
    const cellH = (height - padY * 2) / maze.height;

    for (let row = 0; row < maze.height; row++) {
      for (let col = 0; col < maze.width; col++) {
        const idx = row * maze.width + col;
        if (explored[idx] === 0) continue;

        const walkable = isWalkableTile(maze.tiles[idx]);
        ctx.fillStyle = walkable ? '#283042' : '#151924';
        ctx.fillRect(
          Math.floor(padX + col * cellW),
          Math.floor(padY + row * cellH),
          Math.ceil(cellW),
          Math.ceil(cellH)
        );
      }
    }

    const exitUnlocked = state.keysCollected >= keys.length;
    const ex = padX + (maze.exitTile.col + 0.5) * cellW;
    const ey = padY + (maze.exitTile.row + 0.5) * cellH;
    const exitGlow = exitUnlocked && Math.floor(nowSec * 4) % 2 === 0;
    ctx.fillStyle = exitUnlocked ? (exitGlow ? '#86EFAC' : '#34D399') : '#2DD4BF';
    ctx.fillRect(Math.round(ex - 4), Math.round(ey - 4), 8, 8);
    ctx.strokeStyle = '#090B10';
    ctx.lineWidth = 1;
    ctx.strokeRect(Math.round(ex - 4) + 0.5, Math.round(ey - 4) + 0.5, 7, 7);

    for (const key of keys) {
      if (key.collected) continue;
      const kx = padX + (key.col + 0.5) * cellW;
      const ky = padY + (key.row + 0.5) * cellH;
      ctx.fillStyle = '#FACC15';
      ctx.fillRect(Math.round(kx - 3), Math.round(ky - 3), 6, 6);
      ctx.fillStyle = '#FEF9C3';
      ctx.fillRect(Math.round(kx - 1), Math.round(ky - 1), 2, 2);
    }

    const amosColors: Record<1 | 2 | 3, string> = {
      1: '#D97757',
      2: '#F43F5E',
      3: '#60A5FA',
    };
    for (const amos of amosList) {
      const ax = padX + amos.x * cellW;
      const ay = padY + amos.y * cellH;
      ctx.fillStyle = state.chasePhase === 'retreat' ? '#94A3B8' : amosColors[amos.id];
      ctx.beginPath();
      ctx.arc(ax, ay, 3.6, 0, Math.PI * 2);
      ctx.fill();
    }

    const jx = padX + player.x * cellW;
    const jy = padY + player.y * cellH;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
    ctx.beginPath();
    ctx.arc(jx, jy, 6.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(Math.round(jx - 3), Math.round(jy - 3), 6, 6);
  }
}
