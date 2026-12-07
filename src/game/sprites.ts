import { AmosId, Direction, StageId, TileType } from './types';

export type CharacterKind = 'jiaqi' | 'amos1' | 'amos2' | 'amos3';

function px(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string
): void {
  ctx.fillStyle = color;
  ctx.fillRect(Math.floor(x), Math.floor(y), Math.floor(w), Math.floor(h));
}

/**
 * Draws Jiaqi (家祺):
 * - 160cm, 40kg slender petite female student
 * - Medium-long straight black hair (中長直黑色頭髮)
 * - Black face mask (黑色口罩)
 * - White collared shirt (白色襯衫上衣)
 * - Dark navy plaid pleated short skirt (深藍色格紋短裙)
 * Native pixel grid: 16 x 24
 */
export function drawJiaqiPixelSprite(
  ctx: CanvasRenderingContext2D,
  dir: Direction,
  frame: number
): void {
  ctx.clearRect(0, 0, 16, 24);

  const bob = frame === 0 ? 0 : -1;
  const hairDark = '#151720';
  const hairHi = '#32374C';
  const skin = '#FBE2D0';
  const skinShade = '#E8C3AB';
  const maskMain = '#1B1D24';
  const shirt = '#FFFFFF';
  const shirtShade = '#DCE2EE';
  const collar = '#C8D3E6';
  const skirtNavy = '#1B2A52';
  const skirtPlaid1 = '#385796';
  const skirtPlaid2 = '#DCE6F7';
  const sock = '#F7F7FA';
  const shoe = '#4B3228';

  const leftLegY = frame === 1 ? 18 : 19;
  const rightLegY = frame === 2 ? 18 : 19;

  px(ctx, 3, 4 + bob, 10, 11, hairDark);
  px(ctx, 4, 2 + bob, 8, 3, hairDark);
  px(ctx, 5, 1 + bob, 6, 1, hairDark);

  px(ctx, 5, 3 + bob, 2, 1, hairHi);
  px(ctx, 9, 3 + bob, 2, 1, hairHi);

  if (dir === 'up') {
    px(ctx, 3, 4 + bob, 10, 12, hairDark);
    px(ctx, 5, 5 + bob, 1, 8, hairHi);
    px(ctx, 10, 5 + bob, 1, 8, hairHi);
  } else {
    const faceX = dir === 'left' ? 4 : dir === 'right' ? 6 : 5;
    px(ctx, faceX, 5 + bob, 6, 5, skin);
    px(ctx, 4, 4 + bob, 8, 2, hairDark);
    px(ctx, faceX + 2, 5 + bob, 1, 1, skin);

    if (dir === 'down') {
      px(ctx, 6, 6 + bob, 1, 2, '#1A1C26');
      px(ctx, 9, 6 + bob, 1, 2, '#1A1C26');
      px(ctx, 5, 7 + bob, 1, 1, '#F2B8B5');
      px(ctx, 10, 7 + bob, 1, 1, '#F2B8B5');
      px(ctx, 5, 8 + bob, 6, 2, maskMain);
      px(ctx, 6, 8 + bob, 4, 1, '#3B4050');
      px(ctx, 7, 9 + bob, 2, 1, '#2D313E');
    } else if (dir === 'left') {
      px(ctx, 5, 6 + bob, 1, 2, '#1A1C26');
      px(ctx, 4, 8 + bob, 4, 2, maskMain);
      px(ctx, 5, 8 + bob, 2, 1, '#3B4050');
      px(ctx, 8, 8 + bob, 1, 1, '#4A5064');
    } else {
      px(ctx, 10, 6 + bob, 1, 2, '#1A1C26');
      px(ctx, 8, 8 + bob, 4, 2, maskMain);
      px(ctx, 9, 8 + bob, 2, 1, '#3B4050');
      px(ctx, 7, 8 + bob, 1, 1, '#4A5064');
    }

    px(ctx, 3, 5 + bob, 2, 10, hairDark);
    px(ctx, 11, 5 + bob, 2, 10, hairDark);
  }

  px(ctx, 7, 10 + bob, 2, 1, skinShade);

  px(ctx, 5, 11 + bob, 6, 4, shirt);
  px(ctx, 5, 14 + bob, 6, 1, shirtShade);
  if (dir !== 'up') {
    px(ctx, 6, 11 + bob, 1, 1, collar);
    px(ctx, 9, 11 + bob, 1, 1, collar);
  }

  const armOffsetL = frame === 1 ? -1 : frame === 2 ? 1 : 0;
  const armOffsetR = -armOffsetL;
  px(ctx, 4, 11 + bob + (armOffsetL > 0 ? 1 : 0), 1, 3, shirtShade);
  px(ctx, 4, 14 + bob + (armOffsetL > 0 ? 1 : 0), 1, 1, skin);
  px(ctx, 11, 11 + bob + (armOffsetR > 0 ? 1 : 0), 1, 3, shirtShade);
  px(ctx, 11, 14 + bob + (armOffsetR > 0 ? 1 : 0), 1, 1, skin);

  px(ctx, 4, 15 + bob, 8, 4, skirtNavy);
  px(ctx, 4, 16 + bob, 8, 1, skirtPlaid1);
  px(ctx, 6, 15 + bob, 1, 4, skirtPlaid1);
  px(ctx, 9, 15 + bob, 1, 4, skirtPlaid1);
  px(ctx, 6, 16 + bob, 1, 1, skirtPlaid2);
  px(ctx, 9, 16 + bob, 1, 1, skirtPlaid2);
  px(ctx, 5, 18 + bob, 1, 1, '#131D3A');
  px(ctx, 10, 18 + bob, 1, 1, '#131D3A');

  px(ctx, 5, leftLegY, 2, 2, skin);
  px(ctx, 5, leftLegY + 2, 2, 1, sock);
  px(ctx, 5, leftLegY + 3, 2, 1, shoe);

  px(ctx, 9, rightLegY, 2, 2, skin);
  px(ctx, 9, rightLegY + 2, 2, 1, sock);
  px(ctx, 9, rightLegY + 3, 2, 1, shoe);
}

