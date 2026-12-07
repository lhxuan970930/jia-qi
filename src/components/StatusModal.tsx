import { DEFEAT_MESSAGE } from '../game/engine';
import { HudSnapshot } from '../game/types';

interface StatusModalProps {
  hud: HudSnapshot;
  onResume: () => void;
  onRestart: () => void;
  onNextStage: () => void;
  onSwitchStage: (stage: 1 | 2) => void;
  onBackToTitle: () => void;
}

function formatDuration(totalSec: number): string {
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export function StatusModal({
  hud,
  onResume,
  onRestart,
  onNextStage,
  onSwitchStage,
  onBackToTitle,
}: StatusModalProps) {
  const stageSubtitle =
    hud.stage === 2 ? '第二關 · 放學回家的路' : '第一關 · 校園晨霧迷宮';

  if (hud.screen === 'paused') {
    const otherStage: 1 | 2 = hud.stage === 1 ? 2 : 1;
    return (
      <div
        className="fixed inset-0 z-30 flex items-center justify-center p-4"
        style={{ backgroundColor: 'rgba(42, 32, 24, 0.56)' }}
        role="dialog"
        aria-modal="true"
        aria-labelledby="pause-title"
      >
        <div className="pixel-panel w-full max-w-sm px-6 py-7 text-center">
          <h2 id="pause-title" className="font-pixel text-2xl font-bold text-[#2E2118] mb-2">
            遊戲暫停
          </h2>
          <p className="text-xs text-[#6D5643] mb-6">{stageSubtitle}</p>

          <div className="grid grid-cols-3 gap-2 py-3 mb-6 border-y border-[#DFD2BE]">
            <div>
              <div className="text-[11px] text-[#7B6552]">剩餘血量</div>
              <div className="font-mono-num text-base font-bold text-[#2E2118]">
                {hud.hp}/{hud.maxHp}
              </div>
            </div>
            <div>
              <div className="text-[11px] text-[#7B6552]">剩餘體力</div>
              <div className="font-mono-num text-base font-bold text-[#2E2118]">
                {hud.stamina}/{hud.maxStamina}
              </div>
            </div>
            <div>
              <div className="text-[11px] text-[#7B6552]">已找鑰匙</div>
              <div className="font-mono-num text-base font-bold text-[#2E2118]">
                {hud.keysCollected}/{hud.totalKeys}
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-2.5">
            <button
              type="button"
              onClick={onResume}
              className="pixel-btn cursor-pointer bg-[#B85D3B] hover:bg-[#A44E2E] text-[#FFFBF4] font-bold py-2.5 px-4 whitespace-nowrap"
            >
              繼續遊戲
            </button>
            <button
              type="button"
              onClick={onRestart}
              className="pixel-btn cursor-pointer bg-[#F5ECDC] hover:bg-[#EBDEC8] text-[#3B2B1E] font-bold py-2.5 px-4 whitespace-nowrap"
            >
              刷新隨機地圖重玩
            </button>
            <button
              type="button"
              onClick={() => onSwitchStage(otherStage)}
              className="pixel-btn cursor-pointer bg-[#F5ECDC] hover:bg-[#EBDEC8] text-[#3B2B1E] font-bold py-2.5 px-4 whitespace-nowrap"
            >
              {otherStage === 2 ? '切換至第二關：回家的路' : '切換至第一關：校園迷宮'}
            </button>
            <button
              type="button"
              onClick={onBackToTitle}
              className="mt-1 text-xs font-medium text-[#6D5643] hover:text-[#2E2118] underline underline-offset-4 py-1.5 cursor-pointer"
            >
              返回標題畫面
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (hud.screen === 'gameover') {
    const isVictory = hud.outcome === 'victory';
    const hasNextStage = isVictory && hud.stage === 1;

    return (
      <div
        className="fixed inset-0 z-30 flex items-center justify-center p-4"
        style={{ backgroundColor: 'rgba(38, 29, 22, 0.62)' }}
        role="dialog"
        aria-modal="true"
        aria-labelledby="outcome-title"
      >
        <div className="pixel-panel w-full max-w-md px-7 py-7 text-center">
          <div className="text-xs font-bold tracking-widest text-[#7B614C] mb-2">
            {isVictory ? (hud.stage === 2 ? '第二關通關' : '第一關通關') : '體力耗盡'}
          </div>

          <h2
            id="outcome-title"
            data-testid="gameover-heading"
            className={`font-pixel text-2xl sm:text-3xl font-bold mb-3 ${
              isVictory ? 'text-[#1F6B43]' : 'text-[#991B1B]'
            }`}
          >
            {isVictory
              ? hud.stage === 2
                ? '順利回到溫暖的家！'
                : '順利走出校園迷宮！'
              : hud.defeatReason || DEFEAT_MESSAGE}
          </h2>

          <p className="text-xs sm:text-sm text-[#5A4738] mb-6 leading-relaxed">
            {isVictory
              ? hud.stage === 2
                ? '家祺在夕陽放學路上成功避開三位 Amos，安全抵達家門。'
                : '家祺集齊三把鑰匙走出校園，接下來準備踏上夕陽放學回家的路！'
              : '家祺的血量已歸零，無法再繼續應付三位 Amos 的追擊。'}
          </p>

          <div className="grid grid-cols-3 gap-3 py-3.5 mb-6 border-y border-[#DFD2BE]">
            <div>
              <div className="text-[11px] text-[#7B6552]">蒐集鑰匙</div>
              <div className="font-mono-num text-lg font-bold text-[#2E2118]">
                {hud.keysCollected}/{hud.totalKeys}
              </div>
            </div>
            <div>
              <div className="text-[11px] text-[#7B6552]">耗時</div>
              <div className="font-mono-num text-lg font-bold text-[#2E2118]">
                {formatDuration(hud.elapsedTime)}
              </div>
            </div>
            <div>
              <div className="text-[11px] text-[#7B6552]">
                {isVictory ? '剩餘血量' : '被抓次數'}
              </div>
              <div className="font-mono-num text-lg font-bold text-[#2E2118]">
                {isVictory ? `${hud.hp}/${hud.maxHp}` : `${hud.timesCaught} 次`}
              </div>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5 justify-center">
            {hasNextStage ? (
              <button
                type="button"
                data-start="true"
                onClick={onNextStage}
                className="pixel-btn cursor-pointer flex-1 bg-[#B85D3B] hover:bg-[#A44E2E] text-[#FFFBF4] font-bold py-2.5 px-5 whitespace-nowrap"
              >
                前往第二關：回家的路
              </button>
            ) : (
              <button
                type="button"
                data-start="true"
                onClick={onRestart}
                className="pixel-btn cursor-pointer flex-1 bg-[#B85D3B] hover:bg-[#A44E2E] text-[#FFFBF4] font-bold py-2.5 px-5 whitespace-nowrap"
              >
                {isVictory ? '隨機新地圖再玩一次' : '刷新地圖重新挑戰'}
              </button>
            )}
            <button
              type="button"
              onClick={onBackToTitle}
              className="pixel-btn cursor-pointer bg-[#F5ECDC] hover:bg-[#EBDEC8] text-[#3B2B1E] font-bold py-2.5 px-5 whitespace-nowrap"
            >
              返回標題
            </button>
          </div>
        </div>
      </div>
    );
  }

  return null;
}
