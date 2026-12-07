import { useRef, useState } from 'react';

interface VirtualJoystickProps {
  visible: boolean;
  onChange: (dx: number, dy: number) => void;
}

const OUTER_RADIUS = 58;
const MAX_KNOB_OFFSET = 38;

/**
 * Tactile analog virtual joystick for phones, tablets (portrait & landscape), and desktop toggle.
 */
export function VirtualJoystick({ visible, onChange }: VirtualJoystickProps) {
  const baseRef = useRef<HTMLDivElement | null>(null);
  const pointerIdRef = useRef<number | null>(null);
  const [knob, setKnob] = useState<{ x: number; y: number; active: boolean }>({
    x: 0,
    y: 0,
    active: false,
  });

  if (!visible) return null;

  const updateFromPoint = (clientX: number, clientY: number) => {
    const el = baseRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const rawDx = clientX - cx;
    const rawDy = clientY - cy;
    const dist = Math.hypot(rawDx, rawDy);

    if (dist < 4) {
      setKnob({ x: 0, y: 0, active: true });
      onChange(0, 0);
      return;
    }

    const clamped = Math.min(dist, MAX_KNOB_OFFSET);
    const nx = rawDx / dist;
    const ny = rawDy / dist;
    const kx = nx * clamped;
    const ky = ny * clamped;

    setKnob({ x: kx, y: ky, active: true });
    // Scale analog vector smoothly from 0..1
    const strength = Math.min(1, clamped / (MAX_KNOB_OFFSET * 0.74));
    onChange(nx * strength, ny * strength);
  };

  const resetStick = () => {
    pointerIdRef.current = null;
    setKnob({ x: 0, y: 0, active: false });
    onChange(0, 0);
  };

  return (
    <div
      className="fixed bottom-5 left-5 sm:bottom-6 sm:left-6 z-30 pointer-events-auto select-none touch-none flex flex-col items-center gap-1.5"
      style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
      aria-label="虛擬搖桿"
      data-testid="virtual-joystick"
    >
      <div
        ref={baseRef}
        role="application"
        aria-label="拖曳移動家祺"
        onPointerDown={(e) => {
          e.preventDefault();
          pointerIdRef.current = e.pointerId;
          try {
            e.currentTarget.setPointerCapture(e.pointerId);
          } catch {
            // Pointer capture may fail in synthetic or restricted WebView contexts
          }
          updateFromPoint(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => {
          if (pointerIdRef.current !== e.pointerId) return;
          e.preventDefault();
          updateFromPoint(e.clientX, e.clientY);
        }}
        onPointerUp={(e) => {
          if (pointerIdRef.current !== e.pointerId) return;
          resetStick();
        }}
        onPointerCancel={(e) => {
          if (pointerIdRef.current !== e.pointerId) return;
          resetStick();
        }}
        onLostPointerCapture={() => {
          if (pointerIdRef.current !== null) {
            resetStick();
          }
        }}
        style={{
          width: OUTER_RADIUS * 2,
          height: OUTER_RADIUS * 2,
          touchAction: 'none',
          backgroundColor: 'rgba(252, 248, 240, 0.92)',
          border: '3px solid #4A3728',
          boxShadow: 'inset 0 2px 0 rgba(255,255,255,0.75), 0 4px 0 rgba(74, 55, 40, 0.35)',
        }}
        className="relative rounded-full flex items-center justify-center cursor-pointer touch-none"
      >
        {/* Subtle cardinal direction markers */}
        <span className="absolute top-1.5 text-[10px] font-bold text-[#7A614C] pointer-events-none">▲</span>
        <span className="absolute bottom-1.5 text-[10px] font-bold text-[#7A614C] pointer-events-none">▼</span>
        <span className="absolute left-2 text-[10px] font-bold text-[#7A614C] pointer-events-none">◀</span>
        <span className="absolute right-2 text-[10px] font-bold text-[#7A614C] pointer-events-none">▶</span>

        {/* Tactile thumbstick knob */}
        <div
          style={{
            transform: `translate(${knob.x}px, ${knob.y}px)`,
            backgroundColor: knob.active ? '#A44E2E' : '#D58762',
            border: '2.5px solid #3C2B1E',
            boxShadow: 'inset 0 2px 0 rgba(255,255,255,0.45), 0 3px 0 rgba(60,43,30,0.42)',
          }}
          className="w-12 h-12 rounded-full pointer-events-none transition-colors duration-100"
        />
      </div>
      <span className="text-[10px] font-bold tracking-wider text-[#5A4433] bg-[#FCF8F0]/90 border border-[#4A3728]/50 px-2 py-0.5 pointer-events-none">
        移動家祺
      </span>
    </div>
  );
}
