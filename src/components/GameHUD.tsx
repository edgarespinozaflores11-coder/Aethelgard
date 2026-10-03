import React, { useRef, useEffect, useState } from 'react';
import { GameEngine } from '../game/engine';
import { CHARACTERS } from '../game/characters';
import { TacticalOrder } from '../types/game';
import { Shield, Zap, Sparkles, Heart, Crosshair, Pause, Volume2, VolumeX, Flame, Target, Users, HelpCircle, Clock, FastForward, Navigation, Sliders, Eye, MapPin, CheckCircle2, Wrench, Bomb, Cpu, Activity } from 'lucide-react';
import { sound } from '../game/audio';
import { TacticalTutorialModal } from './TacticalTutorialModal';
import { PixelCharacterAvatar } from '../game/PixelCharacterAvatar';

interface GameHUDProps {
  engine: GameEngine;
  onPause: () => void;
  isMuted: boolean;
  onToggleMute: () => void;
  onOpenControlSettings?: () => void;
}

export const GameHUD: React.FC<GameHUDProps> = ({
  engine,
  onPause,
  isMuted,
  onToggleMute,
  onOpenControlSettings
}) => {
  const minimapCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [previewedCoreId, setPreviewedCoreId] = useState<string | null>(null);
  // Auto-open tutorial only ONCE on the very first play session
  const [isFirstTime, setIsFirstTime] = useState<boolean>(() => {
    const seen = localStorage.getItem('sinergia_tutorial_seen');
    return !seen;
  });
  const [isTutorialOpen, setIsTutorialOpen] = useState<boolean>(() => {
    const seen = localStorage.getItem('sinergia_tutorial_seen');
    return !seen;
  });

  // Pause engine if tutorial is open on startup so gameplay doesn't proceed
  useEffect(() => {
    if (isTutorialOpen) {
      engine.isPaused = true;
    }
  }, []);

  const handleCloseTutorial = () => {
    localStorage.setItem('sinergia_tutorial_seen', 'true');
    setIsFirstTime(false);
    setIsTutorialOpen(false);
    engine.isPaused = false;
  };

  const handleOpenTutorial = () => {
    sound.playButtonClick();
    engine.isPaused = true;
    setIsTutorialOpen(true);
  };

  // Render Tactical Minimap
  useEffect(() => {
    let animId: number;
    const renderMinimap = () => {
      if (minimapCanvasRef.current) {
        const mmCtx = minimapCanvasRef.current.getContext('2d');
        if (mmCtx) {
          const W = minimapCanvasRef.current.width;
          const H = minimapCanvasRef.current.height;
          const scaleX = W / engine.mission.worldSize.width;
          const scaleY = H / engine.mission.worldSize.height;

          mmCtx.clearRect(0, 0, W, H);
          mmCtx.fillStyle = 'rgba(10, 6, 4, 0.75)';
          mmCtx.fillRect(0, 0, W, H);

          // Draw Cores (Gold for active, Green for defended, Orange for pending)
          engine.cores.forEach(c => {
            if (c.hp > 0) {
              if (c.isActive) {
                mmCtx.fillStyle = '#ffd700';
              } else if (c.isDefended) {
                mmCtx.fillStyle = '#2ed573';
              } else {
                mmCtx.fillStyle = '#ff9d42';
              }
              mmCtx.beginPath();
              mmCtx.arc(c.x * scaleX, c.y * scaleY, c.isActive ? 4.5 : 3, 0, Math.PI * 2);
              mmCtx.fill();
              if (c.isActive) {
                mmCtx.strokeStyle = '#ffffff';
                mmCtx.lineWidth = 1.2;
                mmCtx.stroke();
              }
            }
          });

          // Draw Extraction Portal (when open)
          if (engine.extractionPortal && engine.extractionPortal.isOpen) {
            const portalPulse = Math.sin(Date.now() * 0.006) * 1.5;
            mmCtx.fillStyle = '#00f5ff';
            mmCtx.beginPath();
            mmCtx.arc(engine.extractionPortal.x * scaleX, engine.extractionPortal.y * scaleY, 5 + portalPulse, 0, Math.PI * 2);
            mmCtx.fill();
            mmCtx.strokeStyle = '#ffffff';
            mmCtx.lineWidth = 1.2;
            mmCtx.stroke();
          }

          // Draw Enemies & Golden Martian Cannon Generators
          engine.enemies.forEach(e => {
            if (e.type === 'generator') {
              // --- GOLDEN MARTIAN CANNON / GENERATOR (HIGH VISIBILITY BEACON) ---
              const time = Date.now() * 0.005;
              const pulse = 1 + Math.sin(time * 2) * 0.3;
              
              // Pulsing Gold Radar Halo
              mmCtx.save();
              mmCtx.fillStyle = 'rgba(255, 215, 0, 0.4)';
              mmCtx.beginPath();
              mmCtx.arc(e.x * scaleX, e.y * scaleY, 7 * pulse, 0, Math.PI * 2);
              mmCtx.fill();

              // Solid Gold Core Icon
              mmCtx.fillStyle = '#ffd700';
              mmCtx.beginPath();
              mmCtx.arc(e.x * scaleX, e.y * scaleY, 4, 0, Math.PI * 2);
              mmCtx.fill();
              mmCtx.strokeStyle = '#ffffff';
              mmCtx.lineWidth = 1.2;
              mmCtx.stroke();
              mmCtx.restore();
            } else if (e.type === 'boss_behemoth') {
              // --- BOSS BEHEMOTH (PULSING CRIMSON & GOLD TARGET RADAR BEACON) ---
              const time = Date.now() * 0.006;
              const pulse = 1 + Math.sin(time * 3) * 0.4;

              mmCtx.save();
              // Outer danger ring
              mmCtx.fillStyle = 'rgba(255, 45, 85, 0.45)';
              mmCtx.beginPath();
              mmCtx.arc(e.x * scaleX, e.y * scaleY, 8 * pulse, 0, Math.PI * 2);
              mmCtx.fill();

              // High-contrast gold rim
              mmCtx.strokeStyle = '#ffd700';
              mmCtx.lineWidth = 1.8;
              mmCtx.beginPath();
              mmCtx.arc(e.x * scaleX, e.y * scaleY, 5.5, 0, Math.PI * 2);
              mmCtx.stroke();

              // Solid crimson core
              mmCtx.fillStyle = '#ff2d55';
              mmCtx.beginPath();
              mmCtx.arc(e.x * scaleX, e.y * scaleY, 4, 0, Math.PI * 2);
              mmCtx.fill();

              // White center pip
              mmCtx.fillStyle = '#ffffff';
              mmCtx.beginPath();
              mmCtx.arc(e.x * scaleX, e.y * scaleY, 1.5, 0, Math.PI * 2);
              mmCtx.fill();
              mmCtx.restore();
            } else {
              mmCtx.fillStyle = '#ff4757';
              mmCtx.beginPath();
              mmCtx.arc(e.x * scaleX, e.y * scaleY, 2, 0, Math.PI * 2);
              mmCtx.fill();
            }
          });

          // Draw Escort Titan in Vibrant Emerald Green
          if (engine.escortTitan && engine.escortTitan.hp > 0) {
            const time = Date.now() * 0.005;
            const pulse = 1 + Math.sin(time * 2.5) * 0.35;
            
            // Pulsing Emerald Radar Halo
            mmCtx.save();
            mmCtx.fillStyle = 'rgba(46, 213, 115, 0.45)';
            mmCtx.beginPath();
            mmCtx.arc(engine.escortTitan.x * scaleX, engine.escortTitan.y * scaleY, 7.5 * pulse, 0, Math.PI * 2);
            mmCtx.fill();

            // Solid Emerald Core Icon with White Rim
            mmCtx.fillStyle = '#2ed573';
            mmCtx.beginPath();
            mmCtx.arc(engine.escortTitan.x * scaleX, engine.escortTitan.y * scaleY, 4.5, 0, Math.PI * 2);
            mmCtx.fill();
            mmCtx.strokeStyle = '#ffffff';
            mmCtx.lineWidth = 1.2;
            mmCtx.stroke();
            mmCtx.restore();
          }

          // Draw Allies
          engine.allies.forEach(a => {
            if (a.memberState.isAlive) {
              mmCtx.fillStyle = a.charDef.avatarColor;
              mmCtx.beginPath();
              mmCtx.arc(a.x * scaleX, a.y * scaleY, 2.5, 0, Math.PI * 2);
              mmCtx.fill();
            }
          });

          // Draw Player
          mmCtx.fillStyle = '#ffffff';
          mmCtx.beginPath();
          mmCtx.arc(engine.playerPos.x * scaleX, engine.playerPos.y * scaleY, 3.5, 0, Math.PI * 2);
          mmCtx.fill();
          mmCtx.strokeStyle = '#ff9d42';
          mmCtx.lineWidth = 1;
          mmCtx.stroke();
        }
      }
      animId = requestAnimationFrame(renderMinimap);
    };
    animId = requestAnimationFrame(renderMinimap);
    return () => cancelAnimationFrame(animId);
  }, [engine]);

  const leaderState = engine.squadMembers[0];
  const leaderDef = CHARACTERS.find(c => c.id === leaderState.defId)!;

  const handleCastLeaderActive = () => {
    engine.triggerActiveAbility(leaderDef.id);
  };

  const handleCastLeaderUlt = () => {
    engine.triggerUltimate(leaderDef.id);
  };

  // Compute off-screen objective radar waypoints
  const offscreenObjectives: {
    id: string;
    label: string;
    distMeters: number;
    angle: number;
    screenX: number;
    screenY: number;
    color: string;
  }[] = [];

  const screenW = typeof window !== 'undefined' ? window.innerWidth : 1200;
  const screenH = typeof window !== 'undefined' ? window.innerHeight : 800;
  const halfW = screenW / 2;
  const halfH = screenH / 2;
  // Edge margins to prevent overlapping top header, sides and bottom controls
  const marginX = 85;
  const marginTop = 90;
  const marginBottom = 110;

  const checkAndAddBeacon = (id: string, wx: number, wy: number, label: string, color: string) => {
    // Offset from camera center in screen pixels
    const camDx = wx - engine.camera.x;
    const camDy = wy - engine.camera.y;

    // Viewport bounds in world coordinates relative to camera
    const isOffScreen =
      camDx < -halfW + marginX ||
      camDx > halfW - marginX ||
      camDy < -halfH + marginTop ||
      camDy > halfH - marginBottom;

    if (isOffScreen) {
      const angle = Math.atan2(camDy, camDx);
      // Project ray to screen bounding box edges (Perimeter intersection)
      const boundW = halfW - marginX;
      const boundTop = halfH - marginTop;
      const boundBottom = halfH - marginBottom;

      let screenX = halfW;
      let screenY = halfH;

      const cos = Math.cos(angle);
      const sin = Math.sin(angle);

      // Find intersection with top/bottom or left/right screen perimeter
      const tX = cos > 0 ? boundW / cos : cos < 0 ? -boundW / cos : Infinity;
      const tY = sin > 0 ? boundBottom / sin : sin < 0 ? -boundTop / sin : Infinity;
      const t = Math.min(Math.abs(tX), Math.abs(tY));

      screenX = Math.max(marginX, Math.min(screenW - marginX, halfW + cos * t));
      screenY = Math.max(marginTop, Math.min(screenH - marginBottom, halfH + sin * t));

      const dist = Math.hypot(wx - engine.playerPos.x, wy - engine.playerPos.y);
      const distMeters = Math.round(dist / 15);

      offscreenObjectives.push({
        id,
        label,
        distMeters,
        angle,
        screenX,
        screenY,
        color
      });
    }
  };

  // Add Sabotage Martian Cannons (Generators)
  if (engine.mission.type === 'sabotage') {
    engine.enemies.forEach(e => {
      if (e.type === 'generator' && e.hp > 0) {
        checkAndAddBeacon(e.id, e.x, e.y, 'CAÑÓN MARCIANO', '#ffd700');
      }
    });
  }

  // Add Boss Behemoth in Cráter Central / boss_hunt (Offscreen Crimson Beacon)
  if (engine.mission.type === 'boss_hunt') {
    const boss = engine.enemies.find(e => e.type === 'boss_behemoth' && e.hp > 0);
    if (boss) {
      checkAndAddBeacon('boss_behemoth', boss.x, boss.y, '💀 JEFE: CIBER-BEHEMOTH', '#ff2d55');
    }
  }

  // Add Escort Titan (Green Beacon)
  if (engine.mission.type === 'escort' && engine.escortTitan && engine.escortTitan.hp > 0) {
    checkAndAddBeacon('titan', engine.escortTitan.x, engine.escortTitan.y, 'TITÁN ANCESTRAL', '#2ed573');
  }

  // Add Active Defense Core
  if (engine.mission.type === 'defense') {
    const activeCore = engine.cores.find(c => c.isActive && c.hp > 0);
    if (activeCore) {
      checkAndAddBeacon(activeCore.id, activeCore.x, activeCore.y, activeCore.name, '#ffd700');
    }
  }

  // Add Extraction Portal (when open)
  if (engine.extractionPortal && engine.extractionPortal.isOpen) {
    checkAndAddBeacon('portal', engine.extractionPortal.x, engine.extractionPortal.y, 'VÓRTICE DE EXTRACCIÓN', '#00f5ff');
  }

  return (
    <div className="absolute inset-0 pointer-events-none flex flex-col justify-between p-2 sm:p-3 z-20 select-none">
      {/* Top Header Bar */}
      <div className="w-full flex items-start justify-between gap-2">
        {/* Squad Status Bars (Ultra-compact Brawl Stars style) */}
        <div className="flex flex-col gap-1 pointer-events-auto">
          {engine.squadMembers.map((member, idx) => {
            const char = CHARACTERS.find(c => c.id === member.defId)!;
            const hpPercent = Math.max(0, Math.min(100, (member.currentHp / member.maxHp) * 100));

            return (
              <div
                key={`${member.defId}-${idx}`}
                className="flex items-center gap-1 sm:gap-1.5 bg-[#140b07]/80 hover:bg-[#140b07]/95 border border-[#381f12] px-1.5 py-0.5 rounded-lg shadow-sm backdrop-blur-sm"
              >
                <div className="w-5 h-5 rounded bg-[#0b0604] border border-[#381f12] flex items-center justify-center shrink-0 overflow-hidden">
                  <PixelCharacterAvatar charDef={char} size={20} />
                </div>

                <div className="w-16 sm:w-20 flex flex-col gap-0.5">
                  <div className="flex items-center justify-between text-[8px] sm:text-[9px] font-mono leading-none">
                    <span className="font-bold text-[#fdf3ec] truncate max-w-[50px]">{char.name.split(' ')[0]}</span>
                    <span className="text-[7px] sm:text-[8px] text-[#a3846f]">
                      {Math.round(member.currentHp)}
                    </span>
                  </div>

                  {/* HP bar */}
                  <div className="w-full h-1 bg-[#29170e] rounded-full overflow-hidden border border-[#3d2416]">
                    <div
                      className="h-full rounded-full transition-all duration-200"
                      style={{
                        width: `${hpPercent}%`,
                        backgroundColor: char.avatarColor
                      }}
                    />
                  </div>
                </div>

                {/* Ally active ability cooldown pip */}
                {idx > 0 && (
                  <button
                    onClick={() => {
                      const ally = engine.allies.find(a => a.charDef.id === char.id);
                      if (ally) engine.triggerActiveAbility(char.id, ally.x, ally.y);
                    }}
                    className={`w-5 h-5 rounded border text-[8px] font-mono font-bold flex items-center justify-center transition-all ${
                      member.activeCdRemaining <= 0
                        ? 'bg-[#29170e] hover:bg-[#3d2416] border-[#ff9d42] text-[#ffb454] cursor-pointer active:scale-95'
                        : 'bg-[#180d07] border-[#29170e] text-[#6b5243] cursor-not-allowed'
                    }`}
                    title={`Habilidad de ${char.name}`}
                  >
                    {member.activeCdRemaining > 0 ? `${Math.ceil(member.activeCdRemaining)}s` : '⚡'}
                  </button>
                )}
              </div>
            );
          })}
        </div>

        {/* Top Center: Unified Streamlined Tactical Bar (Zero Overlap & Max Screen Space) */}
        <div className="flex flex-col items-center pointer-events-auto">
          {/* Main Top Bar: Wave, Enemies, Objectives, and Orders in one clean row */}
          <div className="px-2 py-0.5 bg-[#140b07]/85 border border-[#381f12] rounded-xl shadow-md backdrop-blur-sm flex items-center gap-1.5 sm:gap-2 font-mono text-[9px] sm:text-[10px]">
            <span className="font-bold text-[#ffb454] uppercase tracking-wider">
              {engine.mission.type === 'defense'
                ? `W${engine.currentWave}/${engine.maxWaves}`
                : engine.mission.type === 'boss_hunt'
                ? 'JEFE'
                : engine.mission.type === 'sabotage'
                ? 'SABOTAJE'
                : engine.mission.type === 'escort'
                ? 'ESCOLTA'
                : 'SURV'}
            </span>
            <span className="w-px h-2 bg-[#381f12]" />
            <span className="text-[#4dffc7] font-semibold text-[8px] sm:text-[9px]">
              👾 {engine.enemies.length + engine.enemiesToSpawnInWave}
            </span>

            {/* Sabotage / Escort / Boss / Survival inline indicator */}
            {engine.mission.type === 'survival' && (
              <>
                <span className="w-px h-2 bg-[#381f12]" />
                <span className="text-[#ffd700] font-bold text-[8px] sm:text-[9px] flex items-center gap-1">
                  ⏱️ {Math.floor(engine.survivalTimeRemaining / 60)}:{Math.floor(engine.survivalTimeRemaining % 60).toString().padStart(2, '0')}
                </span>
              </>
            )}

            {engine.mission.type === 'boss_hunt' && (() => {
              const boss = engine.enemies.find(e => e.type === 'boss_behemoth');
              if (!boss) return null;
              const hpPct = Math.round((boss.hp / boss.maxHp) * 100);
              return (
                <>
                  <span className="w-px h-2 bg-[#381f12]" />
                  <span className="text-[#ff2d55] font-bold text-[8px] sm:text-[9px]">
                    💀 {hpPct}%
                  </span>
                </>
              );
            })()}

            {engine.mission.type === 'escort' && engine.escortTitan && (
              <>
                <span className="w-px h-2 bg-[#381f12]" />
                <span className="text-[#2ed573] font-bold text-[8px] sm:text-[9px]">
                  🛡️ {Math.round((engine.escortTitan.hp / engine.escortTitan.maxHp) * 100)}%
                </span>
              </>
            )}

            {engine.mission.type === 'sabotage' && (
              <>
                <span className="w-px h-2 bg-[#381f12]" />
                <span className="text-[#ffd700] font-bold text-[8px] sm:text-[9px]">
                  🎯 {3 - engine.enemies.filter(e => e.type === 'generator').length}/3
                </span>
              </>
            )}

            <span className="w-px h-2 bg-[#381f12]" />

            {/* Tactical Orders integrated directly into header */}
            <div className="flex items-center gap-1">
              {[
                { id: 'free', label: 'LIBRE [1]' },
                { id: 'focus_fire', label: 'ENFOCAR [2]' },
                { id: 'defend', label: 'DEFENDER [3]' },
                {
                  id: 'unleash_synergy',
                  label: engine.synergyOrderCdRemaining > 0
                    ? `SINERGIA [4] (${Math.ceil(engine.synergyOrderCdRemaining)}s)`
                    : 'SINERGIA [4]'
                }
              ].map(ord => {
                const isSynergyOnCd = ord.id === 'unleash_synergy' && engine.synergyOrderCdRemaining > 0;
                return (
                  <button
                    key={ord.id}
                    disabled={isSynergyOnCd}
                    onClick={() => engine.setTacticalOrder(ord.id as TacticalOrder)}
                    className={`px-1.5 py-0.5 rounded text-[8px] font-mono tracking-tight transition-all cursor-pointer ${
                      engine.tacticalOrder === ord.id
                        ? 'bg-[#ff9d42] text-black font-bold shadow-sm'
                        : isSynergyOnCd
                        ? 'bg-[#180d07] text-[#6e503e] opacity-70 cursor-not-allowed'
                        : 'bg-[#24140d]/80 text-[#a3846f] hover:text-[#fdf3ec]'
                    }`}
                  >
                    {ord.label}
                  </button>
                );
              })}

              {/* Tutorial Button */}
              <button
                onClick={handleOpenTutorial}
                className="px-1.5 py-0.5 rounded bg-[#2e170c] hover:bg-[#422110] border border-[#ff7728]/50 text-[#ffbe76] hover:text-white text-[8px] font-mono font-bold flex items-center gap-0.5 cursor-pointer transition-colors shadow-sm"
                title="Abrir Guía Táctica de Órdenes y Sinergias"
              >
                <HelpCircle className="w-2.5 h-2.5" />
                <span>GUÍA</span>
              </button>
            </div>
          </div>

          {/* Preparation Countdown & Fortification Deployment Quickbar */}
          {!engine.waitingForCoreSelection && !engine.isGameOver && !engine.isVictory && engine.mission.type === 'defense' && (
            <div className="flex items-center gap-1.5 mt-0.5 z-20 pointer-events-auto">
              {engine.corePrepTimer > 0 && (
                <div className="flex items-center gap-1.5 bg-[#170c06]/90 border border-[#ffd700]/70 px-2 py-0.5 rounded-lg shadow-sm font-mono text-[9px] text-[#ffd700] backdrop-blur-md">
                  <Clock className="w-3 h-3 text-[#ffd700] shrink-0 animate-pulse" />
                  <span className="font-bold text-[#fff48f]">
                    PREP: <strong className="text-[#ffd700] font-black">{Math.ceil(engine.corePrepTimer)}s</strong>
                  </span>
                  <button
                    onClick={() => engine.skipCorePreparation()}
                    className="ml-0.5 px-1.5 py-0.2 rounded bg-[#ffd700] hover:bg-[#fff275] text-black font-black text-[8px] flex items-center gap-0.5 cursor-pointer shrink-0"
                    title="Iniciar asalto de inmediato"
                  >
                    <FastForward className="w-2.5 h-2.5" />
                    <span>YA</span>
                  </button>
                </div>
              )}

              {/* Compact Defense Buttons */}
              <div className="flex items-center gap-1 bg-[#100704]/80 border border-[#ff7728]/40 px-1.5 py-0.5 rounded-lg backdrop-blur-md">
                <button
                  onClick={() => engine.deployDefenseStructure('sentry_turret')}
                  disabled={engine.scrap < engine.getDefenseCost('sentry_turret')}
                  className={`px-1.5 py-0.5 rounded border flex items-center gap-1 text-[8px] font-mono font-bold transition-all ${
                    engine.scrap >= engine.getDefenseCost('sentry_turret')
                      ? 'bg-[#2b140a] border-[#ff9d42] text-[#ffb454] cursor-pointer'
                      : 'bg-[#180b06] border-[#381f12] text-[#6b5243] opacity-60 cursor-not-allowed'
                  }`}
                  title="Torreta Centinela (60⚙️)"
                >
                  <Cpu className="w-2.5 h-2.5 text-[#ff9d42]" />
                  <span>TORRETA (60⚙️)</span>
                </button>

                <button
                  onClick={() => engine.deployDefenseStructure('plasma_mine')}
                  disabled={engine.scrap < engine.getDefenseCost('plasma_mine')}
                  className={`px-1.5 py-0.5 rounded border flex items-center gap-1 text-[8px] font-mono font-bold transition-all ${
                    engine.scrap >= engine.getDefenseCost('plasma_mine')
                      ? 'bg-[#2b1013] border-[#ff4757] text-[#ff6b81] cursor-pointer'
                      : 'bg-[#180b06] border-[#381f12] text-[#6b5243] opacity-60 cursor-not-allowed'
                  }`}
                  title="Mina de Plasma (35⚙️)"
                >
                  <Bomb className="w-2.5 h-2.5 text-[#ff4757]" />
                  <span>MINA (35⚙️)</span>
                </button>

                <button
                  onClick={() => engine.deployDefenseStructure('repair_drone')}
                  disabled={engine.scrap < engine.getDefenseCost('repair_drone')}
                  className={`px-1.5 py-0.5 rounded border flex items-center gap-1 text-[8px] font-mono font-bold transition-all ${
                    engine.scrap >= engine.getDefenseCost('repair_drone')
                      ? 'bg-[#0f2414] border-[#2ed573] text-[#2ed573] cursor-pointer'
                      : 'bg-[#180b06] border-[#381f12] text-[#6b5243] opacity-60 cursor-not-allowed'
                  }`}
                  title="Dron Reparador (75⚙️)"
                >
                  <Activity className="w-2.5 h-2.5 text-[#2ed573]" />
                  <span>DRON (75⚙️)</span>
                </button>
              </div>
            </div>
          )}

          {/* Extraction Portal Alert Banner (Cleanly stacked below Tactical Orders and Prep Timer, zero overlap) */}
          {engine.extractionPortal?.isOpen && (
            <button
              onClick={() => {
                sound.playVictoryFanfare();
                engine.triggerVictory();
              }}
              className="mt-1.5 bg-gradient-to-r from-[#0d2e1f] via-[#10422d] to-[#0d2e1f] border-2 border-[#4dffc7] px-3 sm:px-4 py-1 sm:py-1.5 rounded-xl shadow-[0_0_25px_rgba(77,255,199,0.35)] flex items-center gap-1.5 sm:gap-2 font-mono text-[9px] sm:text-xs text-[#4dffc7] font-bold animate-pulse z-20 pointer-events-auto cursor-pointer hover:scale-105 active:scale-95 transition-transform backdrop-blur-md"
            >
              <Sparkles className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#4dffc7] shrink-0" />
              <span>
                {engine.mission.type === 'sabotage'
                  ? '¡CAÑONES DESTRUIDOS!'
                  : engine.mission.type === 'boss_hunt'
                  ? '¡JEFE ELIMINADO!'
                  : engine.mission.type === 'escort'
                  ? '¡TITÁN EVACUADO!'
                  : engine.mission.type === 'survival'
                  ? '¡SUPERVIVENCIA LOGRADA!'
                  : '¡NÚCLEOS ASEGURADOS!'}{' '}
                ENTRA AL PORTAL O TOCA AQUÍ PARA EVACUAR
              </span>
            </button>
          )}
        </div>

        {/* Top Right: Minimap & Controls/Pause/Mute */}
        <div className="flex flex-col items-end gap-1.5 pointer-events-auto">
          <div className="flex items-center gap-1.5">
            {onOpenControlSettings && (
              <button
                onClick={() => {
                  sound.playButtonClick();
                  onOpenControlSettings();
                }}
                className="p-1.5 bg-[#180d07]/90 hover:bg-[#2b170c] border border-[#381f12] hover:border-[#ff9d42] rounded-lg text-[#ffb454] transition-colors cursor-pointer"
                title="Ajustar Tamaño y Posición de Botones de Control"
              >
                <Sliders className="w-3.5 h-3.5" />
              </button>
            )}
            <button
              onClick={() => {
                sound.playButtonClick();
                onToggleMute();
              }}
              className="p-1.5 bg-[#180d07]/90 hover:bg-[#2b170c] border border-[#381f12] rounded-lg text-[#a3846f] hover:text-[#fdf3ec] transition-colors cursor-pointer"
            >
              {isMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5 text-[#ffb454]" />}
            </button>
            <button
              onClick={() => {
                sound.playButtonClick();
                onPause();
              }}
              className="p-1.5 bg-[#180d07]/90 hover:bg-[#2b170c] border border-[#381f12] rounded-lg text-[#a3846f] hover:text-[#fdf3ec] transition-colors cursor-pointer"
            >
              <Pause className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Minimap Box & Tactical Scrap Counter */}
          <div className="flex items-center gap-1 bg-[#140b07]/90 border border-[#ff7728]/40 px-2 py-0.5 rounded-lg text-[10px] font-mono font-bold text-[#ff9d42] shadow-sm">
            <Wrench className="w-3 h-3 text-[#ff9d42]" />
            <span>{engine.scrap}</span>
            <span className="text-[8px] text-[#a3846f]">CHATARRA</span>
          </div>

          <div className="relative w-14 h-14 sm:w-16 sm:h-16 rounded-xl overflow-hidden border border-[#381f12] shadow-lg bg-black/60 backdrop-blur-sm">
            <canvas ref={minimapCanvasRef} width={64} height={64} className="w-full h-full block" />
          </div>
        </div>
      </div>

      {/* Core Selection Modal in Defense Missions */}
      {engine.mission.type === 'defense' && engine.waitingForCoreSelection && !engine.isGameOver && !engine.isVictory && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center pointer-events-auto p-3 sm:p-5 z-50 select-none animate-in fade-in duration-200">
          <div className="w-full max-w-2xl bg-gradient-to-b from-[#1c0d06]/95 via-[#120703]/95 to-[#0a0402]/95 border-2 border-[#ff7728] rounded-2xl p-4 sm:p-6 shadow-[0_0_50px_rgba(255,119,40,0.35)] flex flex-col items-center text-center">
            
            {/* Header */}
            <div className="flex items-center gap-2 sm:gap-3 mb-2">
              <div className="w-9 h-9 sm:w-11 sm:h-11 rounded-xl bg-[#ff7728]/20 border border-[#ff7728] flex items-center justify-center text-[#ff9d42] shadow-[0_0_15px_rgba(255,119,40,0.4)]">
                <Shield className="w-5 h-5 sm:w-6 sm:h-6" />
              </div>
              <div className="text-left">
                <h2 className="text-base sm:text-lg font-black font-mono tracking-wider text-[#ffb454] uppercase">
                  SELECCIONA EL NÚCLEO A DEFENDER
                </h2>
                <p className="text-[10px] sm:text-xs text-[#c9a78f]">
                  Haz clic en <strong className="text-[#ffd700]">Ver en mapa</strong> para enfocar la cámara en cada sector antes de decidir.
                </p>
              </div>
            </div>

            {/* Preview Status Banner */}
            {previewedCoreId && (
              <div className="w-full mb-3 py-1.5 px-3 bg-[#ff7728]/15 border border-[#ff9d42]/60 rounded-xl flex items-center justify-between text-[11px] font-mono text-[#ffb454]">
                <div className="flex items-center gap-1.5">
                  <Eye className="w-3.5 h-3.5 animate-pulse text-[#ffd700]" />
                  <span>
                    Enfocando cámara en: <strong className="text-white">{engine.cores.find(c => c.id === previewedCoreId)?.name}</strong>
                  </span>
                </div>
                <button
                  onClick={() => {
                    setPreviewedCoreId(null);
                    engine.previewCore(null);
                  }}
                  className="text-[10px] px-2 py-0.5 bg-[#2a140b] hover:bg-[#3d1d0e] border border-[#ff7728]/50 rounded text-[#ffd700] cursor-pointer transition-colors"
                >
                  Volver al jugador
                </button>
              </div>
            )}

            {/* Cores Grid */}
            <div className="w-full grid grid-cols-1 sm:grid-cols-3 gap-3 my-1">
              {engine.cores.map((core) => {
                const isDefended = core.isDefended;
                const isDestroyed = core.hp <= 0;
                const isPreviewing = previewedCoreId === core.id;
                const distM = Math.round(Math.hypot(core.x - engine.playerPos.x, core.y - engine.playerPos.y) / 15);
                const hpPercent = Math.max(0, Math.min(100, (core.hp / core.maxHp) * 100));

                return (
                  <div
                    key={core.id}
                    onMouseEnter={() => {
                      if (!isDefended && !isDestroyed) {
                        setPreviewedCoreId(core.id);
                        engine.previewCore(core.id);
                      }
                    }}
                    className={`p-3 rounded-xl border text-left flex flex-col justify-between transition-all ${
                      isDefended
                        ? 'bg-[#0a1f11]/90 border-[#2ed573]/60 opacity-85'
                        : isDestroyed
                        ? 'bg-[#290d0e]/90 border-[#ff4757]/40 opacity-60'
                        : isPreviewing
                        ? 'bg-[#2b140a] border-[#ffd700] shadow-[0_0_20px_rgba(255,215,0,0.35)] scale-[1.02]'
                        : 'bg-[#1e0e07] hover:bg-[#2a140a] border-[#ff7728]/70 hover:border-[#ffd700] shadow-md'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-black/40 text-[#ffb454] border border-[#ff7728]/30">
                          SECTOR {core.sectorIndex}
                        </span>
                        {isDefended ? (
                          <span className="text-[9px] font-bold text-[#2ed573] flex items-center gap-0.5 font-mono">
                            <CheckCircle2 className="w-3 h-3" /> SALVADO
                          </span>
                        ) : isDestroyed ? (
                          <span className="text-[9px] font-bold text-[#ff4757] font-mono">
                            ✕ CAÍDO
                          </span>
                        ) : (
                          <span className="text-[9px] font-mono text-[#a3846f] flex items-center gap-0.5">
                            <MapPin className="w-2.5 h-2.5 text-[#ff9d42]" /> {distM}m
                          </span>
                        )}
                      </div>

                      <div className="font-bold text-xs sm:text-sm text-[#fdf3ec] font-mono truncate">
                        {core.name}
                      </div>

                      {/* Health bar */}
                      <div className="mt-2">
                        <div className="flex items-center justify-between text-[9px] font-mono text-[#c9a78f] mb-0.5">
                          <span>Salud:</span>
                          <span className={core.hp > 150 ? 'text-[#2ed573] font-bold' : 'text-[#ff4757] font-bold'}>
                            {Math.round(core.hp)}/{core.maxHp}
                          </span>
                        </div>
                        <div className="w-full h-1.5 bg-black/60 rounded-full overflow-hidden border border-white/10">
                          <div
                            className={`h-full transition-all duration-300 ${
                              isDefended ? 'bg-[#2ed573]' : core.hp > 150 ? 'bg-[#ff9d42]' : 'bg-[#ff4757]'
                            }`}
                            style={{ width: `${hpPercent}%` }}
                          />
                        </div>
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="mt-3 flex flex-col gap-1.5">
                      {!isDefended && !isDestroyed ? (
                        <>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              if (isPreviewing) {
                                setPreviewedCoreId(null);
                                engine.previewCore(null);
                              } else {
                                setPreviewedCoreId(core.id);
                                engine.previewCore(core.id);
                              }
                            }}
                            className={`w-full py-1 px-2 rounded-lg font-mono text-[10px] font-semibold flex items-center justify-center gap-1.5 border transition-all cursor-pointer ${
                              isPreviewing
                                ? 'bg-[#ff7728]/30 border-[#ffd700] text-[#ffd700]'
                                : 'bg-[#180b05] hover:bg-[#2b140a] border-[#ff7728]/40 text-[#c9a78f] hover:text-white'
                            }`}
                          >
                            <Eye className="w-3 h-3" />
                            {isPreviewing ? 'Cámara enfocada' : 'Ver en mapa'}
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setPreviewedCoreId(null);
                              engine.selectCoreToDefend(core.id);
                            }}
                            className="w-full py-1.5 px-2 bg-gradient-to-r from-[#ff7728] to-[#ffd700] hover:brightness-110 active:scale-95 text-black font-black text-[10px] sm:text-[11px] text-center rounded-lg font-mono tracking-wider shadow-[0_0_12px_rgba(255,157,66,0.3)] cursor-pointer transition-all"
                          >
                            DEFENDER (25s PREP)
                          </button>
                        </>
                      ) : (
                        <div className="py-1 text-center font-mono text-[10px] text-[#715444]">
                          {isDefended ? 'Sector completado' : 'Núcleo inoperativo'}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Hint footer */}
            <p className="text-[10px] text-[#a3846f] mt-3 font-mono">
              ★ Al activar la defensa, tendrás <span className="text-[#ffd700] font-bold">25 segundos</span> para posicionar a tu escuadrón antes de la primera oleada.
            </p>
          </div>
        </div>
      )}

      {/* Bottom Center: Player Active Ability & Ultimate Controls */}
      <div className="w-full flex items-end justify-center gap-2 sm:gap-3 pointer-events-auto pb-1">
        {/* Active Ability Button */}
        <button
          disabled={leaderState.activeCdRemaining > 0}
          onClick={handleCastLeaderActive}
          className={`relative p-1.5 sm:px-3.5 sm:py-2 rounded-xl border flex items-center gap-2 transition-all backdrop-blur-md ${
            leaderState.activeCdRemaining <= 0
              ? 'bg-[#1f1109]/95 hover:bg-[#2e190d] border-[#ff9d42] text-[#ffb454] shadow-md shadow-[#ff9d42]/20 cursor-pointer active:scale-95'
              : 'bg-[#140b07]/80 border-[#29170e] text-[#6b5243] cursor-not-allowed opacity-80'
          }`}
        >
          <div className="w-6 h-6 sm:w-7 sm:h-7 rounded-lg bg-[#ff9d42]/20 flex items-center justify-center font-bold text-xs text-[#ffb454] shrink-0">
            Q
          </div>
          <div className="text-left hidden sm:block">
            <div className="text-[8px] font-mono uppercase text-[#a3846f] leading-none">HABILIDAD</div>
            <div className="text-[11px] font-bold font-mono truncate max-w-[110px]">
              {leaderDef.activeAbility.name}
              {leaderState.activeCdRemaining > 0 && ` (${Math.ceil(leaderState.activeCdRemaining)}s)`}
            </div>
          </div>
        </button>

        {/* Ultimate Ability Button */}
        <button
          disabled={leaderState.ultCharge < 100}
          onClick={handleCastLeaderUlt}
          className={`relative p-1.5 sm:px-4 sm:py-2 rounded-xl border flex items-center gap-2 transition-all backdrop-blur-md ${
            leaderState.ultCharge >= 100
              ? 'bg-gradient-to-r from-[#ff9d42] to-[#ff6b00] hover:from-[#ffaa54] hover:to-[#ff7b1a] border-white text-black font-bold shadow-lg shadow-[#ff9d42]/30 animate-pulse cursor-pointer active:scale-95'
              : 'bg-[#140b07]/80 border-[#29170e] text-[#6b5243] cursor-not-allowed opacity-80'
          }`}
        >
          <div className="w-6 h-6 sm:w-7 sm:h-7 rounded-lg bg-black/20 flex items-center justify-center font-bold text-xs shrink-0">
            E
          </div>
          <div className="text-left hidden sm:block">
            <div className="text-[8px] font-mono uppercase text-black/70 font-semibold leading-none">
              ULT {leaderState.ultCharge < 100 ? `[${Math.round(leaderState.ultCharge)}%]` : '[LISTA]'}
            </div>
            <div className="text-[11px] font-bold font-mono truncate max-w-[120px]">
              {leaderDef.ultimateAbility.name}
            </div>
          </div>
        </button>
      </div>

      {/* Off-screen Objective Radar Waypoint Beacons */}
      {offscreenObjectives.map((beacon) => (
        <div
          key={beacon.id}
          style={{
            left: `${beacon.screenX}px`,
            top: `${beacon.screenY}px`,
            transform: 'translate(-50%, -50%)',
            borderColor: beacon.color,
            color: beacon.color,
            boxShadow: `0 0 15px ${beacon.color}55`
          }}
          className="absolute z-30 pointer-events-auto flex items-center gap-1.5 px-2 py-1 bg-[#140b07]/95 border rounded-full backdrop-blur-sm font-mono text-[9px] sm:text-[10px] font-bold animate-pulse cursor-default select-none shadow-md"
        >
          <div
            style={{
              transform: `rotate(${beacon.angle}rad)`
            }}
            className="w-3.5 h-3.5 flex items-center justify-center text-xs leading-none shrink-0"
          >
            ▶
          </div>
          <Target className="w-3 h-3 shrink-0" />
          <span className="truncate max-w-[90px] sm:max-w-[120px]">{beacon.label}</span>
          <span
            style={{
              backgroundColor: `${beacon.color}25`,
              color: '#ffffff'
            }}
            className="font-black text-[8px] sm:text-[9px] px-1 py-0.2 rounded"
          >
            {beacon.distMeters}m
          </span>
        </div>
      ))}

      {/* Tactical Tutorial Modal */}
      {isTutorialOpen && (
        <TacticalTutorialModal onClose={handleCloseTutorial} isFirstTimeEntry={isFirstTime} />
      )}
    </div>
  );
};

