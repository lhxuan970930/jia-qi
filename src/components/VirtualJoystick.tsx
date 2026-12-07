import { useEffect, useRef, useState } from 'react';
import { Direction } from '../game/types';

interface VirtualJoystickProps {
  visible: boolean;
  onChange: (dx: number, dy: number) => void;
}

const OUTER_RADIUS = 60;
const MAX_KNOB_OFFSET = 40;
const DEADZONE_PX = 8;

/**
 * Zero-lag tactile virtual joystick for phones, tablets, and desktop:
 * - Tracks drag globally on `window` so sliding your thumb outside the ring never drops input
 * - Updates knob position directly via DOM ref (zero React re-renders per pointermove)
 * - Outputs immediate full-strength direction past a tiny 8px deadzone so movement speed
 *   and responsiveness match desktop keyboard controls 1:1
 */
export function VirtualJoystick({ visible, onChange }: VirtualJoystickProps) {
  const baseRef = useRef<HTMLDivElement | null>(null);
  const knobRef = useRef<HTMLDivElement | null>(null);
  const pointerIdRef = useRef<number | null>(null);
  const originRef = useRef<{ cx: number; cy: number }>({ cx: 0, cy: 0 });
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  const [active, setActive] = useState(false);
  const [activeDir, setActiveDir] = useState<Direction | null>(null);
  const activeDirRef = useRef<Direction | null>(null);

  const setKnobVisual = (kx: number, ky: number) => {
    if (knobRef.current) {
      knobRef.current.style.transform = `translate3d(${kx.toFixed(1)}px, ${ky.toFixed(1)}px, 0)`;
    }
  };

  const updateDirIndicator = (nextDir: Direction | null) => {
    if (activeDirRef.current !== nextDir) {
      activeDirRef.current = nextDir;
      setActiveDir(nextDir);
    }
  };

  const resetStick = () => {
    pointerIdRef.current = null;
    setActive(false);
    updateDirIndicator(null);
    setKnobVisual(0, 0);
    onChangeRef.current(0, 0);
  };

  const updateFromPoint = (clientX: number, clientY: number) => {
    const { cx, cy } = originRef.current;
    const rawDx = clientX - cx;
    const rawDy = clientY - cy;
    const dist = Math.hypot(rawDx, rawDy);

    if (dist < DEADZONE_PX) {
      setKnobVisual(rawDx * 0.45, rawDy * 0.45);
      updateDirIndicator(null);
      onChangeRef.current(0, 0);
      return;
    }

    const clamped = Math.min(dist, MAX_KNOB_OFFSET);
    const nx = rawDx / dist;
    const ny = rawDy / dist;
    setKnobVisual(nx * clamped, ny * clamped);

    const dominant: Direction =
      Math.abs(nx) >= Math.abs(ny) ? (nx > 0 ? 'right' : 'left') : ny > 0 ? 'down' : 'up';
    updateDirIndicator(dominant);

    // Immediate full unit vector once outside the small deadzone -> matches desktop WASD snappiness
    onChangeRef.current(nx, ny);
  };

  // Global window pointer listeners guarantee zero drop-out when thumb slides outside the ring
  useEffect(() => {
    const onWindowPointerMove = (e: PointerEvent) => {
      if (pointerIdRef.current === null || e.pointerId !== pointerIdRef.current) return;
      e.preventDefault();
      updateFromPoint(e.clientX, e.clientY);
    };

    const onWindowPointerEnd = (e: PointerEvent) => {
      if (pointerIdRef.current === null || e.pointerId !== pointerIdRef.current) return;
      resetStick();
    };

    const onWindowBlur = () => {
      if (pointerIdRef.current !== null) {
        resetStick();
      }
    };

    window.addEventListener('pointermove', onWindowPointerMove, { passive: false });
    window.addEventListener('pointerup', onWindowPointerEnd);
    window.addEventListener('pointercancel', onWindowPointerEnd);
    window.addEventListener('blur', onWindowBlur);

    return () => {
      window.removeEventListener('pointermove', onWindowPointerMove);
      window.removeEventListener('pointerup', onWindowPointerEnd);
      window.removeEventListener('pointercancel', onWindowPointerEnd);
      window.removeEventListener('blur', onWindowBlur);
    };
  }, []);

  // Reset if hidden mid-drag
  useEffect(() => {
    if (!visible && pointerIdRef.current !== null) {
      resetStick();
    }
  }, [visible]);

  if (!visible) return null;

  return (
    <div
      className="fixed bottom-3 left-3 sm:bottom-5 sm:left-5 z-30 pointer-events-auto select-none touch-none flex flex-col items-center gap-1"
      style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
      aria-label="虛擬搖桿"
      data-testid="virtual-joystick"
    >
      {/* Generous invisible hit pad around the visible ring so hurried thumb taps never miss */}
      <div
        role="application"
        aria-label="拖曳移動家祺"
        onPointerDown={(e) => {
          e.preventDefault();
          const el = baseRef.current;
          if (!el) return;
          const rect = el.getBoundingClientRect();
          originRef.current = {
            cx: rect.left + rect.width / 2,
            cy: rect.top + rect.height / 2,
          };
          pointerIdRef.current = e.pointerId;
          setActive(true);
          try {
            e.currentTarget.setPointerCapture(e.pointerId);
          } catch {
            // Window-level listeners still track the drag seamlessly even without capture
          }
          updateFromPoint(e.clientX, e.clientY);
        }}
        style={{ touchAction: 'none' }}
        className="p-3 cursor-pointer touch-none"
      >
        <div
          ref={baseRef}
          style={{
            width: OUTER_RADIUS * 2,
            height: OUTER_RADIUS * 2,
            backgroundColor: active ? 'rgba(255, 250, 240, 0.96)' : 'rgba(252, 248, 240, 0.92)',
            border: '3px solid #4A3728',
            boxShadow: 'inset 0 2px 0 rgba(255,255,255,0.78), 0 4px 0 rgba(74, 55, 40, 0.35)',
          }}
          className="relative rounded-full flex items-center justify-center pointer-events-none"
        >
          {/* Subtle inner guide cross */}
          <div className="absolute w-16 h-[2px] bg-[#4A3728]/12" />
          <div className="absolute h-16 w-[2px] bg-[#4A3728]/12" />

          {/* Active-lit cardinal direction markers */}
          <span
            className={`absolute top-1.5 text-[11px] font-bold transition-colors duration-75 ${
              activeDir === 'up' ? 'text-[#B85D3B] scale-125' : 'text-[#8A715C]'
            }`}
          >
            ▲
          </span>
          <span
            className={`absolute bottom-1.5 text-[11px] font-bold transition-colors duration-75 ${
              activeDir === 'down' ? 'text-[#B85D3B] scale-125' : 'text-[#8A715C]'
            }`}
          >
            ▼
          </span>
          <span
            className={`absolute left-2 text-[11px] font-bold transition-colors duration-75 ${
              activeDir === 'left' ? 'text-[#B85D3B] scale-125' : 'text-[#8A715C]'
            }`}
          >
            ◀
          </span>
          <span
            className={`absolute right-2 text-[11px] font-bold transition-colors duration-75 ${
              activeDir === 'right' ? 'text-[#B85D3B] scale-125' : 'text-[#8A715C]'
            }`}
          >
            ▶
          </span>

          {/* Zero-lag direct-DOM-transformed thumbstick knob */}
          <div
            ref={knobRef}
            style={{
              transform: 'translate3d(0px, 0px, 0)',
              willChange: 'transform',
              backgroundColor: active ? '#A44E2E' : '#D58762',
              border: '2.5px solid #3C2B1E',
              boxShadow: 'inset 0 2px 0 rgba(255,255,255,0.45), 0 3px 0 rgba(60,43,30,0.42)',
            }}
            className="w-12 h-12 rounded-full pointer-events-none transition-colors duration-75"
          />
        </div>
      </div>

      <span className="text-[10px] font-bold tracking-wider text-[#5A4433] bg-[#FCF8F0]/90 border border-[#4A3728]/50 px-2 py-0.5 pointer-events-none -mt-2">
        移動家祺
      </span>
    </div>
  );
}
