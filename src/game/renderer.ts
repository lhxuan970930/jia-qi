import { VISION_RADIUS_TILES } from './engine';
import { isWalkableTile } from './maze';
import {
  createCampusTileAtlas,
  drawAmosPixelSprite,
  drawJiaqiPixelSprite,
  drawPixelKey,
  getTileCanvas,
  TileAtlas,
} from './sprites';
import { AmosEntity, Direction, GameState } from './types';

export const TILE_PX = 52;

export class CampusRenderer {
  private atlas: TileAtlas;
  private jiaqiBuf: HTMLCanvasElement;
  private jiaqiCtx: CanvasRenderingContext2D;
  private amosBuf: HTMLCanvasElement;
  private amosCtx: CanvasRenderingContext2D;
  private fogBuf: HTMLCanvasElement;
  private fogCtx: CanvasRenderingContext2D;

  constructor() {
    this.atlas = createCampusTileAtlas();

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

    this.fogBuf = document.createElement('canvas');
    this.fogBuf.width = 320;
    this.fogBuf.height = 200;
    this.fogCtx = this.fogBuf.getContext('2d')!;
  }

  private getWalkFrame(moving: boolean, walkCycle: number): number {
    if (!moving) return 0;
    const phase = Math.floor(walkCycle) % 4;
    if (phase === 1) return 1;
    if (phase === 3) return 2;
    return 0;
  }

  private fogCacheW = 0;
  private fogCacheH = 0;

  private ensureFogOverlayCache(width: number, height: number): void {
    const targetW = Math.max(1, Math.floor(width / 2));
    const targetH = Math.max(1, Math.floor(height / 2));
    if (this.fogCacheW === targetW && this.fogCacheH === targetH) return;

    this.fogCacheW = targetW;
    this.fogCacheH = targetH;
    this.fogBuf.width = targetW;
    this.fogBuf.height = targetH;

    const cx = targetW / 2;
    const cy = targetH / 2;
    const innerR = (TILE_PX * (VISION_RADIUS_TILES - 0.85)) / 2;
    const outerR = (TILE_PX * (VISION_RADIUS_TILES + 1.15)) / 2;

    const fctx = this.fogCtx;
    fctx.clearRect(0, 0, targetW, targetH);
    const fogGrad = fctx.createRadialGradient(cx, cy, innerR, cx, cy, outerR);
    fogGrad.addColorStop(0, 'rgba(250, 248, 243, 0)');
    fogGrad.addColorStop(0.55, 'rgba(250, 248, 243, 0.24)');
    fogGrad.addColorStop(0.84, 'rgba(248, 246, 241, 0.58)');
    fogGrad.addColorStop(1, 'rgba(247, 245, 240, 0.72)');
    fctx.fillStyle = fogGrad;
    fctx.fillRect(0, 0, targetW, targetH);
  }

