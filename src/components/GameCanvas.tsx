import React, { useRef, useEffect, useState } from 'react';
import { GameEngine } from '../game/engine';
import { CharacterDef, MissionDef, UpgradeItem, TacticalOrder } from '../types/game';
import { GameHUD } from './GameHUD';

interface GameCanvasProps {
  mission: MissionDef;
  squad: CharacterDef[];
  upgrades: UpgradeItem[];
  onGameOver: (stats: any) => void;
  onVictory: (stats: any) => void;
  onPause: () => void;
  isMuted: boolean;
  onToggleMute: () => void;
}

export const GameCanvas: React.FC<GameCanvasProps> = ({
  mission,
  squad,
  upgrades,
  onGameOver,
  onVictory,
  onPause,
  isMuted,
  onToggleMute
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<GameEngine | null>(null);
  const [, setRerender] = useState(0);

  // Joysticks touch tracking
  const movePadRef = useRef<HTMLDivElement | null>(null);
  const moveNubRef = useRef<HTMLDivElement | null>(null);
  const aimPadRef = useRef<HTMLDivElement | null>(null);
  const aimNubRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!canvasRef.current) return;

    // Resize canvas to match display
    const canvas = canvasRef.current;
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    const handleResize = () => {
      if (canvasRef.current) {
        canvasRef.current.width = window.innerWidth;
        canvasRef.current.height = window.innerHeight;
      }
    };
    window.addEventListener('resize', handleResize);

    // Initialize Game Engine
    const engine = new GameEngine(canvas, mission, squad, upgrades);
    engineRef.current = engine;

    engine.onStateChange = () => {
      setRerender(n => n + 1);
      if (engine.isGameOver) {
        onGameOver(engine.stats);
      } else if (engine.isVictory) {
        onVictory(engine.stats);
      }
    };

    engine.start();

    // Keyboard handlers
    const keysDown: { [key: string]: boolean } = {};
    const handleKeyDown = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      keysDown[key] = true;

      // Update movement vector
      let mx = 0, my = 0;
      if (keysDown['w'] || keysDown['arrowup']) my -= 1;
      if (keysDown['s'] || keysDown['arrowdown']) my += 1;
      if (keysDown['a'] || keysDown['arrowleft']) mx -= 1;
      if (keysDown['d'] || keysDown['arrowright']) mx += 1;
      engine.moveInput = { x: mx, y: my };

      // Ability hotkeys
      if (key === 'q') {
        engine.triggerActiveAbility(squad[0].id);
      }
      if (key === 'e' || key === ' ') {
        engine.triggerUltimate(squad[0].id);
      }

      // Tactical Orders hotkeys
      if (key === '1') engine.setTacticalOrder('free');
      if (key === '2') engine.setTacticalOrder('focus_fire');
      if (key === '3') engine.setTacticalOrder('defend');
      if (key === '4') engine.setTacticalOrder('unleash_synergy');

      if (key === 'escape') onPause();
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      keysDown[key] = false;

      let mx = 0, my = 0;
      if (keysDown['w'] || keysDown['arrowup']) my -= 1;
      if (keysDown['s'] || keysDown['arrowdown']) my += 1;
      if (keysDown['a'] || keysDown['arrowleft']) mx -= 1;
      if (keysDown['d'] || keysDown['arrowright']) mx += 1;
      engine.moveInput = { x: mx, y: my };
    };

    // Mouse handlers
    const handleMouseDown = (e: MouseEvent) => {
      engine.isMouseDown = true;
      engine.mousePos = { x: e.clientX, y: e.clientY };
    };
    const handleMouseUp = () => {
      engine.isMouseDown = false;
    };
    const handleMouseMove = (e: MouseEvent) => {
      engine.mousePos = { x: e.clientX, y: e.clientY };
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('mousedown', handleMouseDown);
    window.addEventListener('mouseup', handleMouseUp);
    window.addEventListener('mousemove', handleMouseMove);

    // Setup Dual Touch Joysticks
    const setupJoystick = (
      padEl: HTMLElement,
      nubEl: HTMLElement,
      onVector: (x: number, y: number, active: boolean) => void
    ) => {
      let touchId: number | null = null;
      let centerX = 0, centerY = 0;
      const maxDist = 32;

      const onTouchStart = (e: TouchEvent) => {
        if (touchId !== null) return;
        const touch = e.changedTouches[0];
        touchId = touch.identifier;
        const rect = padEl.getBoundingClientRect();
        centerX = rect.left + rect.width / 2;
        centerY = rect.top + rect.height / 2;
        padEl.classList.add('opacity-100');
        updatePosition(touch.clientX, touch.clientY);
        e.preventDefault();
      };

      const updatePosition = (clientX: number, clientY: number) => {
        const dx = clientX - centerX;
        const dy = clientY - centerY;
        const dist = Math.min(Math.hypot(dx, dy), maxDist);
        const angle = Math.atan2(dy, dx);
        const nx = Math.cos(angle) * dist;
        const ny = Math.sin(angle) * dist;
        nubEl.style.transform = `translate(calc(-50% + ${nx}px), calc(-50% + ${ny}px))`;
        onVector(dist > 5 ? Math.cos(angle) : 0, dist > 5 ? Math.sin(angle) : 0, dist > 5);
      };

      const onTouchMove = (e: TouchEvent) => {
        if (touchId === null) return;
        for (let i = 0; i < e.touches.length; i++) {
          if (e.touches[i].identifier === touchId) {
            updatePosition(e.touches[i].clientX, e.touches[i].clientY);
            break;
          }
        }
        e.preventDefault();
      };

      const onTouchEnd = (e: TouchEvent) => {
        for (let i = 0; i < e.changedTouches.length; i++) {
          if (e.changedTouches[i].identifier === touchId) {
            touchId = null;
            nubEl.style.transform = 'translate(-50%, -50%)';
            padEl.classList.remove('opacity-100');
            onVector(0, 0, false);
            break;
          }
        }
      };

      padEl.addEventListener('touchstart', onTouchStart, { passive: false });
      window.addEventListener('touchmove', onTouchMove, { passive: false });
      window.addEventListener('touchend', onTouchEnd);
      window.addEventListener('touchcancel', onTouchEnd);

      return () => {
        padEl.removeEventListener('touchstart', onTouchStart);
        window.removeEventListener('touchmove', onTouchMove);
        window.removeEventListener('touchend', onTouchEnd);
        window.removeEventListener('touchcancel', onTouchEnd);
      };
    };

    let cleanupMove: (() => void) | undefined;
    let cleanupAim: (() => void) | undefined;

    if (movePadRef.current && moveNubRef.current) {
      cleanupMove = setupJoystick(
        movePadRef.current,
        moveNubRef.current,
        (x, y) => {
          engine.moveInput = { x, y };
        }
      );
    }

    if (aimPadRef.current && aimNubRef.current) {
      cleanupAim = setupJoystick(
        aimPadRef.current,
        aimNubRef.current,
        (x, y, active) => {
          engine.aimInput = { active, x, y };
        }
      );
    }

    return () => {
      engine.stop();
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('mousedown', handleMouseDown);
      window.removeEventListener('mouseup', handleMouseUp);
      window.removeEventListener('mousemove', handleMouseMove);
      if (cleanupMove) cleanupMove();
      if (cleanupAim) cleanupAim();
    };
  }, [mission, squad, upgrades]);

  return (
    <div className="relative w-full h-full min-h-screen bg-black overflow-hidden select-none">
      {/* Canvas */}
      <canvas ref={canvasRef} className="w-full h-full block touch-none" />

      {/* Game HUD */}
      {engineRef.current && (
        <GameHUD
          engine={engineRef.current}
          onPause={onPause}
          isMuted={isMuted}
          onToggleMute={onToggleMute}
        />
      )}

      {/* Touch Joysticks for Mobile / Touch Devices (Z-10 so they never block HUD/modals) */}
      <div className={`md:hidden ${engineRef.current?.isPaused ? 'pointer-events-none opacity-0' : 'transition-opacity duration-200'}`}>
        {/* Movement Joystick (Bottom Left) */}
        <div
          ref={movePadRef}
          className="absolute bottom-4 left-4 w-20 h-20 rounded-full bg-white/10 border border-white/20 backdrop-blur-sm z-10 opacity-60 transition-opacity pointer-events-auto touch-none"
        >
          <div
            ref={moveNubRef}
            className="absolute top-1/2 left-1/2 w-8 h-8 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#ff9d42] border border-white shadow-md pointer-events-none"
          />
        </div>

        {/* Aim / Fire Joystick (Bottom Right) */}
        <div
          ref={aimPadRef}
          className="absolute bottom-4 right-4 w-20 h-20 rounded-full bg-white/10 border border-[#ff4757]/30 backdrop-blur-sm z-10 opacity-60 transition-opacity pointer-events-auto touch-none"
        >
          <div
            ref={aimNubRef}
            className="absolute top-1/2 left-1/2 w-8 h-8 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#ff4757] border border-white shadow-md pointer-events-none"
          />
        </div>
      </div>
    </div>
  );
};
