import React, { useRef, useEffect, useState } from 'react';
import { GameEngine } from '../game/engine';
import { CharacterDef, MissionDef, UpgradeItem, TacticalOrder } from '../types/game';
import { GameHUD } from './GameHUD';
import { OnScreenControls } from './OnScreenControls';
import { Brawl3DRenderer } from '../game/Brawl3DRenderer';
import { Box, Layers, Eye } from 'lucide-react';
import { sound } from '../game/audio';

interface GameCanvasProps {
  mission: MissionDef;
  squad: CharacterDef[];
  upgrades: UpgradeItem[];
  onGameOver: (stats: any) => void;
  onVictory: (stats: any) => void;
  isPaused?: boolean;
  onPause: () => void;
  onResume?: () => void;
  isMuted: boolean;
  onToggleMute: () => void;
  isCustomizingControls?: boolean;
  onExitCustomizeControls?: () => void;
  onOpenCustomizeControls?: () => void;
}

export const GameCanvas: React.FC<GameCanvasProps> = ({
  mission,
  squad,
  upgrades,
  onGameOver,
  onVictory,
  isPaused,
  onPause,
  onResume,
  isMuted,
  onToggleMute,
  isCustomizingControls,
  onExitCustomizeControls,
  onOpenCustomizeControls
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const threeContainerRef = useRef<HTMLDivElement | null>(null);
  const brawl3dRef = useRef<Brawl3DRenderer | null>(null);
  const engineRef = useRef<GameEngine | null>(null);

  const [, setRerender] = useState(0);
  const [engineReady, setEngineReady] = useState(false);
  const [localCustomizing, setLocalCustomizing] = useState(false);

  // 3D Brawl Stars perspective state (defaults to true)
  const [is3DMode, setIs3DMode] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('brawl_3d_mode');
      return saved !== null ? saved === 'true' : true;
    } catch {
      return true;
    }
  });

  const isEditingControls = isCustomizingControls !== undefined ? isCustomizingControls : localCustomizing;
  const isEffectivelyPaused = Boolean(isPaused || isEditingControls);

  const handleOpenControlsEditor = () => {
    if (onOpenCustomizeControls) {
      onOpenCustomizeControls();
    } else {
      setLocalCustomizing(true);
    }
  };

  const handleExitControlsEditor = () => {
    if (onExitCustomizeControls) {
      onExitCustomizeControls();
    } else {
      setLocalCustomizing(false);
    }
  };

  // Pause the game loop while paused or positioning controls
  useEffect(() => {
    if (engineRef.current) {
      engineRef.current.isPaused = isEffectivelyPaused;
      if (isEffectivelyPaused) {
        engineRef.current.moveInput = { x: 0, y: 0 };
        engineRef.current.aimInput = { active: false, x: 0, y: 0 };
        engineRef.current.isMouseDown = false;
      }
    }
  }, [isEffectivelyPaused]);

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
    engine.isPaused = isEffectivelyPaused;
    engine.is3DMode = is3DMode;
    engineRef.current = engine;
    setEngineReady(true);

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

      // Toggle 3D Brawl / 2D perspective with 'v'
      if (key === 'v') {
        sound.playButtonClick();
        setIs3DMode(prev => !prev);
        return;
      }

      // Toggle pause with Escape
      if (key === 'escape') {
        if (engine.isPaused) {
          if (onResume) onResume();
        } else {
          onPause();
        }
        return;
      }

      // If the game is paused or editing controls, do not accept gameplay commands
      if (engine.isPaused) return;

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
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      keysDown[key] = false;

      if (engine.isPaused) {
        engine.moveInput = { x: 0, y: 0 };
        return;
      }

      let mx = 0, my = 0;
      if (keysDown['w'] || keysDown['arrowup']) my -= 1;
      if (keysDown['s'] || keysDown['arrowdown']) my += 1;
      if (keysDown['a'] || keysDown['arrowleft']) mx -= 1;
      if (keysDown['d'] || keysDown['arrowright']) mx += 1;
      engine.moveInput = { x: mx, y: my };
    };

    // Mouse handlers
    const handleMouseDown = (e: MouseEvent) => {
      if (engine.isPaused) return;
      engine.isMouseDown = true;
      engine.mousePos = { x: e.clientX, y: e.clientY };
    };
    const handleMouseUp = () => {
      engine.isMouseDown = false;
    };
    const handleMouseMove = (e: MouseEvent) => {
      if (engine.isPaused) return;
      engine.mousePos = { x: e.clientX, y: e.clientY };
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('mousedown', handleMouseDown);
    window.addEventListener('mouseup', handleMouseUp);
    window.addEventListener('mousemove', handleMouseMove);

    return () => {
      setEngineReady(false);
      engine.stop();
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('mousedown', handleMouseDown);
      window.removeEventListener('mouseup', handleMouseUp);
      window.removeEventListener('mousemove', handleMouseMove);
    };
  }, [mission, squad, upgrades]);

  // Synchronize 3D / 2D renderer
  useEffect(() => {
    if (!engineReady || !engineRef.current) return;

    engineRef.current.is3DMode = is3DMode;
    try {
      localStorage.setItem('brawl_3d_mode', String(is3DMode));
    } catch {
      // ignore
    }

    if (is3DMode && threeContainerRef.current) {
      if (brawl3dRef.current) {
        brawl3dRef.current.dispose();
      }
      const r3d = new Brawl3DRenderer(threeContainerRef.current, engineRef.current, mission, squad);
      brawl3dRef.current = r3d;
    } else if (!is3DMode && brawl3dRef.current) {
      brawl3dRef.current.dispose();
      brawl3dRef.current = null;
    }

    return () => {
      if (brawl3dRef.current) {
        brawl3dRef.current.dispose();
        brawl3dRef.current = null;
      }
    };
  }, [engineReady, is3DMode, mission, squad]);

  return (
    <div className="relative w-full h-full min-h-screen bg-black overflow-hidden select-none">
      {/* 3D Container for Brawl Stars Style Three.js Engine */}
      <div
        ref={threeContainerRef}
        className={`absolute inset-0 w-full h-full pointer-events-none transition-opacity duration-300 ${
          is3DMode ? 'opacity-100 z-0' : 'opacity-0 pointer-events-none -z-10'
        }`}
      />

      {/* 2D Fallback Canvas */}
      <canvas
        ref={canvasRef}
        className={`w-full h-full block touch-none ${
          is3DMode ? 'opacity-0 pointer-events-none absolute inset-0' : 'opacity-100'
        }`}
      />

      {/* Floating 3D / 2D Perspective Quick Switch Pill */}
      <div className="absolute top-2.5 left-1/2 -translate-x-1/2 z-30 flex items-center gap-1 bg-[#150a06]/90 backdrop-blur-md px-2.5 py-1 rounded-full border border-[#ff7728]/40 shadow-xl shadow-black/60 pointer-events-auto">
        <button
          onClick={() => {
            sound.playButtonClick();
            setIs3DMode(true);
          }}
          title="Modo 3D Estilo Brawl Stars con modelos poligonales, iluminación y sombras en tiempo real (Tecla V)"
          className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-mono font-bold transition-all cursor-pointer ${
            is3DMode
              ? 'bg-gradient-to-r from-[#ff7728] to-[#ffaa00] text-black shadow-md shadow-[#ff7728]/40'
              : 'text-[#d4b5a3] hover:text-white'
          }`}
        >
          <Box className="w-3.5 h-3.5" />
          <span>3D BRAWL</span>
          {is3DMode && <span className="w-1.5 h-1.5 rounded-full bg-black animate-pulse" />}
        </button>

        <button
          onClick={() => {
            sound.playButtonClick();
            setIs3DMode(false);
          }}
          title="Modo 2D Clásico Isométrico (Tecla V)"
          className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-mono font-bold transition-all cursor-pointer ${
            !is3DMode
              ? 'bg-[#2ed573] text-black shadow-md shadow-[#2ed573]/40'
              : 'text-[#d4b5a3] hover:text-white'
          }`}
        >
          <Layers className="w-3.5 h-3.5" />
          <span>2D RETRO</span>
        </button>
      </div>

      {/* Game HUD */}
      {engineRef.current && (
        <GameHUD
          engine={engineRef.current}
          onPause={onPause}
          isMuted={isMuted}
          onToggleMute={onToggleMute}
          onOpenControlSettings={handleOpenControlsEditor}
        />
      )}

      {/* Customizable Tactical Buttons (Movement & Attack - Resizable & Freely Draggable) */}
      {engineRef.current && (
        <OnScreenControls
          engine={engineRef.current}
          isEditing={isEditingControls}
          onExitEditing={handleExitControlsEditor}
          onOpenEditing={handleOpenControlsEditor}
        />
      )}
    </div>
  );
};