/**
 * Draws any of the 3 Amos characters (175cm, 58kg — taller male student with center-parted short hair).
 * Native pixel grid: 16 x 26
 */
export function drawAmosPixelSprite(
  ctx: CanvasRenderingContext2D,
  amosId: AmosId,
  dir: Direction,
  frame: number,
  isRetreating = false
): void {
  ctx.clearRect(0, 0, 16, 26);

  const bob = frame === 0 ? 0 : -1;
  const hairDark = '#211B18';
  const hairHi = '#3D342E';
  const skin = '#F4D2BC';
  const skinShade = '#DEB398';
  const maskMain = '#1B1D24';
  const maskHi = '#43495B';

  const leftLegY = frame === 1 ? 18 : 19;
  const rightLegY = frame === 2 ? 18 : 19;

  px(ctx, 4, 2 + bob, 8, 3, hairDark);
  px(ctx, 5, 1 + bob, 6, 1, hairDark);
  px(ctx, 3, 3 + bob, 2, 4, hairDark);
  px(ctx, 11, 3 + bob, 2, 4, hairDark);
  px(ctx, 5, 2 + bob, 2, 1, hairHi);
  px(ctx, 9, 2 + bob, 2, 1, hairHi);

  if (dir === 'up') {
    px(ctx, 4, 3 + bob, 8, 6, hairDark);
    px(ctx, 6, 4 + bob, 4, 1, hairHi);
    px(ctx, 6, 9 + bob, 4, 1, skinShade);
  } else {
    const faceX = dir === 'left' ? 4 : dir === 'right' ? 6 : 5;
    px(ctx, faceX, 4 + bob, 6, 6, skin);

    px(ctx, 4, 3 + bob, 3, 2, hairDark);
    px(ctx, 9, 3 + bob, 3, 2, hairDark);
    px(ctx, 4, 4 + bob, 2, 2, hairDark);
    px(ctx, 10, 4 + bob, 2, 2, hairDark);
    px(ctx, 7, 3 + bob, 2, 2, skin);

    const hasMask = amosId === 1 || amosId === 3;

    if (dir === 'down') {
      px(ctx, 6, 6 + bob, 1, 1, '#1B1C24');
      px(ctx, 9, 6 + bob, 1, 1, '#1B1C24');
      if (hasMask) {
        px(ctx, 6, 7 + bob, 4, 3, maskMain);
        px(ctx, 7, 7 + bob, 2, 1, maskHi);
        px(ctx, 6, 8 + bob, 4, 1, '#2D3240');
        px(ctx, 5, 8 + bob, 1, 1, '#4A5064');
        px(ctx, 10, 8 + bob, 1, 1, '#4A5064');
      } else {
        px(ctx, 7, 8 + bob, 2, 1, '#C48B76');
      }
    } else if (dir === 'left') {
      px(ctx, 5, 6 + bob, 1, 1, '#1B1C24');
      if (hasMask) {
        px(ctx, 4, 7 + bob, 4, 3, maskMain);
        px(ctx, 5, 7 + bob, 2, 1, maskHi);
        px(ctx, 8, 8 + bob, 1, 1, '#4A5064');
      } else {
        px(ctx, 5, 8 + bob, 2, 1, '#C48B76');
      }
    } else {
      px(ctx, 10, 6 + bob, 1, 1, '#1B1C24');
      if (hasMask) {
        px(ctx, 8, 7 + bob, 4, 3, maskMain);
        px(ctx, 9, 7 + bob, 2, 1, maskHi);
        px(ctx, 7, 8 + bob, 1, 1, '#4A5064');
      } else {
        px(ctx, 9, 8 + bob, 2, 1, '#C48B76');
      }
    }
  }

  px(ctx, 7, 10 + bob, 2, 1, skinShade);

  const armLShift = frame === 1 ? -1 : frame === 2 ? 1 : 0;
  const armRShift = -armLShift;

  if (amosId === 1) {
    const brownMain = '#8C5A3C';
    const brownShade = '#6B4229';
    const brownHi = '#A97352';
    const jeans = '#4572A8';
    const jeansShade = '#315685';

    px(ctx, 6, 11 + bob, 4, 7, '#FFFFFF');
    px(ctx, 6, 17 + bob, 4, 1, '#E0E5EE');
    px(ctx, 4, 11 + bob, 3, 5, brownMain);
    px(ctx, 9, 11 + bob, 3, 5, brownMain);
    if (dir === 'up') {
      px(ctx, 4, 11 + bob, 8, 5, brownMain);
      px(ctx, 5, 11 + bob, 6, 1, brownHi);
    } else {
      px(ctx, 5, 11 + bob, 1, 5, brownHi);
      px(ctx, 10, 11 + bob, 1, 5, brownHi);
    }
    px(ctx, 3, 11 + bob + (armLShift > 0 ? 1 : 0), 1, 4, brownShade);
    px(ctx, 3, 15 + bob + (armLShift > 0 ? 1 : 0), 1, 1, skin);
    px(ctx, 12, 11 + bob + (armRShift > 0 ? 1 : 0), 1, 4, brownShade);
    px(ctx, 12, 15 + bob + (armRShift > 0 ? 1 : 0), 1, 1, skin);

    px(ctx, 4, 18 + bob, 8, 2, jeans);
    px(ctx, 4, leftLegY, 3, 5, jeans);
    px(ctx, 4, leftLegY, 1, 5, jeansShade);
    px(ctx, 9, rightLegY, 3, 5, jeans);
    px(ctx, 11, rightLegY, 1, 5, jeansShade);
    px(ctx, 4, leftLegY + 5, 3, 2, '#ECEFF4');
    px(ctx, 9, rightLegY + 5, 3, 2, '#ECEFF4');
  } else if (amosId === 2) {
    const jacket = '#1E222B';
    const jacketHi = '#363D4D';
    const darkJeans = '#24385C';
    const darkJeansShade = '#192845';

    px(ctx, 6, 11 + bob, 4, 7, '#F9FAFC');
    px(ctx, 4, 11 + bob, 3, 7, jacket);
    px(ctx, 9, 11 + bob, 3, 7, jacket);
    if (dir === 'up') {
      px(ctx, 4, 11 + bob, 8, 7, jacket);
      px(ctx, 5, 12 + bob, 6, 1, jacketHi);
    } else {
      px(ctx, 5, 11 + bob, 1, 6, jacketHi);
      px(ctx, 10, 11 + bob, 1, 6, jacketHi);
    }
    px(ctx, 3, 11 + bob + (armLShift > 0 ? 1 : 0), 1, 5, jacket);
    px(ctx, 3, 16 + bob + (armLShift > 0 ? 1 : 0), 1, 1, skin);
    px(ctx, 12, 11 + bob + (armRShift > 0 ? 1 : 0), 1, 5, jacket);
    px(ctx, 12, 16 + bob + (armRShift > 0 ? 1 : 0), 1, 1, skin);

    px(ctx, 4, 18 + bob, 8, 2, darkJeans);
    px(ctx, 4, leftLegY, 3, 5, darkJeans);
    px(ctx, 4, leftLegY, 1, 5, darkJeansShade);
    px(ctx, 9, rightLegY, 3, 5, darkJeans);
    px(ctx, 11, rightLegY, 1, 5, darkJeansShade);
    px(ctx, 4, leftLegY + 5, 3, 2, '#2B2E38');
    px(ctx, 9, rightLegY + 5, 3, 2, '#2B2E38');
  } else {
    const vestMain = '#4A82C4';
    const vestHi = '#6DA3E0';
    const vestShade = '#346199';
    const dressPants = '#192238';
    const dressPantsHi = '#273454';

    px(ctx, 4, 11 + bob, 8, 7, '#FFFFFF');
    px(ctx, 4, 17 + bob, 8, 1, '#DCE2EE');
    px(ctx, 5, 12 + bob, 6, 4, vestMain);
    px(ctx, 5, 15 + bob, 6, 1, vestShade);
    px(ctx, 6, 12 + bob, 4, 1, vestHi);
    if (dir !== 'up') {
      px(ctx, 7, 11 + bob, 2, 2, '#FFFFFF');
    }
    px(ctx, 3, 11 + bob + (armLShift > 0 ? 1 : 0), 2, 5, '#FFFFFF');
    px(ctx, 3, 15 + bob + (armLShift > 0 ? 1 : 0), 2, 1, '#D8DFEC');
    px(ctx, 3, 16 + bob + (armLShift > 0 ? 1 : 0), 1, 1, skin);

    px(ctx, 11, 11 + bob + (armRShift > 0 ? 1 : 0), 2, 5, '#FFFFFF');
    px(ctx, 11, 15 + bob + (armRShift > 0 ? 1 : 0), 2, 1, '#D8DFEC');
    px(ctx, 12, 16 + bob + (armRShift > 0 ? 1 : 0), 1, 1, skin);

    px(ctx, 4, 18 + bob, 8, 2, dressPants);
    px(ctx, 4, leftLegY, 3, 5, dressPants);
    px(ctx, 5, leftLegY, 1, 5, dressPantsHi);
    px(ctx, 9, rightLegY, 3, 5, dressPants);
    px(ctx, 10, rightLegY, 1, 5, dressPantsHi);
    px(ctx, 4, leftLegY + 5, 3, 2, '#1A1718');
    px(ctx, 9, rightLegY + 5, 3, 2, '#1A1718');
  }

  if (isRetreating) {
    px(ctx, 13, 3 + bob, 2, 3, '#7CC6FE');
    px(ctx, 13, 3 + bob, 1, 1, '#E0F4FF');
  }
}

