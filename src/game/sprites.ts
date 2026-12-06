import { AmosId, Direction, TileType } from './types';

export type CharacterKind = 'jiaqi' | 'amos1' | 'amos2' | 'amos3';

/**
 * Helper to draw crisp integer pixel rectangles onto a Canvas2D context.
 */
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
  frame: number // 0 = idle, 1 = left step, 2 = right step
): void {
  ctx.clearRect(0, 0, 16, 24);

  const bob = frame === 0 ? 0 : -1;
  const hairDark = '#151720';
  const hairHi = '#32374C';
  const skin = '#FBE2D0';
  const skinShade = '#E8C3AB';
  const maskMain = '#1B1D24';
  const maskHi = '#343844';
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

  // Back medium-long straight black hair (falls to mid-back / shoulders)
  px(ctx, 3, 4 + bob, 10, 11, hairDark);
  px(ctx, 4, 2 + bob, 8, 3, hairDark);
  px(ctx, 5, 1 + bob, 6, 1, hairDark);

  // Subtle hair sheen across top crown
  px(ctx, 5, 3 + bob, 2, 1, hairHi);
  px(ctx, 9, 3 + bob, 2, 1, hairHi);

  // Face / Head (facing down, left, right, or back of hair when up)
  if (dir === 'up') {
    // Full straight back hair flowing down past shoulders
    px(ctx, 3, 4 + bob, 10, 12, hairDark);
    px(ctx, 5, 5 + bob, 1, 8, hairHi);
    px(ctx, 10, 5 + bob, 1, 8, hairHi);
  } else {
    // Face
    const faceX = dir === 'left' ? 4 : dir === 'right' ? 6 : 5;
    px(ctx, faceX, 5 + bob, 6, 5, skin);
    // Straight bangs framing forehead
    px(ctx, 4, 4 + bob, 8, 2, hairDark);
    px(ctx, faceX + 2, 5 + bob, 1, 1, skin); // subtle fringe gap

    // Expressive dark eyes above mask
    if (dir === 'down') {
      px(ctx, 6, 6 + bob, 1, 2, '#1A1C26');
      px(ctx, 9, 6 + bob, 1, 2, '#1A1C26');
      // Tiny blush pixel
      px(ctx, 5, 7 + bob, 1, 1, '#F2B8B5');
      px(ctx, 10, 7 + bob, 1, 1, '#F2B8B5');
      // Black face mask (黑色口罩) with crisp pleat highlight & ear-loop line
      px(ctx, 5, 8 + bob, 6, 2, maskMain);
      px(ctx, 6, 8 + bob, 4, 1, '#3B4050');
      px(ctx, 7, 9 + bob, 2, 1, '#2D313E');
    } else if (dir === 'left') {
      px(ctx, 5, 6 + bob, 1, 2, '#1A1C26');
      px(ctx, 4, 8 + bob, 4, 2, maskMain);
      px(ctx, 5, 8 + bob, 2, 1, '#3B4050');
      // Mask ear strap
      px(ctx, 8, 8 + bob, 1, 1, '#4A5064');
    } else {
      px(ctx, 10, 6 + bob, 1, 2, '#1A1C26');
      px(ctx, 8, 8 + bob, 4, 2, maskMain);
      px(ctx, 9, 8 + bob, 2, 1, '#3B4050');
      px(ctx, 7, 8 + bob, 1, 1, '#4A5064');
    }

    // Long straight hair side locks framing face & reaching down to chest
    px(ctx, 3, 5 + bob, 2, 10, hairDark);
    px(ctx, 11, 5 + bob, 2, 10, hairDark);
  }

  // Neck
  px(ctx, 7, 10 + bob, 2, 1, skinShade);

  // White collared shirt (slender petite torso)
  px(ctx, 5, 11 + bob, 6, 4, shirt);
  px(ctx, 5, 14 + bob, 6, 1, shirtShade);
  // Crisp collar detail
  if (dir !== 'up') {
    px(ctx, 6, 11 + bob, 1, 1, collar);
    px(ctx, 9, 11 + bob, 1, 1, collar);
  }
  // Slender arms (white sleeves + skin hands)
  const armOffsetL = frame === 1 ? -1 : frame === 2 ? 1 : 0;
  const armOffsetR = -armOffsetL;
  px(ctx, 4, 11 + bob + (armOffsetL > 0 ? 1 : 0), 1, 3, shirtShade);
  px(ctx, 4, 14 + bob + (armOffsetL > 0 ? 1 : 0), 1, 1, skin);
  px(ctx, 11, 11 + bob + (armOffsetR > 0 ? 1 : 0), 1, 3, shirtShade);
  px(ctx, 11, 14 + bob + (armOffsetR > 0 ? 1 : 0), 1, 1, skin);

  // Dark navy plaid pleated short skirt (深藍色格紋短裙)
  px(ctx, 4, 15 + bob, 8, 4, skirtNavy);
  // Plaid horizontal & vertical grid lines
  px(ctx, 4, 16 + bob, 8, 1, skirtPlaid1);
  px(ctx, 6, 15 + bob, 1, 4, skirtPlaid1);
  px(ctx, 9, 15 + bob, 1, 4, skirtPlaid1);
  // Fine light plaid highlight intersections
  px(ctx, 6, 16 + bob, 1, 1, skirtPlaid2);
  px(ctx, 9, 16 + bob, 1, 1, skirtPlaid2);
  px(ctx, 5, 18 + bob, 1, 1, '#131D3A');
  px(ctx, 10, 18 + bob, 1, 1, '#131D3A');

  // Slender legs, white socks, and loafers
  px(ctx, 5, leftLegY, 2, 2, skin);
  px(ctx, 5, leftLegY + 2, 2, 1, sock);
  px(ctx, 5, leftLegY + 3, 2, 1, shoe);

  px(ctx, 9, rightLegY, 2, 2, skin);
  px(ctx, 9, rightLegY + 2, 2, 1, sock);
  px(ctx, 9, rightLegY + 3, 2, 1, shoe);
}