  /**
   * Renders the full-viewport cozy pixel campus world.
   * Crucially, Jiaqi stays anchored at the exact center of the viewport,
   * while the entire campus maze, keys, exit, and Amos scroll beneath her!
   */
  public renderMainViewport(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    state: GameState,
    nowSec: number
  ): void {
    ctx.imageSmoothingEnabled = false;

    // Soft warm-white mist backdrop beyond maze boundaries
    ctx.fillStyle = '#F6F3EC';
    ctx.fillRect(0, 0, width, height);

    const { maze, player, keys, amosList, explored } = state;
    const isTitle = state.screen === 'title';
    const exitUnlocked = state.keysCollected >= keys.length;

    // Decaying trauma^2 camera shake on hit
    const shakeMag = state.shakeTrauma * state.shakeTrauma * 12;
    const shakeX = shakeMag > 0.2 ? Math.sin(nowSec * 67) * shakeMag : 0;
    const shakeY = shakeMag > 0.2 ? Math.cos(nowSec * 53) * shakeMag : 0;

    // World origin: map shifts so player is ALWAYS dead center!
    const centerX = Math.floor(width / 2);
    const centerY = Math.floor(height / 2);
    // On title screen, gently drift camera slightly around the sunlit campus courtyard
    const titlePanX = isTitle ? Math.sin(nowSec * 0.35) * 42 : 0;
    const titlePanY = isTitle ? Math.cos(nowSec * 0.28) * 24 : 0;
    const worldOriginX = Math.round(centerX - player.x * TILE_PX + shakeX + titlePanX);
    const worldOriginY = Math.round(centerY - player.y * TILE_PX + shakeY + titlePanY);

    // Visible tile bounds
    const startCol = Math.max(0, Math.floor(-worldOriginX / TILE_PX) - 1);
    const endCol = Math.min(maze.width - 1, Math.ceil((width - worldOriginX) / TILE_PX) + 1);
    const startRow = Math.max(0, Math.floor(-worldOriginY / TILE_PX) - 1);
    const endRow = Math.min(maze.height - 1, Math.ceil((height - worldOriginY) / TILE_PX) + 1);

    // 1. Draw Campus Map Tiles
    for (let row = startRow; row <= endRow; row++) {
      for (let col = startCol; col <= endCol; col++) {
        const idx = row * maze.width + col;
        if (!isTitle) {
          const dx = col + 0.5 - player.x;
          const dy = row + 0.5 - player.y;
          if (explored[idx] === 0 && dx * dx + dy * dy > (VISION_RADIUS_TILES + 1.2) ** 2) {
            continue;
          }
        }

        const tileImg = getTileCanvas(this.atlas, maze.tiles[idx], exitUnlocked);
        ctx.drawImage(
          tileImg,
          worldOriginX + col * TILE_PX,
          worldOriginY + row * TILE_PX,
          TILE_PX,
          TILE_PX
        );
      }
    }

    // Subtle sunlit exit beacon pulse when unlocked
    if (exitUnlocked) {
      const ex = worldOriginX + (maze.exitTile.col + 0.5) * TILE_PX;
      const ey = worldOriginY + (maze.exitTile.row + 0.5) * TILE_PX;
      const pulse = 0.25 + 0.15 * Math.sin(nowSec * 5);
      ctx.fillStyle = `rgba(74, 222, 128, ${pulse.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(ex, ey, TILE_PX * 0.65, 0, Math.PI * 2);
      ctx.fill();
    }

    // 2. Draw Uncollected Golden Keys (if inside explored/visible area)
    for (const key of keys) {
      if (key.collected) continue;
      const kIdx = key.row * maze.width + key.col;
      const dist = Math.hypot(key.col + 0.5 - player.x, key.row + 0.5 - player.y);
      if (!isTitle && explored[kIdx] === 0 && dist > VISION_RADIUS_TILES + 0.8) continue;

      const kx = worldOriginX + key.col * TILE_PX;
      const ky = worldOriginY + key.row * TILE_PX;
      const bob = Math.sin(nowSec * 4.2 + key.bobOffset) * 4;

      // Ground shadow
      ctx.fillStyle = 'rgba(74, 55, 40, 0.22)';
      ctx.beginPath();
      ctx.ellipse(kx + TILE_PX * 0.5, ky + TILE_PX * 0.72, 10, 4, 0, 0, Math.PI * 2);
      ctx.fill();

      // Pixel key
      drawPixelKey(ctx, kx + 4, ky + 6 + bob, 3);
    }

    // 3. Collect & depth-sort characters (Jiaqi + 3 Amos) by Y so overlaps look 2.5D natural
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

    for (const actor of actors) {
      if (actor.kind === 'jiaqi') {
        const jFrame = this.getWalkFrame(player.moving, player.walkCycle);
        drawJiaqiPixelSprite(this.jiaqiCtx, player.dir as Direction, jFrame);

        const drawW = 48;
        const drawH = 72;
        const jScreenX = isTitle ? Math.round(worldOriginX + player.x * TILE_PX) : centerX;
        const jScreenY = isTitle ? Math.round(worldOriginY + player.y * TILE_PX) : centerY;
        const pxX = jScreenX - drawW / 2 + Math.round(shakeX * 0.35);
        const pxY = jScreenY - drawH + 16 + Math.round(shakeY * 0.35);

        // Soft oval shadow under Jiaqi
        ctx.fillStyle = 'rgba(62, 46, 36, 0.28)';
        ctx.beginPath();
        ctx.ellipse(jScreenX, jScreenY + 13, 14, 6, 0, 0, Math.PI * 2);
        ctx.fill();

        // Invulnerability blink after rewind
        const blinkOff = player.invulnTimer > 0 && Math.floor(nowSec * 14) % 2 === 0;
        if (!blinkOff) {
          ctx.drawImage(this.jiaqiBuf, pxX, pxY, drawW, drawH);
        }

        // Brief warm-red flash on damage
        if (player.hitFlashTimer > 0) {
          ctx.fillStyle = `rgba(255, 110, 95, ${(player.hitFlashTimer * 2.2).toFixed(2)})`;
          ctx.beginPath();
          ctx.arc(jScreenX, jScreenY - 12, 26, 0, Math.PI * 2);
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

        const sx = worldOriginX + amos.x * TILE_PX;
        const sy = worldOriginY + amos.y * TILE_PX;
        const drawW = 48;
        const drawH = 78; // Visibly taller (175cm vs 160cm!)

        // Soft shadow under Amos
        ctx.fillStyle = 'rgba(42, 32, 28, 0.3)';
        ctx.beginPath();
        ctx.ellipse(sx, sy + 14, 15, 6, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.drawImage(
          this.amosBuf,
          Math.round(sx - drawW / 2),
          Math.round(sy - drawH + 16),
          drawW,
          drawH
        );

        // Subtle pixel nameplate floating cleanly above Amos
        const tag = amos.id === 1 ? 'Amos①' : amos.id === 2 ? 'Amos②' : 'Amos③';
        ctx.font = 'bold 11px "Noto Sans TC", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = 'rgba(28, 22, 18, 0.74)';
        ctx.fillRect(Math.round(sx - 23), Math.round(sy - drawH + 1), 46, 14);
        ctx.fillStyle = state.chasePhase === 'retreat' ? '#93D5FF' : '#FFF7EB';
        ctx.fillText(tag, Math.round(sx), Math.round(sy - drawH + 12));
      }
    }

    // 4. Pooled Particles (keys, hits, rewind sparkles)
    for (let i = 0; i < state.particles.length; i++) {
      const p = state.particles[i];
      if (!p.active) continue;
      const alpha = Math.max(0, p.life / p.maxLife);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      const pxPos = Math.round(worldOriginX + p.x * TILE_PX);
      const pyPos = Math.round(worldOriginY + p.y * TILE_PX);
      ctx.fillRect(pxPos - p.size / 2, pyPos - p.size / 2, p.size, p.size);
    }
    ctx.globalAlpha = 1;

    // 5. White Fog of War Layer (skipped for warm sunlit full campus showcase on title screen)
    if (!isTitle) {
      this.renderWhiteFogOfWar(
        ctx,
        width,
        height,
        state,
        worldOriginX,
        worldOriginY,
        centerX,
        centerY,
        startCol,
        endCol,
        startRow,
        endRow,
        nowSec
      );
    }

    // 6. Subtle peripheral low-HP border tint (<= 15 HP) using fast rects instead of radial gradient
    if (state.screen === 'playing' && player.hp <= 15 && player.hp > 0) {
      const pulse = 0.14 + 0.08 * Math.sin(nowSec * 5.5);
      ctx.strokeStyle = `rgba(210, 52, 42, ${pulse.toFixed(2)})`;
      ctx.lineWidth = 28;
      ctx.strokeRect(0, 0, width, height);
    }
  }

  private renderWhiteFogOfWar(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    state: GameState,
    worldOriginX: number,
    worldOriginY: number,
    centerX: number,
    centerY: number,
    startCol: number,
    endCol: number,
    startRow: number,
    endRow: number,
    nowSec: number
  ): void {
    const { maze, explored, player } = state;

    // Step A: Per-tile fog veil for explored-vs-unexplored tiles outside the immediate bright circle
    for (let row = startRow; row <= endRow; row++) {
      for (let col = startCol; col <= endCol; col++) {
        const idx = row * maze.width + col;
        const dx = col + 0.5 - player.x;
        const dy = row + 0.5 - player.y;
        const dist = Math.hypot(dx, dy);

        const tx = worldOriginX + col * TILE_PX;
        const ty = worldOriginY + row * TILE_PX;

        if (explored[idx] === 0) {
          // Completely unexplored -> dense warm white campus mist
          ctx.fillStyle = '#F7F5F0';
          ctx.fillRect(tx, ty, TILE_PX + 1, TILE_PX + 1);
        } else if (dist > VISION_RADIUS_TILES - 0.3) {
          // Previously explored tile outside immediate sightline -> soft translucent white mist veil
          const t = Math.min(1, (dist - (VISION_RADIUS_TILES - 0.3)) / 1.5);
          const alpha = 0.55 * t;
          ctx.fillStyle = `rgba(247, 245, 240, ${alpha.toFixed(2)})`;
          ctx.fillRect(tx, ty, TILE_PX + 1, TILE_PX + 1);
        }
      }
    }

    // Step B: Fast blitted pre-cached radial white mist ring around Jiaqi's clear central vision window
    this.ensureFogOverlayCache(width, height);
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(this.fogBuf, 0, 0, width, height);
    ctx.imageSmoothingEnabled = false;

    // Step C: Gentle drifting cozy white pixel mist wisps around the fog edge
    ctx.fillStyle = 'rgba(255, 255, 255, 0.44)';
    const outerR = TILE_PX * (VISION_RADIUS_TILES + 1.0);
    const drift = nowSec * 14;
    for (let i = 0; i < 8; i++) {
      const angle = (i / 8) * Math.PI * 2 + nowSec * 0.08;
      const distR = outerR * (0.86 + 0.16 * Math.sin(i * 2.3 + nowSec * 0.5));
      const mx = Math.round(centerX + Math.cos(angle) * distR + Math.sin(drift * 0.06 + i) * 16);
      const my = Math.round(centerY + Math.sin(angle) * distR);
      ctx.fillRect(mx - 22, my - 6, 44, 12);
      ctx.fillRect(mx - 14, my - 11, 28, 5);
      ctx.fillRect(mx - 12, my + 6, 24, 5);
    }
  }

  /**
   * Renders the Top-Left Rectangular Black Minimap:
   * - Pitch-black background (#0B0D12)
   * - Explored area progressively expands as Jiaqi uncovers the map
   * - Shows ONLY Jiaqi's position, the 3 Amos positions, the 3 Keys, and the Exit gate!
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

    // Solid rectangular black base
    ctx.fillStyle = '#090B10';
    ctx.fillRect(0, 0, width, height);

    const padX = 8;
    const padY = 8;
    const cellW = (width - padX * 2) / maze.width;
    const cellH = (height - padY * 2) / maze.height;

    // 1. Progressive explored terrain (unexplored stays pure pitch black)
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

    // 2. Exit Gate marker (Always visible on minimap!)
    const exitUnlocked = state.keysCollected >= keys.length;
    const ex = padX + (maze.exitTile.col + 0.5) * cellW;
    const ey = padY + (maze.exitTile.row + 0.5) * cellH;
    const exitGlow = exitUnlocked && Math.floor(nowSec * 4) % 2 === 0;
    ctx.fillStyle = exitUnlocked ? (exitGlow ? '#86EFAC' : '#34D399') : '#2DD4BF';
    ctx.fillRect(Math.round(ex - 4), Math.round(ey - 4), 8, 8);
    ctx.strokeStyle = '#090B10';
    ctx.lineWidth = 1;
    ctx.strokeRect(Math.round(ex - 4) + 0.5, Math.round(ey - 4) + 0.5, 7, 7);

    // 3. Three Keys markers (Uncollected keys always visible on minimap!)
    for (const key of keys) {
      if (key.collected) continue;
      const kx = padX + (key.col + 0.5) * cellW;
      const ky = padY + (key.row + 0.5) * cellH;
      ctx.fillStyle = '#FACC15';
      ctx.fillRect(Math.round(kx - 3), Math.round(ky - 3), 6, 6);
      ctx.fillStyle = '#FEF9C3';
      ctx.fillRect(Math.round(kx - 1), Math.round(ky - 1), 2, 2);
    }

    // 4. Three Amos markers (Always visible on minimap, color-coded to their outfits!)
    const amosColors: Record<1 | 2 | 3, string> = {
      1: '#D97757', // Cropped brown overshirt -> warm terracotta-amber
      2: '#F43F5E', // Black jacket -> vivid rose-crimson for visibility on black
      3: '#60A5FA', // Blue cotton vest -> crisp sky blue
    };
    for (const amos of amosList) {
      const ax = padX + amos.x * cellW;
      const ay = padY + amos.y * cellH;
      ctx.fillStyle = state.chasePhase === 'retreat' ? '#94A3B8' : amosColors[amos.id];
      ctx.beginPath();
      ctx.arc(ax, ay, 3.6, 0, Math.PI * 2);
      ctx.fill();
    }

    // 5. Jiaqi's current position marker (Crisp bright white with soft ring)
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
