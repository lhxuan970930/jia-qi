import { useCallback, useEffect, useRef, useState } from 'react';
import { GameHud } from './components/GameHud';
import { StatusModal } from './components/StatusModal';
import { TitleScreen } from './components/TitleScreen';
import { SoundEngine } from './game/audio';
import { createInitialGameState, extractHudSnapshot, stepGame } from './game/engine';
import { CampusRenderer } from './game/renderer';
import { Direction, GameState, HudSnapshot, InputState } from './game/types';

function shouldAutostart(): boolean {
  if (typeof window === 'undefined') return false;
  return new URLSearchParams(window.location.search).get('autostart') === '1';
}

export default function App() {
  const initialScreen = shouldAutostart() ? 'playing' : 'title';

  const mainCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const minimapCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef<GameState>(createInitialGameState(initialScreen));
  const rendererRef = useRef<CampusRenderer | null>(null);
  const soundRef = useRef<SoundEngine | null>(null);

  const keysHeldRef = useRef<Set<string>>(new Set());
  const virtualDirRef = useRef<Record<Direction, boolean>>({
    up: false,
    down: false,
    left: false,
    right: false,
  });

  // Direct pointer/touch map dragging state: dragging the map shifts the campus beneath Jiaqi
  const dragRef = useRef<{
    active: boolean;
    pointerId: number;
    startX: number;
    startY: number;
    curX: number;
    curY: number;
  }>({
    active: false,
    pointerId: -1,
    startX: 0,
    startY: 0,
    curX: 0,
    curY: 0,
  });

  const [hud, setHud] = useState<HudSnapshot>(() => extractHudSnapshot(stateRef.current));
  const [muted, setMuted] = useState(false);

  const lastHudSignatureRef = useRef<string>('');

  const syncHudIfChanged = useCallback((force = false) => {
    const snap = extractHudSnapshot(stateRef.current);
    const sig = [
      snap.screen,
      snap.outcome,
      snap.hp,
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
      setHud(snap);
    }
  }, []);

  const clearInputs = useCallback(() => {
    keysHeldRef.current.clear();
    virtualDirRef.current = { up: false, down: false, left: false, right: false };
    dragRef.current.active = false;
  }, []);

  const startNewRun = useCallback(() => {
    clearInputs();
    stateRef.current = createInitialGameState('playing');
    document.body.dataset.state = 'playing';
    syncHudIfChanged(true);
    mainCanvasRef.current?.focus();
  }, [clearInputs, syncHudIfChanged]);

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
    stateRef.current = createInitialGameState('title');
    syncHudIfChanged(true);
  }, [clearInputs, syncHudIfChanged]);

  const toggleMute = useCallback(() => {
    if (!soundRef.current) soundRef.current = new SoundEngine();
    const nextMuted = soundRef.current.toggleMute();
    setMuted(nextMuted);
  }, []);

  const handleVirtualDir = useCallback((dir: Direction, active: boolean) => {
    virtualDirRef.current[dir] = active;
  }, []);

  // Store latest handlers in refs so main RAF effect mounts strictly once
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

    const resizeCanvas = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      canvas.width = Math.max(1, Math.floor(w));
      canvas.height = Math.max(1, Math.floor(h));
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.imageSmoothingEnabled = false;
    };

    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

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
        handlersRef.current.startNewRun();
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
        if (code === 'KeyR' && (st.screen === 'playing' || st.screen === 'paused' || st.screen === 'gameover')) {
          handlersRef.current.startNewRun();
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

    // Direct map-dragging pointer handlers on canvas
    const onPointerDown = (e: PointerEvent) => {
      if (stateRef.current.screen !== 'playing') return;
      dragRef.current = {
        active: true,
        pointerId: e.pointerId,
        startX: e.clientX,
        startY: e.clientY,
        curX: e.clientX,
        curY: e.clientY,
      };
      canvas.setPointerCapture?.(e.pointerId);
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!dragRef.current.active || dragRef.current.pointerId !== e.pointerId) return;
      dragRef.current.curX = e.clientX;
      dragRef.current.curY = e.clientY;
    };

    const onPointerUp = (e: PointerEvent) => {
      if (dragRef.current.pointerId === e.pointerId) {
        dragRef.current.active = false;
      }
    };

    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerup', onPointerUp);
    canvas.addEventListener('pointercancel', onPointerUp);

    let rafId = 0;
    let lastTime = performance.now();
    let frameCount = 0;

    const loop = (now: number) => {
      const rawDt = (now - lastTime) / 1000;
      lastTime = now;
      const nowSec = now / 1000;
      frameCount++;

      const held = keysHeldRef.current;
      const vDir = virtualDirRef.current;

      // Dragging the map left moves Jiaqi rightward through the campus (direct map manipulation)
      let dragDx = 0;
      let dragDy = 0;
      if (dragRef.current.active) {
        const dx = dragRef.current.startX - dragRef.current.curX;
        const dy = dragRef.current.startY - dragRef.current.curY;
        const dist = Math.hypot(dx, dy);
        if (dist > 14) {
          dragDx = dx / dist;
          dragDy = dy / dist;
        }
      }

      const input: InputState = {
        up: held.has('ArrowUp') || held.has('KeyW') || vDir.up,
        down: held.has('ArrowDown') || held.has('KeyS') || vDir.down,
        left: held.has('ArrowLeft') || held.has('KeyA') || vDir.left,
        right: held.has('ArrowRight') || held.has('KeyD') || vDir.right,
        dragDx,
        dragDy,
      };

      const events = stepGame(stateRef.current, input, rawDt);
      if (events.length > 0 && soundRef.current) {
        soundRef.current.playEvents(events);
      }

      // Render full-bleed campus viewport
      rendererRef.current?.renderMainViewport(
        ctx,
        window.innerWidth,
        window.innerHeight,
        stateRef.current,
        nowSec
      );

      // Render top-left rectangular black minimap at ~20Hz when mounted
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
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onWindowBlur);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerup', onPointerUp);
      canvas.removeEventListener('pointercancel', onPointerUp);
    };
  }, []);

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#F6F3EC]">
      {/* Isolated full-bleed Canvas2D playfield */}
      <canvas
        ref={mainCanvasRef}
        tabIndex={0}
        data-testid="game-canvas"
        aria-label="家祺校園迷宮畫布"
        className="pixel-canvas block w-full h-full outline-none cursor-grab active:cursor-grabbing"
      />

      {/* Title Screen Overlay */}
      {hud.screen === 'title' && <TitleScreen onStart={startNewRun} />}

      {/* Active Gameplay HUD */}
      {hud.screen !== 'title' && (
        <GameHud
          hud={hud}
          minimapCanvasRef={minimapCanvasRef}
          muted={muted}
          onToggleMute={toggleMute}
          onTogglePause={togglePause}
          onRestart={startNewRun}
          onVirtualDir={handleVirtualDir}
        />
      )}

      {/* Pause / Victory / Game Over Modal */}
      {(hud.screen === 'paused' || hud.screen === 'gameover') && (
        <StatusModal
          hud={hud}
          onResume={togglePause}
          onRestart={startNewRun}
          onBackToTitle={backToTitle}
        />
      )}
    </div>
  );
}