/**
 * Draws any of the 3 Amos characters (175cm, 58kg — taller male student with center-parted short hair):
 * - Amos 1: Black mask, center-parted short hair, white inner tee, cropped brown overshirt, blue jeans
 * - Amos 2: Center-parted short hair (no mask), white top, black jacket, dark blue jeans
 * - Amos 3: Black mask, center-parted short hair, white long-sleeve shirt + blue cotton cropped vest, dark navy dress pants
 * Native pixel grid: 16 x 26 (visibly taller than Jiaqi's 16 x 24!)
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

  // Head & Center-parted short hair (中分短髮)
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

    // Distinct Center-Parted Hair (中分): hair drapes left & right leaving forehead triangle in center!
    px(ctx, 4, 3 + bob, 3, 2, hairDark);
    px(ctx, 9, 3 + bob, 3, 2, hairDark);
    px(ctx, 4, 4 + bob, 2, 2, hairDark);
    px(ctx, 10, 4 + bob, 2, 2, hairDark);
    // Center part forehead reveal
    px(ctx, 7, 3 + bob, 2, 2, skin);

    const hasMask = amosId === 1 || amosId === 3;

    if (dir === 'down') {
      px(ctx, 6, 6 + bob, 1, 1, '#1B1C24');
      px(ctx, 9, 6 + bob, 1, 1, '#1B1C24');
      if (hasMask) {
        // Crisp 4px-wide black mask centered with 1px skin cheek margin & ear-loops
        px(ctx, 6, 7 + bob, 4, 3, maskMain);
        px(ctx, 7, 7 + bob, 2, 1, maskHi);
        px(ctx, 6, 8 + bob, 4, 1, '#2D3240');
        px(ctx, 5, 8 + bob, 1, 1, '#4A5064'); // left ear loop
        px(ctx, 10, 8 + bob, 1, 1, '#4A5064'); // right ear loop
      } else {
        // Amos 2: no mask, clean nose/mouth pixel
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

  // Neck
  px(ctx, 7, 10 + bob, 2, 1, skinShade);

  // Outfit by Amos ID (broader 8px male torso from x=4..11)
  const armLShift = frame === 1 ? -1 : frame === 2 ? 1 : 0;
  const armRShift = -armLShift;

  if (amosId === 1) {
    // Amos 1: White inner tee + cropped brown overshirt + blue jeans
    const brownMain = '#8C5A3C';
    const brownShade = '#6B4229';
    const brownHi = '#A97352';
    const jeans = '#4572A8';
    const jeansShade = '#315685';

    // White inner tee
    px(ctx, 6, 11 + bob, 4, 7, '#FFFFFF');
    px(ctx, 6, 17 + bob, 4, 1, '#E0E5EE');
    // Cropped brown overshirt (open front over white tee, stops cleanly at y=16!)
    px(ctx, 4, 11 + bob, 3, 5, brownMain);
    px(ctx, 9, 11 + bob, 3, 5, brownMain);
    if (dir === 'up') {
      px(ctx, 4, 11 + bob, 8, 5, brownMain);
      px(ctx, 5, 11 + bob, 6, 1, brownHi);
    } else {
      px(ctx, 5, 11 + bob, 1, 5, brownHi);
      px(ctx, 10, 11 + bob, 1, 5, brownHi);
    }
    // Brown overshirt sleeves + hands
    px(ctx, 3, 11 + bob + (armLShift > 0 ? 1 : 0), 1, 4, brownShade);
    px(ctx, 3, 15 + bob + (armLShift > 0 ? 1 : 0), 1, 1, skin);
    px(ctx, 12, 11 + bob + (armRShift > 0 ? 1 : 0), 1, 4, brownShade);
    px(ctx, 12, 15 + bob + (armRShift > 0 ? 1 : 0), 1, 1, skin);

    // Blue jeans (medium denim)
    px(ctx, 4, 18 + bob, 8, 2, jeans);
    px(ctx, 4, leftLegY, 3, 5, jeans);
    px(ctx, 4, leftLegY, 1, 5, jeansShade);
    px(ctx, 9, rightLegY, 3, 5, jeans);
    px(ctx, 11, rightLegY, 1, 5, jeansShade);
    // Sneakers
    px(ctx, 4, leftLegY + 5, 3, 2, '#ECEFF4');
    px(ctx, 9, rightLegY + 5, 3, 2, '#ECEFF4');
  } else if (amosId === 2) {
    // Amos 2: White top + black jacket + dark blue jeans
    const jacket = '#1E222B';
    const jacketHi = '#363D4D';
    const darkJeans = '#24385C';
    const darkJeansShade = '#192845';

    // White inner top
    px(ctx, 6, 11 + bob, 4, 7, '#F9FAFC');
    // Black jacket
    px(ctx, 4, 11 + bob, 3, 7, jacket);
    px(ctx, 9, 11 + bob, 3, 7, jacket);
    if (dir === 'up') {
      px(ctx, 4, 11 + bob, 8, 7, jacket);
      px(ctx, 5, 12 + bob, 6, 1, jacketHi);
    } else {
      px(ctx, 5, 11 + bob, 1, 6, jacketHi);
      px(ctx, 10, 11 + bob, 1, 6, jacketHi);
    }
    // Black jacket sleeves
    px(ctx, 3, 11 + bob + (armLShift > 0 ? 1 : 0), 1, 5, jacket);
    px(ctx, 3, 16 + bob + (armLShift > 0 ? 1 : 0), 1, 1, skin);
    px(ctx, 12, 11 + bob + (armRShift > 0 ? 1 : 0), 1, 5, jacket);
    px(ctx, 12, 16 + bob + (armRShift > 0 ? 1 : 0), 1, 1, skin);

    // Dark blue jeans
    px(ctx, 4, 18 + bob, 8, 2, darkJeans);
    px(ctx, 4, leftLegY, 3, 5, darkJeans);
    px(ctx, 4, leftLegY, 1, 5, darkJeansShade);
    px(ctx, 9, rightLegY, 3, 5, darkJeans);
    px(ctx, 11, rightLegY, 1, 5, darkJeansShade);
    // Dark sneakers
    px(ctx, 4, leftLegY + 5, 3, 2, '#2B2E38');
    px(ctx, 9, rightLegY + 5, 3, 2, '#2B2E38');
  } else {
    // Amos 3: White long-sleeve shirt + blue cotton cropped vest + dark navy dress pants
    const vestMain = '#4A82C4';
    const vestHi = '#6DA3E0';
    const vestShade = '#346199';
    const dressPants = '#192238';
    const dressPantsHi = '#273454';

    // White long-sleeve shirt base + collar + shirt tail peeking under cropped vest
    px(ctx, 4, 11 + bob, 8, 7, '#FFFFFF');
    px(ctx, 4, 17 + bob, 8, 1, '#DCE2EE');
    // Blue cotton cropped vest over chest (stops at y=16 so white shirt hem peeks below!)
    px(ctx, 5, 12 + bob, 6, 4, vestMain);
    px(ctx, 5, 15 + bob, 6, 1, vestShade);
    px(ctx, 6, 12 + bob, 4, 1, vestHi);
    // White V-collar peeking at top of vest
    if (dir !== 'up') {
      px(ctx, 7, 11 + bob, 2, 2, '#FFFFFF');
    }
    // White long sleeves clearly visible on both arms
    px(ctx, 3, 11 + bob + (armLShift > 0 ? 1 : 0), 2, 5, '#FFFFFF');
    px(ctx, 3, 15 + bob + (armLShift > 0 ? 1 : 0), 2, 1, '#D8DFEC');
    px(ctx, 3, 16 + bob + (armLShift > 0 ? 1 : 0), 1, 1, skin);

    px(ctx, 11, 11 + bob + (armRShift > 0 ? 1 : 0), 2, 5, '#FFFFFF');
    px(ctx, 11, 15 + bob + (armRShift > 0 ? 1 : 0), 2, 1, '#D8DFEC');
    px(ctx, 12, 16 + bob + (armRShift > 0 ? 1 : 0), 1, 1, skin);

    // Dark navy dress pants (深藍色西裝褲)
    px(ctx, 4, 18 + bob, 8, 2, dressPants);
    px(ctx, 4, leftLegY, 3, 5, dressPants);
    px(ctx, 5, leftLegY, 1, 5, dressPantsHi); // crisp trouser crease
    px(ctx, 9, rightLegY, 3, 5, dressPants);
    px(ctx, 10, rightLegY, 1, 5, dressPantsHi);
    // Dress shoes
    px(ctx, 4, leftLegY + 5, 3, 2, '#1A1718');
    px(ctx, 9, rightLegY + 5, 3, 2, '#1A1718');
  }

  // Retreat visual cue: cute pixel sweat drop floating beside head when retreating
  if (isRetreating) {
    px(ctx, 13, 3 + bob, 2, 3, '#7CC6FE');
    px(ctx, 13, 3 + bob, 1, 1, '#E0F4FF');
  }
}

/**
 * Draws a crisp 16x16 pixel golden key icon for in-world rendering.
 */