/**
 * Draws a crisp 16x16 pixel golden key icon.
 */
export function drawPixelKey(ctx: CanvasRenderingContext2D, x: number, y: number, scale: number): void {
  ctx.save();
  ctx.translate(Math.floor(x), Math.floor(y));
  const p = (gx: number, gy: number, w: number, h: number, color: string) => {
    ctx.fillStyle = color;
    ctx.fillRect(gx * scale, gy * scale, w * scale, h * scale);
  };

  p(3, 2, 5, 5, '#593A0E');
  p(7, 4, 6, 3, '#593A0E');
  p(10, 6, 2, 3, '#593A0E');
  p(12, 6, 2, 2, '#593A0E');

  p(4, 3, 3, 3, '#F4C430');
  p(5, 4, 1, 1, '#593A0E');
  p(7, 5, 5, 1, '#F4C430');
  p(10, 6, 1, 2, '#E0A81E');
  p(12, 6, 1, 1, '#E0A81E');

  p(4, 3, 2, 1, '#FFF3B0');
  p(8, 5, 2, 1, '#FFF3B0');
  ctx.restore();
}

/**
 * Draws a crisp pixel Heart item (+5 HP).
 */
export function drawPixelHeart(ctx: CanvasRenderingContext2D, x: number, y: number, scale: number): void {
  ctx.save();
  ctx.translate(Math.floor(x), Math.floor(y));
  const p = (gx: number, gy: number, w: number, h: number, color: string) => {
    ctx.fillStyle = color;
    ctx.fillRect(gx * scale, gy * scale, w * scale, h * scale);
  };

  // Dark silhouette
  p(3, 2, 4, 1, '#5A1624');
  p(9, 2, 4, 1, '#5A1624');
  p(2, 3, 12, 5, '#5A1624');
  p(3, 8, 10, 2, '#5A1624');
  p(4, 10, 8, 2, '#5A1624');
  p(6, 12, 4, 2, '#5A1624');
  p(7, 14, 2, 1, '#5A1624');

  // Vibrant rose-red fill
  p(3, 3, 4, 5, '#F43F5E');
  p(9, 3, 4, 5, '#F43F5E');
  p(4, 4, 8, 5, '#F43F5E');
  p(5, 9, 6, 2, '#E11D48');
  p(6, 11, 4, 2, '#E11D48');
  p(7, 13, 2, 1, '#BE123C');

  // Specular shine
  p(4, 4, 2, 2, '#FFE4E6');
  p(5, 6, 1, 1, '#FDA4AF');
  ctx.restore();
}

