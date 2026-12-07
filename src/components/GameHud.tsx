import { RefObject } from 'react';
import { HudSnapshot } from '../game/types';
import { VirtualJoystick } from './VirtualJoystick';

interface GameHudProps {
  hud: HudSnapshot;
  minimapCanvasRef: RefObject<HTMLCanvasElement | null>;
  muted: boolean;
  showJoystick: boolean;
  onToggleMute: () => void;
  onTogglePause: () => void;
  onToggleJoystick: () => void;
  onRestart: () => void;
  onJoystickChange: (dx: number, dy: number) => void;
}

function PixelKeyIcon({ filled }: { filled: boolean }) {
  return (
    <svg viewBox="0 0 24 24" className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" aria-hidden="true">
      <circle
        cx="8"
        cy="12"
        r="5"
        fill={filled ? '#F4C430' : '#E7DEC9'}
        stroke={filled ? '#593A0E' : '#9B8974'}
        strokeWidth="2"
      />
      <circle cx="8" cy="12" r="1.8" fill={filled ? '#593A0E' : '#C8B9A4'} />
      <path
        d="M13 12H21M18 12V16M21 12V15"
        stroke={filled ? '#593A0E' : '#9B8974'}
        strokeWidth="3.2"
        strokeLinecap="square"
      />
      <path
        d="M13 12H20.5M18 12V15.5M20.5 12V14.5"
        stroke={filled ? '#F4C430' : '#E7DEC9'}
        strokeWidth="1.4"
        strokeLinecap="square"
      />
    </svg>
  );
}

function PixelHeartIcon({ low }: { low: boolean }) {
  return (
    <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0" aria-hidden="true">
      <path
        d="M12 20.5L4.5 13C2.5 11 2.5 7.5 4.8 5.5C6.8 3.8 9.8 4.2 12 6.8C14.2 4.2 17.2 3.8 19.2 5.5C21.5 7.5 21.5 11 19.5 13L12 20.5Z"
        fill={low ? '#DC2626' : '#E05A47'}
        stroke="#4A211B"
        strokeWidth="2"
        strokeLinejoin="miter"
      />
      <rect x="6.5" y="7.5" width="2.5" height="2.5" fill="#FFD1C9" />
    </svg>
  );
}

function PixelBoltIcon({ boosted }: { boosted: boolean }) {
  return (
    <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0" aria-hidden="true">
      <path
        d="M13.5 2L5 13.5H11.5L10.5 22L19 10.5H12.5L13.5 2Z"
        fill={boosted ? '#38BDF8' : '#F59E0B'}
        stroke={boosted ? '#0C4A6E' : '#6B3F09'}
        strokeWidth="2"
        strokeLinejoin="miter"
      />
    </svg>
  );
}