export function drawPixelKey(ctx: CanvasRenderingContext2D, x: number, y: number, scale: number): void {
  ctx.save();
  ctx.translate(Math.floor(x), Math.floor(y));
  const p = (gx: number, gy: number, w: number, h: number, color: string) => {
    ctx.fillStyle = color;
    ctx.fillRect(gx * scale, gy * scale, w * scale, h * scale);
  };

  // Dark outline for high readability against warm floor
  p(3, 2, 5, 5, '#593A0E');
  p(7, 4, 6, 3, '#593A0E');
  p(10, 6, 2, 3, '#593A0E');
  p(12, 6, 2, 2, '#593A0E');

  // Golden fill
  p(4, 3, 3, 3, '#F4C430');
  p(5, 4, 1, 1, '#593A0E'); // Key ring hole
  p(7, 5, 5, 1, '#F4C430');
  p(10, 6, 1, 2, '#E0A81E');
  p(12, 6, 1, 1, '#E0A81E');

  // Specular glint
  p(4, 3, 2, 1, '#FFF3B0');
  p(8, 5, 2, 1, '#FFF3B0');
  ctx.restore();
}

export interface TileAtlas {
  hallway: HTMLCanvasElement;
  courtyard: HTMLCanvasElement;
  wallClassroom: HTMLCanvasElement;
  wallLocker: HTMLCanvasElement;
  wallPlant: HTMLCanvasElement;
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
 * Pre-bakes 16x16 cozy campus pixel tiles for blazing fast 60fps Canvas2D rendering.
 */
export function createCampusTileAtlas(): TileAtlas {
  // 1. Warm honey-oak wooden hallway planks
  const [hallway, hCtx] = makeOffscreen(16, 16);
  px(hCtx, 0, 0, 16, 16, '#E4C9A0');
  px(hCtx, 0, 3, 16, 1, '#D3B284');
  px(hCtx, 0, 7, 16, 1, '#D3B284');
  px(hCtx, 0, 11, 16, 1, '#D3B284');
  px(hCtx, 0, 15, 16, 1, '#D3B284');
  // Staggered plank joints & warm highlight
  px(hCtx, 5, 0, 1, 3, '#CCA878');
  px(hCtx, 12, 4, 1, 3, '#CCA878');
  px(hCtx, 3, 8, 1, 3, '#CCA878');
  px(hCtx, 10, 12, 1, 3, '#CCA878');
  px(hCtx, 1, 1, 3, 1, '#EED7B4');
  px(hCtx, 8, 9, 4, 1, '#EED7B4');

  // 2. Central sunlit sandstone campus courtyard tile
  const [courtyard, cCtx] = makeOffscreen(16, 16);
  px(cCtx, 0, 0, 16, 16, '#EFE1C8');
  px(cCtx, 0, 0, 8, 8, '#E9D6B7');
  px(cCtx, 8, 8, 8, 8, '#E9D6B7');
  px(cCtx, 0, 7, 16, 1, '#D9C2A0');
  px(cCtx, 7, 0, 1, 16, '#D9C2A0');
  // Tiny fallen cherry blossom petal detail
  px(cCtx, 11, 3, 2, 1, '#F7B7C8');
  px(cCtx, 3, 12, 1, 1, '#F7B7C8');

  // 3. Cozy classroom wall (2.5D top plaster roof + wood trim + sunlit window)
  const [wallClassroom, wcCtx] = makeOffscreen(16, 16);
  // Roof / upper plaster cap
  px(wcCtx, 0, 0, 16, 7, '#F5ECE0');
  px(wcCtx, 0, 0, 16, 1, '#FFF9F0');
  px(wcCtx, 0, 6, 16, 1, '#C4A88B');
  // Front wall facade
  px(wcCtx, 0, 7, 16, 9, '#E8D5BD');
  // Warm cedar wood wainscoting at bottom
  px(wcCtx, 0, 12, 16, 4, '#8C5F3E');
  px(wcCtx, 0, 12, 16, 1, '#A4734E');
  px(wcCtx, 0, 15, 16, 1, '#5D3D26');
  // Classroom window pane
  px(wcCtx, 3, 8, 10, 4, '#6A4A32');
  px(wcCtx, 4, 9, 3, 2, '#A7D3E8');
  px(wcCtx, 9, 9, 3, 2, '#A7D3E8');
  px(wcCtx, 4, 9, 1, 1, '#DFF2FA');
  px(wcCtx, 9, 9, 1, 1, '#DFF2FA');

  // 4. Campus hallway lockers
  const [wallLocker, wlCtx] = makeOffscreen(16, 16);
  px(wlCtx, 0, 0, 16, 5, '#8AA8B3');
  px(wlCtx, 0, 0, 16, 1, '#B3CBD4');
  px(wlCtx, 0, 5, 16, 11, '#668794');
  // Two locker doors
  px(wlCtx, 1, 6, 6, 9, '#7698A6');
  px(wlCtx, 9, 6, 6, 9, '#7698A6');
  // Vents & handles
  px(wlCtx, 2, 7, 4, 1, '#47626E');
  px(wlCtx, 2, 9, 4, 1, '#47626E');
  px(wlCtx, 10, 7, 4, 1, '#47626E');
  px(wlCtx, 10, 9, 4, 1, '#47626E');
  px(wlCtx, 5, 11, 1, 2, '#E6D6B8');
  px(wlCtx, 13, 11, 1, 2, '#E6D6B8');
  px(wlCtx, 0, 15, 16, 1, '#3D535E');

  // 5. Potted courtyard greenery & cherry blossoms
  const [wallPlant, wpCtx] = makeOffscreen(16, 16);
  // Base courtyard floor behind planter
  px(wpCtx, 0, 0, 16, 16, '#E9D6B7');
  // Terracotta planter box
  px(wpCtx, 2, 9, 12, 6, '#B8694B');
  px(wpCtx, 1, 8, 14, 2, '#CE7D5D');
  px(wpCtx, 2, 14, 12, 1, '#844630');
  // Lush pixel shrub + sakura blossoms
  px(wpCtx, 2, 2, 12, 7, '#4F834B');
  px(wpCtx, 3, 1, 10, 6, '#67A35D');
  px(wpCtx, 5, 2, 4, 2, '#84BE74');
  px(wpCtx, 4, 4, 2, 2, '#F7B7C8');
  px(wpCtx, 10, 3, 2, 1, '#F7B7C8');
  px(wpCtx, 8, 6, 2, 1, '#FAD4DF');

  // 6. Campus Exit Gate (Locked)
  const [exitLocked, elCtx] = makeOffscreen(16, 16);
  px(elCtx, 0, 0, 16, 16, '#E9D6B7');
  // Brick pillars
  px(elCtx, 1, 1, 3, 14, '#B36B50');
  px(elCtx, 12, 1, 3, 14, '#B36B50');
  px(elCtx, 1, 1, 3, 2, '#E3C3A3');
  px(elCtx, 12, 1, 3, 2, '#E3C3A3');
  // Closed iron gate bars
  px(elCtx, 4, 3, 8, 1, '#4C566A');
  px(elCtx, 4, 12, 8, 1, '#4C566A');
  px(elCtx, 5, 3, 1, 10, '#4C566A');
  px(elCtx, 8, 3, 1, 10, '#4C566A');
  px(elCtx, 10, 3, 1, 10, '#4C566A');
  // Brass padlock in center
  px(elCtx, 6, 6, 4, 4, '#C88D26');
  px(elCtx, 7, 5, 2, 1, '#E7B94C');
  px(elCtx, 7, 7, 2, 2, '#69440D');

  // 7. Campus Exit Gate (Unlocked — warm glowing sunlit passage!)
  const [exitUnlocked, euCtx] = makeOffscreen(16, 16);
  px(euCtx, 0, 0, 16, 16, '#D9F5E3');
  px(euCtx, 4, 2, 8, 12, '#8FE3B0');
  px(euCtx, 5, 3, 6, 10, '#C4FAD8');
  // Brick pillars
  px(euCtx, 1, 1, 3, 14, '#B36B50');
  px(euCtx, 12, 1, 3, 14, '#B36B50');
  px(euCtx, 1, 1, 3, 2, '#F7E1B5');
  px(euCtx, 12, 1, 3, 2, '#F7E1B5');
  // Open archway glint
  px(euCtx, 7, 5, 2, 6, '#FFFFFF');

  return {
    hallway,
    courtyard,
    wallClassroom,
    wallLocker,
    wallPlant,
    exitLocked,
    exitUnlocked,
  };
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
    case TileType.ExitGate:
      return exitUnlocked ? atlas.exitUnlocked : atlas.exitLocked;
    default:
      return atlas.hallway;
  }
}
