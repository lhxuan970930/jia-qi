import { useCallback, useEffect, useRef, useState } from 'react';
import { GameHud } from './components/GameHud';
import { StatusModal } from './components/StatusModal';
import { TitleScreen } from './components/TitleScreen';
import { SoundEngine } from './game/audio';
import { createInitialGameState, extractHudSnapshot, stepGame } from './game/engine';
import { CampusRenderer } from './game/renderer';
import { GameState, HudSnapshot, InputState, StageId } from './game/types';

function parseUrlStartParams(): { autostart: boolean; stage: StageId } {
  if (typeof window === 'undefined') return { autostart: false, stage: 1 };
  const params = new URLSearchParams(window.location.search);
  const autostart = params.get('autostart') === '1';
  const stage: StageId = params.get('stage') === '2' ? 2 : 1;
  return { autostart, stage };
}

export default function App() {
  const { autostart, stage: initialStage } = parseUrlStartParams();
  const initialScreen = autostart ? 'playing' : 'title';

  const containerRef = useRef<HTMLDivElement | null>(null);
  const mainCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const minimapCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef<GameState>(createInitialGameState(initialScreen, initialStage));
  const rendererRef = useRef<CampusRenderer | null>(null);
  const soundRef = useRef<SoundEngine | null>(null);

  const keysHeldRef = useRef<Set<string>>(new Set());
  const joystickRef = useRef<{ dx: number; dy: number }>({ dx: 0, dy: 0 });

  const [selectedStage, setSelectedStage] = useState<StageId>(initialStage);
  const [hud, setHud] = useState<HudSnapshot>(() => extractHudSnapshot(stateRef.current));
  const [muted, setMuted] = useState(false);
  // Always show the virtual joystick by default so phones, iPads, Android tablets, and
  // desktop-mode tablet browsers NEVER miss it; players can still hide/show via the HUD toggle.
  const [showJoystick, setShowJoystick] = useState<boolean>(true);
  const showJoystickRef = useRef<boolean>(true);

  const lastHudSignatureRef = useRef<string>('');

  const syncHudIfChanged = useCallback((force = false) => {
    const snap = extractHudSnapshot(stateRef.current);
    const sig = [
      snap.screen,
      snap.outcome,
      snap.stage,
      snap.hp,
      snap.stamina,
      snap.energyBoostTimer,
      snap.keysCollected,
      snap.chasePhase,
      snap.phaseTimer,
      snap.timesCaught,
      snap.exploredPercent,
      snap.toast ? `${snap.toast.id}` : 'none',
    ].join('|');

    if (force || sig !== lastHudSignatureRef.current) {
      lastHudSignatureRef.current = sig;
      document.body.dataset.state = snap.screen;
      document.body.dataset.stage = String(snap.stage);
      setHud(snap);
    }
  }, []);

  const clearInputs = useCallback(() => {
    keysHeldRef.current.clear();
    joystickRef.current = { dx: 0, dy: 0 };
  }, []);

  const startNewRun = useCallback(
    (stageOverride?: StageId) => {
      clearInputs();
      const targetStage = stageOverride ?? stateRef.current.stage;
      setSelectedStage(targetStage);
      // Fresh unseeded call generates a brand-new random maze, random keys, and random items!
      stateRef.current = createInitialGameState('playing', targetStage);
      document.body.dataset.state = 'playing';
      document.body.dataset.stage = String(targetStage);
      syncHudIfChanged(true);
      mainCanvasRef.current?.focus();
    },
    [clearInputs, syncHudIfChanged]
  );

  const handleSelectStage = useCallback(
    (stage: StageId) => {
      setSelectedStage(stage);
      stateRef.current = createInitialGameState('title', stage);
      syncHudIfChanged(true);
    },
    [syncHudIfChanged]
  );

  const togglePause = useCallback(() => {
    const st = stateRef.current;
    if (st.screen === 'playing') {
      clearInputs();
      st.screen = 'paused';
      syncHudIfChanged(true);
    } else if (st.screen === 'paused') {
      clearInputs();
      st.screen = 'playing';
      syncHudIfChanged(true);
      mainCanvasRef.current?.focus();
    }
  }, [clearInputs, syncHudIfChanged]);

  const backToTitle = useCallback(() => {
    clearInputs();
    const curStage = stateRef.current.stage;
    setSelectedStage(curStage);
    stateRef.current = createInitialGameState('title', curStage);
    syncHudIfChanged(true);
  }, [clearInputs, syncHudIfChanged]);

  const handleNextStage = useCallback(() => {
    startNewRun(2);
  }, [startNewRun]);

  const toggleMute = useCallback(() => {
    if (!soundRef.current) soundRef.current = new SoundEngine();
    const nextMuted = soundRef.current.toggleMute();
    setMuted(nextMuted);
  }, []);

  const toggleJoystick = useCallback(() => {
    setShowJoystick((prev) => {
      const next = !prev;
      showJoystickRef.current = next;
      if (!next) {
        joystickRef.current = { dx: 0, dy: 0 };
      }
      return next;
    });
  }, []);

  const handleJoystickChange = useCallback((dx: number, dy: number) => {
    joystickRef.current = { dx, dy };
  }, []);

  const handlersRef = useRef({
    startNewRun,
    togglePause,
    toggleMute,
    syncHudIfChanged,
    clearInputs,
  });
  handlersRef.current = {
    startNewRun,
    togglePause,
    toggleMute,
    syncHudIfChanged,
    clearInputs,
  };

  useEffect(() => {
    document.body.dataset.state = stateRef.current.screen;
    document.body.dataset.stage = String(stateRef.current.stage);

    if (!rendererRef.current) {
      rendererRef.current = new CampusRenderer();
    }
    if (!soundRef.current) {
      soundRef.current = new SoundEngine();
    }

    const canvas = mainCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const getViewportSize = () => {
      const el = containerRef.current;
      const w = el?.clientWidth || window.innerWidth;
      const h = el?.clientHeight || window.innerHeight;
      return { w: Math.max(1, Math.floor(w)), h: Math.max(1, Math.floor(h)) };
    };

    const resizeCanvas = () => {
      const { w, h } = getViewportSize();
      canvas.width = w;
      canvas.height = h;
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.imageSmoothingEnabled = false;
    };

    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);
    window.visualViewport?.addEventListener('resize', resizeCanvas);

    const onKeyDown = (e: KeyboardEvent) => {
      const code = e.code;
      const st = stateRef.current;

      if (
        code === 'ArrowUp' ||
        code === 'ArrowDown' ||
        code === 'ArrowLeft' ||
        code === 'ArrowRight' ||
        code === 'Space'
      ) {
        e.preventDefault();
      }

      if (st.screen === 'title' && (code === 'Enter' || code === 'Space')) {
        e.preventDefault();
        handlersRef.current.startNewRun(st.stage);
        return;
      }

      if (!e.repeat) {
        if (code === 'KeyP' || code === 'Escape') {
          if (st.screen === 'playing' || st.screen === 'paused') {
            handlersRef.current.togglePause();
            return;
          }
        }
        if (code === 'KeyM') {
          handlersRef.current.toggleMute();
          return;
        }
        if (
          code === 'KeyR' &&
          (st.screen === 'playing' || st.screen === 'paused' || st.screen === 'gameover')
        ) {
          handlersRef.current.startNewRun(st.stage);
          return;
        }
      }

      keysHeldRef.current.add(code);
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keysHeldRef.current.delete(e.code);
    };

    const onWindowBlur = () => {
      handlersRef.current.clearInputs();
    };

    const onVisibilityChange = () => {
      if (document.hidden) {
        handlersRef.current.clearInputs();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onWindowBlur);
    document.addEventListener('visibilitychange', onVisibilityChange);

    let rafId = 0;
    let lastTime = performance.now();
    let frameCount = 0;

    const loop = (now: number) => {
      const rawDt = (now - lastTime) / 1000;
      lastTime = now;
      const nowSec = now / 1000;
      frameCount++;

      const held = keysHeldRef.current;
      const joy = joystickRef.current;

      const input: InputState = {
        up: held.has('ArrowUp') || held.has('KeyW'),
        down: held.has('ArrowDown') || held.has('KeyS'),
        left: held.has('ArrowLeft') || held.has('KeyA'),
        right: held.has('ArrowRight') || held.has('KeyD'),
        joyDx: joy.dx,
        joyDy: joy.dy,
      };

      const events = stepGame(stateRef.current, input, rawDt);
      if (events.length > 0 && soundRef.current) {
        soundRef.current.playEvents(events);
      }

      const { w: viewW, h: viewH } = getViewportSize();
      rendererRef.current?.renderMainViewport(
        ctx,
        viewW,
        viewH,
        stateRef.current,
        nowSec,
        showJoystickRef.current
      );

      const miniCanvas = minimapCanvasRef.current;
      if (miniCanvas && stateRef.current.screen !== 'title' && frameCount % 3 === 0) {
        const mCtx = miniCanvas.getContext('2d');
        if (mCtx) {
          rendererRef.current?.renderMinimap(
            mCtx,
            miniCanvas.width,
            miniCanvas.height,
            stateRef.current,
            nowSec
          );
        }
      }

      handlersRef.current.syncHudIfChanged(false);
      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resizeCanvas);
      window.visualViewport?.removeEventListener('resize', resizeCanvas);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onWindowBlur);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className="fixed inset-0 w-full h-full overflow-hidden select-none"
      style={{ backgroundColor: hud.stage === 2 ? '#F7EFE6' : '#F7F5F0' }}
    >
      <canvas
        ref={mainCanvasRef}
        tabIndex={0}
        data-testid="game-canvas"
        aria-label="家祺迷宮畫布"
        className="pixel-canvas block w-full h-full outline-none"
      />

      {hud.screen === 'title' && (
        <TitleScreen
          selectedStage={selectedStage}
          onSelectStage={handleSelectStage}
          onStart={(stage) => startNewRun(stage)}
        />
      )}

      {hud.screen !== 'title' && (
        <GameHud
          hud={hud}
          minimapCanvasRef={minimapCanvasRef}
          muted={muted}
          showJoystick={showJoystick}
          onToggleMute={toggleMute}
          onTogglePause={togglePause}
          onToggleJoystick={toggleJoystick}
          onRestart={() => startNewRun(stateRef.current.stage)}
          onJoystickChange={handleJoystickChange}
        />
      )}

      {(hud.screen === 'paused' || hud.screen === 'gameover') && (
        <StatusModal
          hud={hud}
          onResume={togglePause}
          onRestart={() => startNewRun(stateRef.current.stage)}
          onNextStage={handleNextStage}
          onSwitchStage={(stage) => startNewRun(stage)}
          onBackToTitle={backToTitle}
        />
      )}
    </div>
  );
}
