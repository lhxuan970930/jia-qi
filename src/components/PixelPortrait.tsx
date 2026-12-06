import { useEffect, useRef } from 'react';
import { CharacterKind, drawAmosPixelSprite, drawJiaqiPixelSprite } from '../game/sprites';

interface PixelPortraitProps {
  kind: CharacterKind;
  scale?: number;
  className?: string;
}

export function PixelPortrait({ kind, scale = 3, className = '' }: PixelPortraitProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const w = 16;
  const h = kind === 'jiaqi' ? 24 : 26;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, w, h);

    if (kind === 'jiaqi') {
      drawJiaqiPixelSprite(ctx, 'down', 0);
    } else if (kind === 'amos1') {
      drawAmosPixelSprite(ctx, 1, 'down', 0, false);
    } else if (kind === 'amos2') {
      drawAmosPixelSprite(ctx, 2, 'down', 0, false);
    } else {
      drawAmosPixelSprite(ctx, 3, 'down', 0, false);
    }
  }, [kind, w, h]);

  return (
    <canvas
      ref={canvasRef}
      width={w}
      height={h}
      style={{ width: w * scale, height: h * scale }}
      className={`pixel-canvas block shrink-0 ${className}`}
      aria-hidden="true"
    />
  );
}
