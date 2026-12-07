import { StageId } from '../game/types';
import { PixelPortrait } from './PixelPortrait';

interface TitleScreenProps {
  selectedStage: StageId;
  onSelectStage: (stage: StageId) => void;
  onStart: (stage: StageId) => void;
}

export function TitleScreen({ selectedStage, onSelectStage, onStart }: TitleScreenProps) {
  return (
    <div
      className="fixed inset-0 z-20 overflow-y-auto"
      style={{
        backgroundColor:
          selectedStage === 2 ? 'rgba(248, 236, 224, 0.56)' : 'rgba(247, 243, 234, 0.56)',
      }}
    >
      <div className="min-h-full flex flex-col items-center justify-between px-5 py-6 md:py-10">
      {/* Top Stage Selector Segmented Control */}
      <div
        className="flex items-center gap-1 p-1 bg-[#FCF8F0]/95 border-2 border-[#4A3728] shrink-0"
        role="group"
        aria-label="關卡選擇"
      >
        <button
          type="button"
          data-testid="select-stage-1"
          aria-pressed={selectedStage === 1}
          onClick={(e) => {
            e.currentTarget.blur();
            onSelectStage(1);
          }}
          className={`cursor-pointer px-3.5 py-1.5 text-xs sm:text-sm font-bold transition-colors whitespace-nowrap ${
            selectedStage === 1
              ? 'bg-[#B85D3B] text-[#FFFBF4]'
              : 'text-[#5A4433] hover:bg-[#EFE5D4]'
          }`}
        >
          第一關 · 校園迷宮
        </button>
        <button
          type="button"
          data-testid="select-stage-2"
          aria-pressed={selectedStage === 2}
          onClick={(e) => {
            e.currentTarget.blur();
            onSelectStage(2);
          }}
          className={`cursor-pointer px-3.5 py-1.5 text-xs sm:text-sm font-bold transition-colors whitespace-nowrap ${
            selectedStage === 2
              ? 'bg-[#B85D3B] text-[#FFFBF4]'
              : 'text-[#5A4433] hover:bg-[#EFE5D4]'
          }`}
        >
          第二關 · 回家的路
        </button>
      </div>

      {/* Main focal lockup */}
      <main className="w-full max-w-2xl flex flex-col items-center text-center my-4">
        <svg
          viewBox="0 0 360 112"
          className="w-full max-w-[330px] h-auto mb-4"
          role="img"
          aria-label="家祺 遊戲標題"
        >
          <rect
            x="26"
            y="14"
            width="308"
            height="84"
            fill="#FCF7EC"
            stroke="#4A3728"
            strokeWidth="4"
          />
          <rect
            x="34"
            y="22"
            width="292"
            height="68"
            fill="none"
            stroke={selectedStage === 2 ? '#D99B66' : '#CBB292'}
            strokeWidth="2"
          />
          <rect x="38" y="26" width="6" height="6" fill="#B88338" />
          <rect x="316" y="26" width="6" height="6" fill="#B88338" />
          <rect x="38" y="80" width="6" height="6" fill="#B88338" />
          <rect x="316" y="80" width="6" height="6" fill="#B88338" />
          {/* Blossom / Ginkgo pixel accent */}
          <rect
            x="64"
            y="42"
            width="8"
            height="8"
            fill={selectedStage === 2 ? '#F5B841' : '#F2AEBE'}
          />
          <rect
            x="60"
            y="46"
            width="16"
            height="4"
            fill={selectedStage === 2 ? '#F5B841' : '#F2AEBE'}
          />
          <rect x="66" y="46" width="4" height="4" fill="#FFF3B0" />
          {/* Pixel golden key accent */}
          <rect
            x="284"
            y="44"
            width="10"
            height="10"
            fill="#E8B42B"
            stroke="#593A0E"
            strokeWidth="2"
          />
          <rect
            x="294"
            y="48"
            width="12"
            height="4"
            fill="#E8B42B"
            stroke="#593A0E"
            strokeWidth="1.5"
          />
          <rect x="301" y="52" width="3" height="5" fill="#E8B42B" />
          <text
            x="180"
            y="66"
            textAnchor="middle"
            fill="#2E2118"
            fontFamily="'DotGothic16', 'Noto Sans TC', sans-serif"
            fontSize="44"
            fontWeight="700"
            letterSpacing="12"
          >
            家祺
          </text>
          <text
            x="180"
            y="84"
            textAnchor="middle"
            fill="#7B614C"
            fontFamily="'Noto Sans TC', sans-serif"
            fontSize="11"
            fontWeight="500"
            letterSpacing="3"
          >
            {selectedStage === 2 ? '第二關：夕陽放學回家的路' : '第一關：溫馨校園迷宮'}
          </text>
        </svg>

        {/* Cast & Item Guide Panel */}
        <section className="pixel-panel w-full px-5 sm:px-6 py-4 sm:py-5 mb-6">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4 items-end pb-4 border-b border-[#DFD2BE]">
            <div className="flex flex-col items-center">
              <PixelPortrait kind="jiaqi" scale={2.4} />
              <span className="mt-1.5 text-sm font-bold text-[#2E2118]">家祺</span>
              <span className="text-[11px] text-[#6D5643]">50 HP · 100 體力</span>
            </div>

            <div className="flex flex-col items-center">
              <PixelPortrait kind="amos1" scale={2.4} />
              <span className="mt-1.5 text-sm font-bold text-[#8C4A2B]">Amos ①</span>
              <span className="text-[11px] text-[#6D5643]">直接追蹤型</span>
            </div>

            <div className="flex flex-col items-center">
              <PixelPortrait kind="amos2" scale={2.4} />
              <span className="mt-1.5 text-sm font-bold text-[#333B4D]">Amos ②</span>
              <span className="text-[11px] text-[#6D5643]">反向包夾型</span>
            </div>

            <div className="flex flex-col items-center">
              <PixelPortrait kind="amos3" scale={2.4} />
              <span className="mt-1.5 text-sm font-bold text-[#2F5D99]">Amos ③</span>
              <span className="text-[11px] text-[#6D5643]">預判追擊型</span>
            </div>
          </div>

          <p className="mt-3 text-xs sm:text-sm leading-relaxed text-[#4E3D2F]">
            移動家祺探索隨機生成的迷宮，收集
            <strong className="text-[#8A5A12]"> 三把鑰匙 </strong>
            並抵達出口。移動會消耗體力並影響速度（1.2x→0.5x），沿路可撿取
            <strong className="text-[#BE123C]"> 愛心(+5血)</strong>、
            <strong className="text-[#7C4A21]"> 巧克力(+20體力)</strong> 與
            <strong className="text-[#0369A1]"> 能量飲料(1.5x加速)</strong>。
          </p>
        </section>

        {/* Primary CTA */}
        <button
          type="button"
          data-start="true"
          onClick={(e) => {
            e.currentTarget.blur();
            onStart(selectedStage);
          }}
          className="pixel-btn cursor-pointer bg-[#B85D3B] hover:bg-[#A44E2E] text-[#FFFBF4] font-pixel text-lg sm:text-xl tracking-widest px-10 py-3.5 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#4A3728]"
        >
          {selectedStage === 2 ? '開始第二關' : '開始遊戲'}
        </button>
      </main>

      {/* Flat borderless bottom control hint */}
      <footer className="text-xs text-[#5A4738] tracking-wide text-center bg-[#FCF8F0]/75 px-3 py-1 shrink-0">
        WASD / 方向鍵（平板與手機提供左下角虛擬搖桿）· R 刷新隨機地圖 · P 暫停 · M 靜音
      </footer>
      </div>
    </div>
  );
}
