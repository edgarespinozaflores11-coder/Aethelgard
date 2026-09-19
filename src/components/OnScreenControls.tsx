import React, { useState, useEffect, useRef } from 'react';
import { GameEngine } from '../game/engine';
import {
  TouchControlsConfig,
  getSavedTouchControls,
  saveTouchControls,
  resetTouchControls,
  SIZE_PRESETS
} from '../game/controlSettings';
import { Move, Crosshair, Check, RotateCcw, Sliders, Eye, HelpCircle } from 'lucide-react';
import { sound } from '../game/audio';

interface OnScreenControlsProps {
  engine: GameEngine;
  isEditing: boolean;
  onExitEditing: () => void;
  onOpenEditing: () => void;
}

export const OnScreenControls: React.FC<OnScreenControlsProps> = ({
  engine,
  isEditing,
  onExitEditing,
  onOpenEditing
}) => {
  const [config, setConfig] = useState<TouchControlsConfig>(() => getSavedTouchControls());
  const [selectedControl, setSelectedControl] = useState<'move' | 'attack'>('move');
  const [isDraggingMove, setIsDraggingMove] = useState(false);
  const [isDraggingAttack, setIsDraggingAttack] = useState(false);

  // Joystick visual state for live gameplay
  const [moveNubOffset, setMoveNubOffset] = useState({ x: 0, y: 0 });
  const [attackNubOffset, setAttackNubOffset] = useState({ x: 0, y: 0 });
  const [isAttackingActive, setIsAttackingActive] = useState(false);

  // Active touch/pointer identifiers for joystick usage
  const movePointerId = useRef<number | null>(null);
  const attackPointerId = useRef<number | null>(null);

  // Dragging in edit mode references
  const editDragRef = useRef<{
    active: 'move' | 'attack' | null;
    startX: number;
    startY: number;
    initXPct: number;
    initYPct: number;
  }>({
    active: null,
    startX: 0,
    startY: 0,
    initXPct: 0,
    initYPct: 0
  });

  // Keep saved config in sync
  useEffect(() => {
    saveTouchControls(config);
  }, [config]);

  // Adjust size of a control
  const handleSetSize = (type: 'move' | 'attack', newSize: number) => {
    sound.playButtonClick();
    const clamped = Math.max(56, Math.min(145, newSize));
    setConfig(prev => ({
      ...prev,
      [type]: {
        ...prev[type],
        size: clamped
      }
    }));
  };

  // Reset to defaults
  const handleReset = () => {
    sound.playButtonClick();
    const defaults = resetTouchControls();
    setConfig(defaults);
  };

  // --- EDIT MODE DRAG HANDLERS ---
  const handleStartEditDrag = (e: React.PointerEvent, type: 'move' | 'attack') => {
    if (!isEditing) return;
    e.preventDefault();
    e.stopPropagation();
    sound.playButtonClick();
    setSelectedControl(type);

    (e.target as HTMLElement).setPointerCapture(e.pointerId);

    editDragRef.current = {
      active: type,
      startX: e.clientX,
      startY: e.clientY,
      initXPct: config[type].xPercent,
      initYPct: config[type].yPercent
    };
  };

  const handlePointerMoveEditDrag = (e: React.PointerEvent) => {
    if (!isEditing || !editDragRef.current.active) return;
    const { active, startX, startY, initXPct, initYPct } = editDragRef.current;

    const deltaX = e.clientX - startX;
    const deltaY = e.clientY - startY;

    const deltaXPct = (deltaX / window.innerWidth) * 100;
    const deltaYPct = (deltaY / window.innerHeight) * 100;

    const newXPct = Math.max(6, Math.min(94, Math.round((initXPct + deltaXPct) * 10) / 10));
    const newYPct = Math.max(8, Math.min(92, Math.round((initYPct + deltaYPct) * 10) / 10));

    setConfig(prev => ({
      ...prev,
      [active]: {
        ...prev[active],
        xPercent: newXPct,
        yPercent: newYPct
      }
    }));
  };

  const handlePointerUpEditDrag = (e: React.PointerEvent) => {
    if (!isEditing || !editDragRef.current.active) return;
    try {
      (e.target as HTMLElement).releasePointerCapture(e.pointerId);
    } catch (_) {}
    editDragRef.current.active = null;
  };

  // --- GAMEPLAY MOVEMENT JOYSTICK HANDLERS ---
  const handleMovePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isEditing) return;
    e.preventDefault();
    e.stopPropagation();
    movePointerId.current = e.pointerId;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    setIsDraggingMove(true);
    updateMoveVector(e.clientX, e.clientY);
  };

  const handleMovePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isEditing || movePointerId.current !== e.pointerId) return;
    e.preventDefault();
    updateMoveVector(e.clientX, e.clientY);
  };

  const handleMovePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (movePointerId.current === e.pointerId) {
      try {
        (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
      } catch (_) {}
      movePointerId.current = null;
      setIsDraggingMove(false);
      setMoveNubOffset({ x: 0, y: 0 });
      engine.moveInput = { x: 0, y: 0 };
    }
  };

  const updateMoveVector = (clientX: number, clientY: number) => {
    const padCenterX = (config.move.xPercent / 100) * window.innerWidth;
    const padCenterY = (config.move.yPercent / 100) * window.innerHeight;

    const dx = clientX - padCenterX;
    const dy = clientY - padCenterY;
    const dist = Math.hypot(dx, dy);

    const maxNubTravel = (config.move.size / 2) * 0.72;
    const clampedDist = Math.min(dist, maxNubTravel);
    const angle = Math.atan2(dy, dx);

    const nubX = Math.cos(angle) * clampedDist;
    const nubY = Math.sin(angle) * clampedDist;
    setMoveNubOffset({ x: nubX, y: nubY });

    if (dist > 6) {
      engine.moveInput = {
        x: Math.cos(angle),
        y: Math.sin(angle)
      };
    } else {
      engine.moveInput = { x: 0, y: 0 };
    }
  };

  // --- GAMEPLAY ATTACK / AIM JOYSTICK HANDLERS ---
  const handleAttackPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isEditing) return;
    e.preventDefault();
    e.stopPropagation();
    attackPointerId.current = e.pointerId;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    setIsDraggingAttack(true);
    setIsAttackingActive(true);
    engine.isAttacking = true;
    updateAttackVector(e.clientX, e.clientY);
  };

  const handleAttackPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isEditing || attackPointerId.current !== e.pointerId) return;
    e.preventDefault();
    updateAttackVector(e.clientX, e.clientY);
  };

  const handleAttackPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (attackPointerId.current === e.pointerId) {
      try {
        (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
      } catch (_) {}
      attackPointerId.current = null;
      setIsDraggingAttack(false);
      setIsAttackingActive(false);
      setAttackNubOffset({ x: 0, y: 0 });
      engine.isAttacking = false;
      engine.aimInput = { active: false, x: 0, y: 0 };
    }
  };

  const updateAttackVector = (clientX: number, clientY: number) => {
    const padCenterX = (config.attack.xPercent / 100) * window.innerWidth;
    const padCenterY = (config.attack.yPercent / 100) * window.innerHeight;

    const dx = clientX - padCenterX;
    const dy = clientY - padCenterY;
    const dist = Math.hypot(dx, dy);

    const maxNubTravel = (config.attack.size / 2) * 0.72;
    const clampedDist = Math.min(dist, maxNubTravel);
    const angle = Math.atan2(dy, dx);

    const nubX = Math.cos(angle) * clampedDist;
    const nubY = Math.sin(angle) * clampedDist;
    setAttackNubOffset({ x: nubX, y: nubY });

    if (dist > 8) {
      engine.aimInput = {
        active: true,
        x: Math.cos(angle),
        y: Math.sin(angle)
      };
    } else {
      // Tap/Hold in center fires with auto-aim or facing direction
      engine.aimInput = {
        active: false,
        x: 0,
        y: 0
      };
      engine.isAttacking = true;
    }
  };

  if ((!config.enabled || engine.waitingForCoreSelection || engine.isGameOver || engine.isVictory) && !isEditing) {
    return null;
  }

  return (
    <div
      onPointerMove={isEditing ? handlePointerMoveEditDrag : undefined}
      onPointerUp={isEditing ? handlePointerUpEditDrag : undefined}
      className={`absolute inset-0 select-none ${isEditing ? 'z-50 bg-black/65 backdrop-blur-sm pointer-events-auto' : 'pointer-events-none z-20'}`}
    >
      {/* EDIT MODE TOP TOOLBAR */}
      {isEditing && (
        <div className="absolute top-3 left-1/2 -translate-x-1/2 w-[95%] max-w-xl bg-[#140b07]/95 border-2 border-[#ff9d42] rounded-2xl p-3 sm:p-4 shadow-2xl flex flex-col items-center gap-2 pointer-events-auto">
          <div className="flex items-center justify-between w-full">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-xl bg-[#ff9d42]/20 border border-[#ff9d42] flex items-center justify-center text-[#ff9d42]">
                <Sliders className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-xs sm:text-sm font-bold font-mono text-[#ffb454] uppercase tracking-wider">
                  PERSONALIZAR BOTONES DE CONTROL
                </h3>
                <p className="text-[10px] text-[#c9a78f]">
                  Arrastra los botones para moverlos. Usa los selectores para cambiar su tamaño.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                onClick={handleReset}
                className="px-2.5 py-1.5 bg-[#24130b] hover:bg-[#381c10] border border-[#3d2416] text-[#a3846f] hover:text-[#fdf3ec] rounded-xl font-mono text-[10px] font-bold flex items-center gap-1 cursor-pointer transition-colors"
                title="Restablecer posiciones originales"
              >
                <RotateCcw className="w-3 h-3" />
                <span className="hidden sm:inline">RESTABLECER</span>
              </button>

              <button
                onClick={() => {
                  sound.playButtonClick();
                  onExitEditing();
                }}
                className="px-3.5 py-1.5 bg-gradient-to-r from-[#2ed573] to-[#4dffc7] text-black font-black font-mono text-xs rounded-xl shadow-lg flex items-center gap-1.5 cursor-pointer hover:scale-105 active:scale-95 transition-transform"
              >
                <Check className="w-3.5 h-3.5 stroke-[3]" />
                <span>GUARDAR</span>
              </button>
            </div>
          </div>

          {/* Controls Inspector & Sizing Bar */}
          <div className="w-full grid grid-cols-2 gap-2 pt-2 border-t border-[#3d2416]">
            {/* Movement Size Controls */}
            <div
              onClick={() => setSelectedControl('move')}
              className={`p-2 rounded-xl border transition-all cursor-pointer ${
                selectedControl === 'move'
                  ? 'bg-[#1f120a] border-[#ff9d42] shadow-sm'
                  : 'bg-[#180d07] border-[#2f190e] opacity-80'
              }`}
            >
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-[10px] font-bold font-mono text-[#ffb454] flex items-center gap-1">
                  <Move className="w-3 h-3 text-[#ff9d42]" /> MOVILIZARSE
                </span>
                <span className="text-[10px] font-mono text-[#a3846f]">
                  {config.move.size}px ({Math.round(config.move.xPercent)}%, {Math.round(config.move.yPercent)}%)
                </span>
              </div>

              <div className="flex items-center gap-1">
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleSetSize('move', config.move.size - 8);
                  }}
                  className="px-2 py-0.5 bg-[#2a160d] hover:bg-[#3d1f12] text-[#fdf3ec] rounded-lg font-mono text-xs font-bold border border-[#4d2816]"
                >
                  -
                </button>
                <div className="flex-1 grid grid-cols-4 gap-0.5">
                  {SIZE_PRESETS.map(preset => (
                    <button
                      key={preset.label}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleSetSize('move', preset.size);
                      }}
                      className={`py-0.5 rounded text-[9px] font-mono font-bold transition-all ${
                        Math.abs(config.move.size - preset.size) < 6
                          ? 'bg-[#ff9d42] text-black font-black'
                          : 'bg-[#24130b] text-[#a3846f] hover:text-[#fdf3ec]'
                      }`}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleSetSize('move', config.move.size + 8);
                  }}
                  className="px-2 py-0.5 bg-[#2a160d] hover:bg-[#3d1f12] text-[#fdf3ec] rounded-lg font-mono text-xs font-bold border border-[#4d2816]"
                >
                  +
                </button>
              </div>
            </div>

            {/* Attack Size Controls */}
            <div
              onClick={() => setSelectedControl('attack')}
              className={`p-2 rounded-xl border transition-all cursor-pointer ${
                selectedControl === 'attack'
                  ? 'bg-[#210e10] border-[#ff4757] shadow-sm'
                  : 'bg-[#180d07] border-[#2f190e] opacity-80'
              }`}
            >
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-[10px] font-bold font-mono text-[#ff6b81] flex items-center gap-1">
                  <Crosshair className="w-3 h-3 text-[#ff4757]" /> ATACAR
                </span>
                <span className="text-[10px] font-mono text-[#a3846f]">
                  {config.attack.size}px ({Math.round(config.attack.xPercent)}%, {Math.round(config.attack.yPercent)}%)
                </span>
              </div>

              <div className="flex items-center gap-1">
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleSetSize('attack', config.attack.size - 8);
                  }}
                  className="px-2 py-0.5 bg-[#2a160d] hover:bg-[#3d1f12] text-[#fdf3ec] rounded-lg font-mono text-xs font-bold border border-[#4d2816]"
                >
                  -
                </button>
                <div className="flex-1 grid grid-cols-4 gap-0.5">
                  {SIZE_PRESETS.map(preset => (
                    <button
                      key={preset.label}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleSetSize('attack', preset.size);
                      }}
                      className={`py-0.5 rounded text-[9px] font-mono font-bold transition-all ${
                        Math.abs(config.attack.size - preset.size) < 6
                          ? 'bg-[#ff4757] text-white font-black'
                          : 'bg-[#24130b] text-[#a3846f] hover:text-[#fdf3ec]'
                      }`}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleSetSize('attack', config.attack.size + 8);
                  }}
                  className="px-2 py-0.5 bg-[#2a160d] hover:bg-[#3d1f12] text-[#fdf3ec] rounded-lg font-mono text-xs font-bold border border-[#4d2816]"
                >
                  +
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* QUICK BUTTON TO ENTER CUSTOMIZATION (Top left/bottom helper during game) */}
      {!isEditing && (
        <button
          onClick={onOpenEditing}
          className="absolute bottom-2 left-1/2 -translate-x-1/2 px-2.5 py-1 rounded-full bg-[#180d07]/80 hover:bg-[#2b170c] border border-[#381f12] hover:border-[#ff9d42]/60 text-[#a3846f] hover:text-[#ffb454] font-mono text-[9px] flex items-center gap-1.5 backdrop-blur-sm pointer-events-auto transition-all shadow-md active:scale-95"
          title="Personalizar posición y tamaño de botones tácticos"
        >
          <Sliders className="w-3 h-3 text-[#ff9d42]" />
          <span>AJUSTAR BOTONES</span>
        </button>
      )}

      {/* --- MOVEMENT BUTTON / JOYSTICK --- */}
      <div
        style={{
          left: `${config.move.xPercent}%`,
          top: `${config.move.yPercent}%`,
          width: `${config.move.size}px`,
          height: `${config.move.size}px`,
          transform: 'translate(-50%, -50%)',
          opacity: isEditing ? 1 : config.opacity
        }}
        onPointerDown={isEditing ? (e) => handleStartEditDrag(e, 'move') : handleMovePointerDown}
        onPointerMove={!isEditing ? handleMovePointerMove : undefined}
        onPointerUp={!isEditing ? handleMovePointerUp : undefined}
        onPointerCancel={!isEditing ? handleMovePointerUp : undefined}
        className={`absolute rounded-full flex items-center justify-center pointer-events-auto touch-none transition-shadow ${
          isEditing
            ? `border-2 border-dashed ${
                selectedControl === 'move' ? 'border-[#ff9d42] shadow-[0_0_20px_rgba(255,157,66,0.6)]' : 'border-white/50'
              } cursor-grab active:cursor-grabbing bg-black/60`
            : isDraggingMove
            ? 'bg-white/20 border-2 border-[#ff9d42] shadow-[0_0_15px_rgba(255,157,66,0.4)]'
            : 'bg-white/10 border border-white/25 backdrop-blur-[2px]'
        }`}
      >
        {/* Directional Arrow Indicators */}
        <div className="absolute inset-0 pointer-events-none flex flex-col justify-between items-center py-1 opacity-40 font-mono text-[8px] sm:text-[9px] text-[#fdf3ec]">
          <span>▲</span>
          <span>▼</span>
        </div>
        <div className="absolute inset-0 pointer-events-none flex justify-between items-center px-1 opacity-40 font-mono text-[8px] sm:text-[9px] text-[#fdf3ec]">
          <span>◄</span>
          <span>►</span>
        </div>

        {/* Center Moving Nub / Thumb */}
        <div
          style={{
            transform: isEditing
              ? 'translate(-50%, -50%)'
              : `translate(calc(-50% + ${moveNubOffset.x}px), calc(-50% + ${moveNubOffset.y}px))`,
            width: `${Math.max(26, config.move.size * 0.38)}px`,
            height: `${Math.max(26, config.move.size * 0.38)}px`
          }}
          className={`absolute top-1/2 left-1/2 rounded-full border border-white shadow-md pointer-events-none flex items-center justify-center transition-colors ${
            isEditing
              ? 'bg-[#ff9d42] text-black'
              : isDraggingMove
              ? 'bg-[#ffaa54] scale-105'
              : 'bg-[#ff9d42]/90'
          }`}
        >
          {isEditing ? (
            <Move className="w-3.5 h-3.5 text-black" />
          ) : (
            <div className="w-1.5 h-1.5 rounded-full bg-black/60" />
          )}
        </div>

        {/* Edit Mode Badge */}
        {isEditing && (
          <div className="absolute -top-6 left-1/2 -translate-x-1/2 bg-[#ff9d42] text-black font-mono text-[9px] font-black px-1.5 py-0.5 rounded-md whitespace-nowrap shadow-md flex items-center gap-1">
            <Move className="w-2.5 h-2.5" />
            <span>MOVER AQUÍ</span>
          </div>
        )}
      </div>

      {/* --- ATTACK BUTTON / JOYSTICK --- */}
      <div
        style={{
          left: `${config.attack.xPercent}%`,
          top: `${config.attack.yPercent}%`,
          width: `${config.attack.size}px`,
          height: `${config.attack.size}px`,
          transform: 'translate(-50%, -50%)',
          opacity: isEditing ? 1 : config.opacity
        }}
        onPointerDown={isEditing ? (e) => handleStartEditDrag(e, 'attack') : handleAttackPointerDown}
        onPointerMove={!isEditing ? handleAttackPointerMove : undefined}
        onPointerUp={!isEditing ? handleAttackPointerUp : undefined}
        onPointerCancel={!isEditing ? handleAttackPointerUp : undefined}
        className={`absolute rounded-full flex items-center justify-center pointer-events-auto touch-none transition-shadow ${
          isEditing
            ? `border-2 border-dashed ${
                selectedControl === 'attack' ? 'border-[#ff4757] shadow-[0_0_20px_rgba(255,71,87,0.6)]' : 'border-white/50'
              } cursor-grab active:cursor-grabbing bg-black/60`
            : isAttackingActive
            ? 'bg-[#ff4757]/35 border-2 border-[#ff4757] shadow-[0_0_20px_rgba(255,71,87,0.5)] scale-105'
            : 'bg-white/10 border border-[#ff4757]/40 backdrop-blur-[2px]'
        }`}
      >
        {/* Crosshair ring indicators */}
        <div className="absolute inset-1.5 rounded-full border border-dashed border-[#ff4757]/30 pointer-events-none" />

        {/* Center Attack Thumb / Nub */}
        <div
          style={{
            transform: isEditing
              ? 'translate(-50%, -50%)'
              : `translate(calc(-50% + ${attackNubOffset.x}px), calc(-50% + ${attackNubOffset.y}px))`,
            width: `${Math.max(30, config.attack.size * 0.44)}px`,
            height: `${Math.max(30, config.attack.size * 0.44)}px`
          }}
          className={`absolute top-1/2 left-1/2 rounded-full border border-white shadow-md pointer-events-none flex items-center justify-center transition-transform ${
            isEditing
              ? 'bg-[#ff4757] text-white'
              : isAttackingActive
              ? 'bg-[#ff2d55] scale-110 shadow-lg'
              : 'bg-[#ff4757]/90 text-white'
          }`}
        >
          <Crosshair className="w-4 h-4 text-white stroke-[2.5]" />
        </div>

        {/* Text Label on Normal Play */}
        {!isEditing && (
          <span className="absolute bottom-1 font-mono text-[7px] text-white/60 font-bold uppercase tracking-tighter pointer-events-none">
            ATACAR
          </span>
        )}

        {/* Edit Mode Badge */}
        {isEditing && (
          <div className="absolute -top-6 left-1/2 -translate-x-1/2 bg-[#ff4757] text-white font-mono text-[9px] font-black px-1.5 py-0.5 rounded-md whitespace-nowrap shadow-md flex items-center gap-1">
            <Crosshair className="w-2.5 h-2.5" />
            <span>MOVER AQUÍ</span>
          </div>
        )}
      </div>
    </div>
  );
};