/**
 * Draws a crisp pixel Chocolate bar item (+20 Stamina).
 */
export function drawPixelChocolate(ctx: CanvasRenderingContext2D, x: number, y: number, scale: number): void {
  ctx.save();
  ctx.translate(Math.floor(x), Math.floor(y));
  const p = (gx: number, gy: number, w: number, h: number, color: string) => {
    ctx.fillStyle = color;
    ctx.fillRect(gx * scale, gy * scale, w * scale, h * scale);
  };

  // Outline
  p(3, 2, 10, 12, '#331A0B');
  // Rich cocoa squares on top
  p(4, 3, 8, 6, '#5C3218');
  p(5, 4, 2, 2, '#7D4725');
  p(8, 4, 3, 2, '#7D4725');
  p(5, 7, 2, 1, '#7D4725');
  p(8, 7, 3, 1, '#7D4725');
  // Foil edge + festive warm-red wrapper on bottom half
  p(4, 9, 8, 1, '#FDE68A');
  p(4, 10, 8, 3, '#C83E37');
  p(5, 11, 6, 1, '#F59E0B');
  ctx.restore();
}

/**
 * Draws a crisp pixel Energy Drink can item (1.5x speed boost).
 */
export function drawPixelEnergyDrink(ctx: CanvasRenderingContext2D, x: number, y: number, scale: number): void {
  ctx.save();
  ctx.translate(Math.floor(x), Math.floor(y));
  const p = (gx: number, gy: number, w: number, h: number, color: string) => {
    ctx.fillStyle = color;
    ctx.fillRect(gx * scale, gy * scale, w * scale, h * scale);
  };

  // Can outline
  p(5, 1, 6, 1, '#10354A');
  p(4, 2, 8, 12, '#10354A');
  p(5, 14, 6, 1, '#10354A');
  // Silver top rim
  p(5, 2, 6, 2, '#E2E8F0');
  p(6, 2, 2, 1, '#FFFFFF');
  // Vibrant aqua-blue body
  p(5, 4, 6, 9, '#0EA5E9');
  p(5, 4, 2, 9, '#38BDF8');
  p(9, 4, 2, 9, '#0284C7');
  // Bright yellow lightning bolt in center
  p(8, 5, 2, 2, '#FEF08A');
  p(6, 7, 4, 2, '#FACC15');
  p(7, 9, 2, 3, '#FEF08A');
  // Bottom silver rim
  p(5, 13, 6, 1, '#CBD5E1');
  ctx.restore();
}