export function GameHud({
  hud,
  minimapCanvasRef,
  muted,
  showJoystick,
  onToggleMute,
  onTogglePause,
  onToggleJoystick,
  onRestart,
  onJoystickChange,
}: GameHudProps) {
  const hpPercent = Math.max(0, Math.min(100, (hud.hp / hud.maxHp) * 100));
  const staminaPercent = Math.max(0, Math.min(100, (hud.stamina / hud.maxStamina) * 100));
  const isLowHp = hud.hp <= 15;
  const isLowStamina = hud.stamina <= 20;
  const isBoosted = hud.energyBoostTimer > 0;
  const isRetreat = hud.chasePhase === 'retreat';

  return (
    <div className="fixed inset-0 z-10 pointer-events-none p-2 sm:p-4">
      {/* TOP-LEFT: Rectangular Black Minimap */}
      <aside
        className="absolute top-2 left-2 sm:top-4 sm:left-4 flex flex-col gap-1"
        aria-label="校園小地圖"
      >
        <div className="pixel-panel-dark p-1">
          <canvas
            ref={minimapCanvasRef}
            width={200}
            height={152}
            data-testid="minimap-canvas"
            className="pixel-canvas block w-[124px] h-[94px] sm:w-[196px] sm:h-[148px]"
          />
        </div>
        <div className="flex items-center justify-between gap-1 text-[10px] sm:text-[11px] font-medium text-[#3E2F23] bg-[#FCF8F0]/92 border border-[#4A3728]/50 px-1.5 sm:px-2 py-0.5 whitespace-nowrap">
          <span className="font-bold text-[#6A4A32]">
            {hud.stage === 2 ? '第二關 · 回家的路' : '第一關 · 校園迷宮'}
          </span>
        </div>
        <div className="hidden sm:flex items-center gap-2 text-[10px] font-medium text-[#3E2F23] bg-[#FCF8F0]/90 border border-[#4A3728]/40 px-2 py-0.5 whitespace-nowrap">
          <span className="inline-flex items-center gap-1">
            <span className="inline-block w-2 h-2 bg-white border border-[#2C241E]" />
            家祺
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="inline-block w-2 h-2 bg-[#FACC15] border border-[#593A0E]" />
            鑰匙
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="inline-block w-2 h-2 bg-[#34D399] border border-[#14532D]" />
            出口
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="inline-block w-2 h-2 rounded-full bg-[#D97757]" />
            Amos
          </span>
        </div>
      </aside>

      {/* TOP-CENTER: Event / Caught / Item Alert Toast */}
      {hud.toast && (
        <div
          key={hud.toast.id}
          role="status"
          aria-live="polite"
          data-testid="game-toast"
          className={`animate-toast-pop fixed top-4 left-1/2 max-w-[90vw] sm:max-w-lg px-5 py-2.5 text-center border-2 font-bold text-sm sm:text-base tracking-wide ${
            hud.toast.tone === 'alert'
              ? 'bg-[#FFF3F0] border-[#8F281D] text-[#7D1D14] shadow-[0_4px_0_rgba(143,40,29,0.3)]'
              : hud.toast.tone === 'unlock'
              ? 'bg-[#EEFBF2] border-[#1E6F43] text-[#14532D] shadow-[0_4px_0_rgba(30,111,67,0.28)]'
              : hud.toast.tone === 'heal'
              ? 'bg-[#FFF1F2] border-[#BE123C] text-[#9F1239] shadow-[0_4px_0_rgba(190,18,60,0.25)]'
              : hud.toast.tone === 'boost'
              ? 'bg-[#ECFEFF] border-[#0369A1] text-[#0C4A6E] shadow-[0_4px_0_rgba(3,105,161,0.28)]'
              : hud.toast.tone === 'key'
              ? 'bg-[#FFFBEB] border-[#8C5B12] text-[#6B4208] shadow-[0_4px_0_rgba(140,91,18,0.28)]'
              : 'bg-[#FCF8F0] border-[#4A3728] text-[#3B2B1E] shadow-[0_4px_0_rgba(74,55,40,0.25)]'
          }`}
        >
          {hud.toast.text}
        </div>
      )}

      {/* TOP-RIGHT: HP, Stamina, Collected Keys, Chase/Retreat Countdown & Utility Controls */}
      <div className="absolute top-2 right-2 sm:top-4 sm:right-4 flex flex-col items-end gap-1.5 sm:gap-2">
        <section
          className="pixel-panel px-2.5 py-2 sm:px-4 sm:py-3 min-w-[172px] sm:min-w-[238px]"
          aria-label="遊戲狀態"
        >
          {/* HP Readout */}
          <div className="flex items-center justify-between gap-2 sm:gap-3 mb-1">
            <div className="flex items-center gap-1.5">
              <PixelHeartIcon low={isLowHp} />
              <span className="text-[11px] sm:text-xs font-bold tracking-wider text-[#5A4433]">血量</span>
            </div>
            <span
              data-testid="hud-hp"
              className={`font-mono-num text-xs sm:text-base font-bold leading-none ${
                isLowHp ? 'text-[#B91C1C]' : 'text-[#2E2118]'
              }`}
            >
              {hud.hp}
              <span className="text-[10px] sm:text-xs text-[#7D6856] font-medium"> / {hud.maxHp}</span>
            </span>
          </div>
          <div className="w-full h-2 sm:h-2.5 bg-[#E6DAC7] border border-[#4A3728] p-[1px] mb-1.5 sm:mb-2">
            <div
              className={`h-full transition-all duration-200 ${
                isLowHp ? 'bg-[#DC2626]' : 'bg-[#E05A47]'
              }`}
              style={{ width: `${hpPercent}%` }}
            />
          </div>

          {/* Stamina Readout (100 -> 1.2x speed, 0 -> 0.5x speed, Energy Drink -> x1.5) */}
          <div className="flex items-center justify-between gap-1.5 sm:gap-2 mb-1">
            <div className="flex items-center gap-1 sm:gap-1.5">
              <PixelBoltIcon boosted={isBoosted} />
              <span className="text-[11px] sm:text-xs font-bold tracking-wider text-[#5A4433]">體力</span>
              <span
                data-testid="hud-speed"
                className={`font-mono-num text-[10px] sm:text-[11px] font-bold ${
                  isBoosted ? 'text-[#0284C7]' : 'text-[#7B614C]'
                }`}
              >
                {hud.speedMultiplier.toFixed(1)}x
                {isBoosted ? ` (${hud.energyBoostTimer}s)` : ''}
              </span>
            </div>
            <span
              data-testid="hud-stamina"
              className={`font-mono-num text-xs sm:text-base font-bold leading-none ${
                isBoosted
                  ? 'text-[#0284C7]'
                  : isLowStamina
                  ? 'text-[#B45309]'
                  : 'text-[#2E2118]'
              }`}
            >
              {hud.stamina}
              <span className="text-[10px] sm:text-xs text-[#7D6856] font-medium"> / {hud.maxStamina}</span>
            </span>
          </div>
          <div className="w-full h-2 sm:h-2.5 bg-[#E6DAC7] border border-[#4A3728] p-[1px] mb-2 sm:mb-2.5">
            <div
              className={`h-full transition-all duration-150 ${
                isBoosted
                  ? 'bg-[#0EA5E9]'
                  : isLowStamina
                  ? 'bg-[#D97706]'
                  : 'bg-[#EAB308]'
              }`}
              style={{ width: `${staminaPercent}%` }}
            />
          </div>

          {/* Keys Readout */}
          <div className="flex items-center justify-between gap-2 sm:gap-3 py-1 sm:py-1.5 border-t border-[#E4D8C5]">
            <span className="text-[11px] sm:text-xs font-bold tracking-wider text-[#5A4433]">鑰匙</span>
            <div className="flex items-center gap-1 sm:gap-1.5" data-testid="hud-keys">
              {[0, 1, 2].map((i) => (
                <PixelKeyIcon key={i} filled={i < hud.keysCollected} />
              ))}
              <span className="font-mono-num text-xs sm:text-sm font-bold text-[#2E2118] ml-0.5 sm:ml-1">
                {hud.keysCollected}/{hud.totalKeys}
              </span>
            </div>
          </div>

          {/* Chase / Retreat Countdown Readout */}
          <div className="flex items-center justify-between gap-2 sm:gap-3 pt-1 sm:pt-1.5 border-t border-[#E4D8C5]">
            <div className="flex items-center gap-1 sm:gap-1.5">
              <svg viewBox="0 0 20 20" className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" aria-hidden="true">
                <circle
                  cx="10"
                  cy="10"
                  r="8"
                  fill={isRetreat ? '#DBEAFE' : '#FEE2E2'}
                  stroke={isRetreat ? '#1D4ED8' : '#991B1B'}
                  strokeWidth="2"
                />
                <path
                  d="M10 5.5V10L13 12"
                  stroke={isRetreat ? '#1D4ED8' : '#991B1B'}
                  strokeWidth="2"
                  strokeLinecap="square"
                />
              </svg>
              <span
                data-testid="hud-phase-label"
                className={`text-[11px] sm:text-xs font-bold whitespace-nowrap ${
                  isRetreat ? 'text-[#1E40AF]' : 'text-[#991B1B]'
                }`}
              >
                {isRetreat ? '退卻倒數' : '追擊倒數'}
              </span>
            </div>
            <span
              data-testid="hud-timer"
              className={`font-mono-num text-base sm:text-xl font-bold leading-none ${
                isRetreat ? 'text-[#1D4ED8]' : 'text-[#B91C1C]'
              }`}
            >
              {hud.phaseTimer}s
            </span>
          </div>
        </section>

        {/* Compact Utility Controls (Joystick Toggle, Mute, Pause, Refresh Random Map) */}
        <div className="flex items-center gap-1 sm:gap-1.5 pointer-events-auto">
          <button
            type="button"
            tabIndex={-1}
            aria-label={showJoystick ? '隱藏虛擬搖桿' : '顯示虛擬搖桿'}
            aria-pressed={showJoystick}
            title="顯示/隱藏虛擬搖桿"
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleJoystick();
            }}
            className={`pixel-btn cursor-pointer h-8 sm:h-9 px-2 flex items-center gap-1 text-[11px] sm:text-xs font-bold whitespace-nowrap ${
              showJoystick
                ? 'bg-[#6A4A32] hover:bg-[#583C28] text-[#FFFDF8]'
                : 'bg-[#FCF8F0] hover:bg-[#F2E9D9] text-[#3B2B1E]'
            }`}
          >
            <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" strokeWidth="2.2">
              <circle cx="12" cy="12" r="8" />
              <circle cx="12" cy="12" r="3" fill="currentColor" />
            </svg>
            <span>搖桿</span>
          </button>

          <button
            type="button"
            tabIndex={-1}
            aria-label={muted ? '開啟音效 (M)' : '靜音 (M)'}
            title={muted ? '開啟音效 [M]' : '靜音 [M]'}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleMute();
            }}
            className="pixel-btn cursor-pointer bg-[#FCF8F0] hover:bg-[#F2E9D9] text-[#3B2B1E] w-8 h-8 sm:w-9 sm:h-9 flex items-center justify-center"
          >
            {muted ? (
              <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.2">
                <path d="M11 5L6 9H2v6h4l5 4V5z" />
                <path d="M22 9l-6 6M16 9l6 6" />
              </svg>
            ) : (
              <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.2">
                <path d="M11 5L6 9H2v6h4l5 4V5z" />
                <path d="M15.5 8.5a5 5 0 010 7M18.5 5.5a9 9 0 010 13" />
              </svg>
            )}
          </button>

          <button
            type="button"
            tabIndex={-1}
            aria-label="暫停遊戲 (P)"
            title="暫停 [P]"
            onClick={(e) => {
              e.currentTarget.blur();
              onTogglePause();
            }}
            className="pixel-btn cursor-pointer bg-[#FCF8F0] hover:bg-[#F2E9D9] text-[#3B2B1E] w-8 h-8 sm:w-9 sm:h-9 flex items-center justify-center"
          >
            <svg viewBox="0 0 24 24" className="w-4 h-4" fill="currentColor">
              <rect x="6" y="5" width="4" height="14" />
              <rect x="14" y="5" width="4" height="14" />
            </svg>
          </button>

          <button
            type="button"
            tabIndex={-1}
            aria-label="刷新隨機地圖與道具 (R)"
            title="刷新隨機地圖、鑰匙與道具 [R]"
            onClick={(e) => {
              e.currentTarget.blur();
              onRestart();
            }}
            className="pixel-btn cursor-pointer bg-[#FCF8F0] hover:bg-[#F2E9D9] text-[#3B2B1E] h-8 sm:h-9 px-2 sm:px-2.5 flex items-center gap-1 text-[11px] sm:text-xs font-bold whitespace-nowrap"
          >
            <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" strokeWidth="2.2">
              <path d="M3 12a9 9 0 103-6.7L3 8" />
              <path d="M3 3v5h5" />
            </svg>
            <span>刷新</span>
          </button>
        </div>
      </div>

      {/* Mobile & Tablet Analog Virtual Joystick */}
      <VirtualJoystick visible={showJoystick} onChange={onJoystickChange} />
    </div>
  );
}
