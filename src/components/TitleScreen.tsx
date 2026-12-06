import { PixelPortrait } from './PixelPortrait';

interface TitleScreenProps {
  onStart: () => void;
}

export function TitleScreen({ onStart }: TitleScreenProps) {
  return (
    <div
      className="fixed inset-0 z-20 flex flex-col items-center justify-between px-6 py-8 md:py-12"
      style={{ backgroundColor: 'rgba(247, 243, 234, 0.56)' }}
    >
      {/* Top quiet stage caption */}
      <div className="text-xs tracking-widest text-[#4A3728] font-bold bg-[#FCF8F0]/90 border border-[#4A3728]/40 px-3 py-1">
        第一關 · 校園晨霧迷宮
      </div>

      {/* Main focal lockup */}
      <main className="w-full max-w-2xl flex flex-col items-center text-center">
        {/* Bespoke inline SVG wooden campus signboard title emblem */}
        <svg
          viewBox="0 0 360 112"
          className="w-full max-w-[340px] h-auto mb-5"
          role="img"
          aria-label="家祺 遊戲標題"
        >
          {/* Hanging wooden campus plaque */}
          <rect x="26" y="14" width="308" height="84" fill="#FCF7EC" stroke="#4A3728" strokeWidth="4" />
          <rect x="34" y="22" width="292" height="68" fill="none" stroke="#CBB292" strokeWidth="2" />
          {/* Corner brass pins */}
          <rect x="38" y="26" width="6" height="6" fill="#B88338" />
          <rect x="316" y="26" width="6" height="6" fill="#B88338" />
          <rect x="38" y="80" width="6" height="6" fill="#B88338" />
          <rect x="316" y="80" width="6" height="6" fill="#B88338" />
          {/* Little pixel cherry blossom accent */}
          <rect x="64" y="42" width="8" height="8" fill="#F2AEBE" />
          <rect x="60" y="46" width="16" height="4" fill="#F2AEBE" />
          <rect x="66" y="46" width="4" height="4" fill="#FFF3B0" />
          {/* Pixel golden key accent */}
          <rect x="284" y="44" width="10" height="10" fill="#E8B42B" stroke="#593A0E" strokeWidth="2" />
          <rect x="294" y="48" width="12" height="4" fill="#E8B42B" stroke="#593A0E" strokeWidth="1.5" />
          <rect x="301" y="52" width="3" height="5" fill="#E8B42B" />
          {/* Primary Title Typography */}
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
            操控校園地圖 · 尋回三把鑰匙
          </text>
        </svg>

        {/* Clean single-panel character & goal overview (no nested card soup) */}
        <section className="pixel-panel w-full px-6 py-5 mb-7">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 items-end pb-4 border-b border-[#DFD2BE]">
            <div className="flex flex-col items-center">
              <PixelPortrait kind="jiaqi" scale={2.5} />
              <span className="mt-2 text-sm font-bold text-[#2E2118]">家祺</span>
              <span className="text-[11px] text-[#6D5643]">主角 · 50 HP</span>
            </div>

            <div className="flex flex-col items-center">
              <PixelPortrait kind="amos1" scale={2.5} />
              <span className="mt-2 text-sm font-bold text-[#8C4A2B]">Amos ①</span>
              <span className="text-[11px] text-[#6D5643]">直接追蹤型</span>
            </div>

            <div className="flex flex-col items-center">
              <PixelPortrait kind="amos2" scale={2.5} />
              <span className="mt-2 text-sm font-bold text-[#333B4D]">Amos ②</span>
              <span className="text-[11px] text-[#6D5643]">反向包夾型</span>
            </div>

            <div className="flex flex-col items-center">
              <PixelPortrait kind="amos3" scale={2.5} />
              <span className="mt-2 text-sm font-bold text-[#2F5D99]">Amos ③</span>
              <span className="text-[11px] text-[#6D5643]">預判追擊型</span>
            </div>
          </div>

          <p className="mt-3.5 text-xs sm:text-sm leading-relaxed text-[#4E3D2F]">
            家祺會停留在畫面正中央，請操控移動校園地圖揭開白色迷霧，找到散落角落的
            <strong className="text-[#8A5A12]"> 三把鑰匙 </strong>
            並抵達出口。Amos 每追擊 15 秒會反向退卻 5 秒；若被抓到將扣 5 滴血並退回 3 秒前的位置。
          </p>
        </section>

        {/* Primary CTA */}
        <button
          type="button"
          data-start="true"
          onClick={(e) => {
            e.currentTarget.blur();
            onStart();
          }}
          className="pixel-btn cursor-pointer bg-[#B85D3B] hover:bg-[#A44E2E] text-[#FFFBF4] font-pixel text-lg sm:text-xl tracking-widest px-10 py-3.5 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#4A3728]"
        >
          開始遊戲
        </button>
      </main>

      {/* Flat borderless bottom control hint */}
      <footer className="text-xs text-[#6B5747] tracking-wide text-center">
        WASD / 方向鍵 或 滑鼠拖曳操控地圖 · Enter 開始 · P 暫停 · M 靜音
      </footer>
    </div>
  );
}