export interface TileAtlas {
  hallway: HTMLCanvasElement;
  courtyard: HTMLCanvasElement;
  wallClassroom: HTMLCanvasElement;
  wallLocker: HTMLCanvasElement;
  wallPlant: HTMLCanvasElement;
  wallDesk: HTMLCanvasElement;
  wallVending: HTMLCanvasElement;
  wallBulletin: HTMLCanvasElement;
  exitLocked: HTMLCanvasElement;
  exitUnlocked: HTMLCanvasElement;
}

function makeOffscreen(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  return [c, ctx];
}

/**
 * Stage 1 Atlas: Warm Morning Cozy Campus (溫馨校園)
 */
export function createCampusTileAtlas(): TileAtlas {
  // 1. Honey-oak wooden hallway planks
  const [hallway, hCtx] = makeOffscreen(16, 16);
  px(hCtx, 0, 0, 16, 16, '#E4C9A0');
  px(hCtx, 0, 3, 16, 1, '#D3B284');
  px(hCtx, 0, 7, 16, 1, '#D3B284');
  px(hCtx, 0, 11, 16, 1, '#D3B284');
  px(hCtx, 0, 15, 16, 1, '#D3B284');
  px(hCtx, 5, 0, 1, 3, '#CCA878');
  px(hCtx, 12, 4, 1, 3, '#CCA878');
  px(hCtx, 3, 8, 1, 3, '#CCA878');
  px(hCtx, 10, 12, 1, 3, '#CCA878');
  px(hCtx, 1, 1, 3, 1, '#EED7B4');
  px(hCtx, 8, 9, 4, 1, '#EED7B4');

  // 2. Sunlit sandstone campus courtyard
  const [courtyard, cCtx] = makeOffscreen(16, 16);
  px(cCtx, 0, 0, 16, 16, '#EFE1C8');
  px(cCtx, 0, 0, 8, 8, '#E9D6B7');
  px(cCtx, 8, 8, 8, 8, '#E9D6B7');
  px(cCtx, 0, 7, 16, 1, '#D9C2A0');
  px(cCtx, 7, 0, 1, 16, '#D9C2A0');
  px(cCtx, 11, 3, 2, 1, '#F7B7C8');
  px(cCtx, 3, 12, 1, 1, '#F7B7C8');

  // 3. Classroom wall with window
  const [wallClassroom, wcCtx] = makeOffscreen(16, 16);
  px(wcCtx, 0, 0, 16, 7, '#F5ECE0');
  px(wcCtx, 0, 0, 16, 1, '#FFF9F0');
  px(wcCtx, 0, 6, 16, 1, '#C4A88B');
  px(wcCtx, 0, 7, 16, 9, '#E8D5BD');
  px(wcCtx, 0, 12, 16, 4, '#8C5F3E');
  px(wcCtx, 0, 12, 16, 1, '#A4734E');
  px(wcCtx, 0, 15, 16, 1, '#5D3D26');
  px(wcCtx, 3, 8, 10, 4, '#6A4A32');
  px(wcCtx, 4, 9, 3, 2, '#A7D3E8');
  px(wcCtx, 9, 9, 3, 2, '#A7D3E8');
  px(wcCtx, 4, 9, 1, 1, '#DFF2FA');
  px(wcCtx, 9, 9, 1, 1, '#DFF2FA');

  // 4. Hallway lockers
  const [wallLocker, wlCtx] = makeOffscreen(16, 16);
  px(wlCtx, 0, 0, 16, 5, '#8AA8B3');
  px(wlCtx, 0, 0, 16, 1, '#B3CBD4');
  px(wlCtx, 0, 5, 16, 11, '#668794');
  px(wlCtx, 1, 6, 6, 9, '#7698A6');
  px(wlCtx, 9, 6, 6, 9, '#7698A6');
  px(wlCtx, 2, 7, 4, 1, '#47626E');
  px(wlCtx, 2, 9, 4, 1, '#47626E');
  px(wlCtx, 10, 7, 4, 1, '#47626E');
  px(wlCtx, 10, 9, 4, 1, '#47626E');
  px(wlCtx, 5, 11, 1, 2, '#E6D6B8');
  px(wlCtx, 13, 11, 1, 2, '#E6D6B8');
  px(wlCtx, 0, 15, 16, 1, '#3D535E');

  // 5. Potted sakura shrub
  const [wallPlant, wpCtx] = makeOffscreen(16, 16);
  px(wpCtx, 0, 0, 16, 16, '#E4C9A0');
  px(wpCtx, 2, 9, 12, 6, '#B8694B');
  px(wpCtx, 1, 8, 14, 2, '#CE7D5D');
  px(wpCtx, 2, 14, 12, 1, '#844630');
  px(wpCtx, 2, 2, 12, 7, '#4F834B');
  px(wpCtx, 3, 1, 10, 6, '#67A35D');
  px(wpCtx, 5, 2, 4, 2, '#84BE74');
  px(wpCtx, 4, 4, 2, 2, '#F7B7C8');
  px(wpCtx, 10, 3, 2, 1, '#F7B7C8');
  px(wpCtx, 8, 6, 2, 1, '#FAD4DF');

  // 6. NEW Obstacle: Classroom wooden desk & stacked books (課桌椅)
  const [wallDesk, wdCtx] = makeOffscreen(16, 16);
  px(wdCtx, 0, 0, 16, 16, '#E4C9A0');
  // Desk legs
  px(wdCtx, 2, 11, 2, 4, '#5E4B3C');
  px(wdCtx, 12, 11, 2, 4, '#5E4B3C');
  // Wooden desk drawer box
  px(wdCtx, 2, 8, 12, 4, '#9E6E44');
  px(wdCtx, 3, 9, 10, 2, '#7D5432');
  // Desk tabletop
  px(wdCtx, 1, 4, 14, 5, '#C7925B');
  px(wdCtx, 2, 5, 12, 3, '#D8A670');
  // Stacked notebooks & pencil
  px(wdCtx, 3, 4, 5, 3, '#3B82F6');
  px(wdCtx, 4, 5, 3, 1, '#DBEAFE');
  px(wdCtx, 9, 5, 4, 2, '#F5F0E6');
  px(wdCtx, 10, 4, 2, 1, '#EF4444');

  // 7. NEW Obstacle: Retro Campus Drink Vending Machine (校園販賣機)
  const [wallVending, wvCtx] = makeOffscreen(16, 16);
  px(wvCtx, 0, 0, 16, 16, '#E4C9A0');
  px(wvCtx, 2, 1, 12, 14, '#3B5875');
  px(wvCtx, 3, 2, 10, 12, '#EBF3FA');
  // Glowing glass beverage showcase
  px(wvCtx, 4, 3, 8, 6, '#B8DCED');
  px(wvCtx, 5, 4, 2, 2, '#EF4444'); // red soda
  px(wvCtx, 7, 4, 2, 2, '#22C55E'); // green tea
  px(wvCtx, 9, 4, 2, 2, '#F59E0B'); // orange juice
  px(wvCtx, 5, 7, 2, 2, '#3B82F6'); // sports drink
  px(wvCtx, 7, 7, 2, 2, '#EC4899'); // peach milk
  px(wvCtx, 9, 7, 2, 2, '#8B5CF6'); // grape
  // Pickup dispenser slot & coin pad
  px(wvCtx, 4, 11, 6, 2, '#2C3E50');
  px(wvCtx, 11, 10, 1, 3, '#FACC15');

  // 8. NEW Obstacle: Campus Chalkboard / Bulletin Board (校園佈告欄)
  const [wallBulletin, wbCtx] = makeOffscreen(16, 16);
  px(wbCtx, 0, 0, 16, 16, '#E4C9A0');
  // Wooden support legs
  px(wbCtx, 3, 12, 2, 3, '#6B462B');
  px(wbCtx, 11, 12, 2, 3, '#6B462B');
  // Wooden board frame
  px(wbCtx, 1, 2, 14, 10, '#7C4F2F');
  // Cork / dark chalkboard interior
  px(wbCtx, 2, 3, 12, 8, '#3B644D');
  // Pinned flyers & campus announcements
  px(wbCtx, 3, 4, 3, 4, '#FEF3C7');
  px(wbCtx, 4, 4, 1, 1, '#EF4444');
  px(wbCtx, 7, 5, 3, 3, '#FCE7F3');
  px(wbCtx, 8, 5, 1, 1, '#3B82F6');
  px(wbCtx, 11, 4, 2, 4, '#E0F2FE');

  // 9. Campus Exit Gate (Locked / Unlocked)
  const [exitLocked, elCtx] = makeOffscreen(16, 16);
  px(elCtx, 0, 0, 16, 16, '#E9D6B7');
  px(elCtx, 1, 1, 3, 14, '#B36B50');
  px(elCtx, 12, 1, 3, 14, '#B36B50');
  px(elCtx, 1, 1, 3, 2, '#E3C3A3');
  px(elCtx, 12, 1, 3, 2, '#E3C3A3');
  px(elCtx, 4, 3, 8, 1, '#4C566A');
  px(elCtx, 4, 12, 8, 1, '#4C566A');
  px(elCtx, 5, 3, 1, 10, '#4C566A');
  px(elCtx, 8, 3, 1, 10, '#4C566A');
  px(elCtx, 10, 3, 1, 10, '#4C566A');
  px(elCtx, 6, 6, 4, 4, '#C88D26');
  px(elCtx, 7, 5, 2, 1, '#E7B94C');
  px(elCtx, 7, 7, 2, 2, '#69440D');

  const [exitUnlocked, euCtx] = makeOffscreen(16, 16);
  px(euCtx, 0, 0, 16, 16, '#D9F5E3');
  px(euCtx, 4, 2, 8, 12, '#8FE3B0');
  px(euCtx, 5, 3, 6, 10, '#C4FAD8');
  px(euCtx, 1, 1, 3, 14, '#B36B50');
  px(euCtx, 12, 1, 3, 14, '#B36B50');
  px(euCtx, 1, 1, 3, 2, '#F7E1B5');
  px(euCtx, 12, 1, 3, 2, '#F7E1B5');
  px(euCtx, 7, 5, 2, 6, '#FFFFFF');

  return {
    hallway,
    courtyard,
    wallClassroom,
    wallLocker,
    wallPlant,
    wallDesk,
    wallVending,
    wallBulletin,
    exitLocked,
    exitUnlocked,
  };
}

