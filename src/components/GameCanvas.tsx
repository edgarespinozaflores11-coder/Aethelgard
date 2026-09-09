import React, { useRef, useEffect, useState } from 'react';
import { GameEngine } from '../game/engine';
import { CharacterDef, MissionDef, UpgradeItem, TacticalOrder } from '../types/game';
import { GameHUD } from './GameHUD';
import { OnScreenControls } from './OnScreenControls';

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
  const engineRef = useRef<GameEngine | null>(null);
  const [, setRerender] = useState(0);
  const [localCustomizing, setLocalCustomizing] = useState(false);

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
      engine.stop();
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('mousedown', handleMouseDown);
      window.removeEventListener('mouseup', handleMouseUp);
      window.removeEventListener('mousemove', handleMouseMove);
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