/**
 * Stage 2 Atlas: Golden-Hour After-School Walk Home (第二關：回家的路)
 * Warm sunset sidewalk bricks, crosswalk stripes, red-brick school fence,
 * parked bicycles, golden autumn ginkgo trees, bus-stop bench, street vending machine,
 * crosswalk traffic cones/signal, and warm home front gate!
 */
export function createAfterSchoolTileAtlas(): TileAtlas {
  // 1. Sunset warm-terracotta brick sidewalk (放學人行道)
  const [hallway, hCtx] = makeOffscreen(16, 16);
  px(hCtx, 0, 0, 16, 16, '#E2BE9F');
  px(hCtx, 0, 4, 16, 1, '#C99E7D');
  px(hCtx, 0, 9, 16, 1, '#C99E7D');
  px(hCtx, 0, 14, 16, 1, '#C99E7D');
  px(hCtx, 4, 0, 1, 4, '#C99E7D');
  px(hCtx, 11, 5, 1, 4, '#C99E7D');
  px(hCtx, 6, 10, 1, 4, '#C99E7D');
  px(hCtx, 1, 1, 3, 2, '#ECCCB0');
  // Tiny golden ginkgo leaf on sunset sidewalk
  px(hCtx, 12, 11, 2, 2, '#F5B841');

  // 2. Sunset crosswalk avenue (夕陽斑馬線大道)
  const [courtyard, cCtx] = makeOffscreen(16, 16);
  px(cCtx, 0, 0, 16, 16, '#6E636B');
  px(cCtx, 0, 2, 16, 3, '#F2E5D5'); // warm sunset crosswalk stripe
  px(cCtx, 0, 10, 16, 3, '#F2E5D5');
  px(cCtx, 3, 7, 2, 1, '#847780');
  px(cCtx, 11, 14, 2, 1, '#F5B841'); // fallen autumn leaf

  // 3. Red-brick school perimeter wall bathed in sunset light (紅磚圍牆)
  const [wallClassroom, wcCtx] = makeOffscreen(16, 16);
  px(wcCtx, 0, 0, 16, 5, '#E8C5A5');
  px(wcCtx, 0, 0, 16, 1, '#FBE2C6');
  px(wcCtx, 0, 4, 16, 1, '#B37E5D');
  px(wcCtx, 0, 5, 16, 11, '#A95244');
  // Brick mortar pattern
  px(wcCtx, 0, 8, 16, 1, '#7D3B31');
  px(wcCtx, 0, 12, 16, 1, '#7D3B31');
  px(wcCtx, 5, 5, 1, 3, '#7D3B31');
  px(wcCtx, 12, 5, 1, 3, '#7D3B31');
  px(wcCtx, 2, 9, 1, 3, '#7D3B31');
  px(wcCtx, 9, 9, 1, 3, '#7D3B31');
  px(wcCtx, 6, 13, 1, 3, '#7D3B31');
  px(wcCtx, 1, 6, 3, 1, '#C76D5C');
  px(wcCtx, 10, 10, 3, 1, '#C76D5C');
  px(wcCtx, 0, 15, 16, 1, '#5C2821');

  // 4. Parked after-school student bicycles (腳踏車停車格)
  const [wallLocker, wlCtx] = makeOffscreen(16, 16);
  px(wlCtx, 0, 0, 16, 16, '#D9B699');
  // Metal bike rack bar
  px(wlCtx, 1, 12, 14, 2, '#64748B');
  // Left bicycle (sky-blue frame + wheels)
  px(wlCtx, 2, 8, 3, 4, '#27272A');
  px(wlCtx, 3, 9, 1, 2, '#94A3B8');
  px(wlCtx, 3, 4, 4, 1, '#38BDF8');
  px(wlCtx, 4, 5, 2, 3, '#0284C7');
  px(wlCtx, 2, 3, 3, 1, '#334155');
  // Right bicycle (warm-yellow frame + basket)
  px(wlCtx, 10, 8, 3, 4, '#27272A');
  px(wlCtx, 11, 9, 1, 2, '#94A3B8');
  px(wlCtx, 9, 4, 4, 1, '#F59E0B');
  px(wlCtx, 10, 5, 2, 3, '#D97706');
  px(wlCtx, 10, 3, 3, 2, '#92400E');

  // 5. Golden-hour ginkgo street tree (夕陽銀杏行道樹)
  const [wallPlant, wpCtx] = makeOffscreen(16, 16);
  px(wpCtx, 0, 0, 16, 16, '#E2BE9F');
  // Curb planter ring
  px(wpCtx, 2, 11, 12, 4, '#8A7B73');
  px(wpCtx, 3, 12, 10, 2, '#6E5239');
  // Trunk
  px(wpCtx, 6, 8, 4, 5, '#6B4226');
  // Radiant golden-amber sunset foliage
  px(wpCtx, 2, 2, 12, 7, '#D98A2B');
  px(wpCtx, 3, 1, 10, 6, '#F0AE3E');
  px(wpCtx, 5, 2, 5, 3, '#FAD375');
  px(wpCtx, 4, 6, 3, 2, '#C26E24');

  // 6. Bus-stop wooden bench & route sign (公車站牌與長椅)
  const [wallDesk, wdCtx] = makeOffscreen(16, 16);
  px(wdCtx, 0, 0, 16, 16, '#E2BE9F');
  // Bus stop pole & blue circular sign on right
  px(wdCtx, 12, 3, 2, 12, '#475569');
  px(wdCtx, 10, 1, 5, 5, '#2563EB');
  px(wdCtx, 11, 2, 3, 3, '#FFFFFF');
  px(wdCtx, 12, 3, 1, 1, '#2563EB');
  // Wooden street bench on left
  px(wdCtx, 1, 7, 9, 2, '#9A5B32');
  px(wdCtx, 1, 10, 9, 2, '#B97445');
  px(wdCtx, 2, 12, 2, 3, '#4A3528');
  px(wdCtx, 7, 12, 2, 3, '#4A3528');

  // 7. Glowing red-white sunset street vending machine (街角販賣機)
  const [wallVending, wvCtx] = makeOffscreen(16, 16);
  px(wvCtx, 0, 0, 16, 16, '#E2BE9F');
  px(wvCtx, 2, 1, 12, 14, '#7F1D1D');
  px(wvCtx, 3, 2, 10, 12, '#DC4C3E');
  // Warm lit display window (glows nicely in sunset!)
  px(wvCtx, 4, 3, 8, 6, '#FFF7ED');
  px(wvCtx, 5, 4, 2, 2, '#F97316');
  px(wvCtx, 7, 4, 2, 2, '#10B981');
  px(wvCtx, 9, 4, 2, 2, '#0EA5E9');
  px(wvCtx, 5, 7, 2, 2, '#EAB308');
  px(wvCtx, 7, 7, 2, 2, '#EC4899');
  px(wvCtx, 9, 7, 2, 2, '#6366F1');
  px(wvCtx, 4, 11, 6, 2, '#1E293B');
  px(wvCtx, 11, 10, 1, 3, '#FDE047');

  // 8. Sunset road safety cones & traffic sign (路口護欄與三角錐)
  const [wallBulletin, wbCtx] = makeOffscreen(16, 16);
  px(wbCtx, 0, 0, 16, 16, '#E2BE9F');
  // Striped yellow-black street barrier
  px(wbCtx, 1, 6, 14, 4, '#FACC15');
  px(wbCtx, 3, 6, 2, 4, '#1F2937');
  px(wbCtx, 7, 6, 2, 4, '#1F2937');
  px(wbCtx, 11, 6, 2, 4, '#1F2937');
  // Orange traffic cone peeking on left & stand legs
  px(wbCtx, 2, 10, 2, 5, '#475569');
  px(wbCtx, 12, 10, 2, 5, '#475569');
  px(wbCtx, 6, 1, 4, 5, '#EA580C');
  px(wbCtx, 7, 3, 2, 1, '#FFFFFF');
  px(wbCtx, 5, 5, 6, 1, '#C2410C');

  // 9. Cozy Home Porch Gate (回家大門 — Locked vs Warm Lantern Unlocked!)
  const [exitLocked, elCtx] = makeOffscreen(16, 16);
  px(elCtx, 0, 0, 16, 16, '#E2BE9F');
  // Warm home eaves roof
  px(elCtx, 1, 1, 14, 4, '#9A3412');
  px(elCtx, 2, 2, 12, 2, '#C2410C');
  // Closed wooden home door
  px(elCtx, 3, 5, 10, 10, '#784421');
  px(elCtx, 4, 6, 8, 8, '#9A5B32');
  // Brass padlock
  px(elCtx, 6, 8, 4, 4, '#C88D26');
  px(elCtx, 7, 7, 2, 1, '#FDE047');
  px(elCtx, 7, 9, 2, 2, '#69440D');

  const [exitUnlocked, euCtx] = makeOffscreen(16, 16);
  px(euCtx, 0, 0, 16, 16, '#FEF3C7');
  // Cozy sunlit roof eaves
  px(euCtx, 1, 1, 14, 4, '#9A3412');
  px(euCtx, 2, 2, 12, 2, '#EA580C');
  // Open home doorway bathed in warm golden living-room light!
  px(euCtx, 3, 5, 10, 10, '#784421');
  px(euCtx, 4, 6, 8, 9, '#FDE68A');
  px(euCtx, 6, 7, 4, 7, '#FFFBEB');

  return {
    hallway,
    courtyard,
    wallClassroom,
    wallLocker,
    wallPlant,
    wallDesk,
    wallVending,
    wallBulletin,
    exitLocked,
    exitUnlocked,
  };
}

export function createTileAtlasForStage(stage: StageId): TileAtlas {
  return stage === 2 ? createAfterSchoolTileAtlas() : createCampusTileAtlas();
}

export function getTileCanvas(
  atlas: TileAtlas,
  tile: TileType,
  exitUnlocked: boolean
): HTMLCanvasElement {
  switch (tile) {
    case TileType.FloorCourtyard:
      return atlas.courtyard;
    case TileType.WallClassroom:
      return atlas.wallClassroom;
    case TileType.WallLocker:
      return atlas.wallLocker;
    case TileType.WallPlant:
      return atlas.wallPlant;
    case TileType.WallDesk:
      return atlas.wallDesk;
    case TileType.WallVending:
      return atlas.wallVending;
    case TileType.WallBulletin:
      return atlas.wallBulletin;
    case TileType.ExitGate:
      return exitUnlocked ? atlas.exitUnlocked : atlas.exitLocked;
    default:
      return atlas.hallway;
  }
}
