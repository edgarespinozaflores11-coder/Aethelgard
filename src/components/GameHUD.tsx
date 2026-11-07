import React, { useRef, useEffect, useState } from 'react';
import { GameEngine } from '../game/engine';
import { CHARACTERS } from '../game/characters';
import { TacticalOrder } from '../types/game';
import { Shield, Zap, Sparkles, Heart, Crosshair, Pause, Volume2, VolumeX, Flame, Target, Users, HelpCircle, Clock, FastForward, Navigation, Sliders, Eye, MapPin, CheckCircle2, Wrench, Bomb, Cpu, Activity, Compass, Radio, Satellite, Layers, ArrowLeft, ArrowRight, Play } from 'lucide-react';
import { sound } from '../game/audio';
import { TacticalTutorialModal } from './TacticalTutorialModal';
import { PixelCharacterAvatar } from '../game/PixelCharacterAvatar';

interface GameHUDProps {
  engine: GameEngine;
  onPause: () => void;
  isMuted: boolean;
  onToggleMute: () => void;
  onOpenControlSettings?: () => void;
  graphicsMode?: '3d_brawl' | '2d_retro';
  onToggleGraphicsMode?: () => void;
}

export const GameHUD: React.FC<GameHUDProps> = ({
  engine,
  onPause,
  isMuted,
  onToggleMute,
  onOpenControlSettings,
  graphicsMode = '3d_brawl',
  onToggleGraphicsMode
}) => {
  const minimapCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const radarCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const fullMapCanvasRef = useRef<HTMLCanvasElement | null>(null);

  // Core selection state in Level 1
  const [focusedCoreId, setFocusedCoreId] = useState<string>(() => {
    const firstAvailable = engine.cores.find(c => !c.isDefended && c.hp > 0);
    return firstAvailable ? firstAvailable.id : 'core_norte';
  });
  const [viewMode, setViewMode] = useState<'map' | 'live_drone'>('map');
  const [isFullMapOpen, setIsFullMapOpen] = useState<boolean>(false);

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

  // Handle Escape key to close maps or modals
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (isFullMapOpen) {
          setIsFullMapOpen(false);
        } else if (engine.mission.type === 'defense' && engine.waitingForCoreSelection && viewMode === 'map') {
          setViewMode('live_drone');
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isFullMapOpen, engine, viewMode]);

  // Sync focused core with engine preview camera when in live drone mode
  useEffect(() => {
    if (engine.mission.type === 'defense' && engine.waitingForCoreSelection) {
      if (viewMode === 'live_drone') {
        engine.previewCore(focusedCoreId);
      } else {
        engine.previewCore(null);
      }
    }
  }, [viewMode, focusedCoreId, engine]);

  // Render Tactical Minimaps & Radars with Uniform Aspect Ratio & High Contrast
  useEffect(() => {
    let animId: number;

    const drawRadar = (canvas: HTMLCanvasElement, isLarge: boolean, targetCoreId?: string | null) => {
      const mmCtx = canvas.getContext('2d');
      if (!mmCtx) return;
      const W = canvas.width;
      const H = canvas.height;
      const worldW = engine.mission.worldSize.width;
      const worldH = engine.mission.worldSize.height;

      // Keep strict uniform aspect ratio to prevent squashing
      const padding = isLarge ? 14 : 3;
      const availW = W - padding * 2;
      const availH = H - padding * 2;
      const scale = Math.min(availW / worldW, availH / worldH);
      const mapW = worldW * scale;
      const mapH = worldH * scale;
      const offX = padding + (availW - mapW) / 2;
      const offY = padding + (availH - mapH) / 2;

      // Deep Space / Terminal Background
      mmCtx.clearRect(0, 0, W, H);
      mmCtx.fillStyle = '#060302';
      mmCtx.fillRect(0, 0, W, H);

      // Sector bounds background
      mmCtx.fillStyle = '#120704';
      mmCtx.fillRect(offX, offY, mapW, mapH);

      // Sci-Fi Tactical Grid
      mmCtx.strokeStyle = 'rgba(255, 119, 40, 0.12)';
      mmCtx.lineWidth = 1;
      const gridStep = isLarge ? 34 : 14;
      for (let x = offX; x <= offX + mapW; x += gridStep) {
        mmCtx.beginPath();
        mmCtx.moveTo(x, offY);
        mmCtx.lineTo(x, offY + mapH);
        mmCtx.stroke();
      }
      for (let y = offY; y <= offY + mapH; y += gridStep) {
        mmCtx.beginPath();
        mmCtx.moveTo(offX, y);
        mmCtx.lineTo(offX + mapW, y);
        mmCtx.stroke();
      }

      // Outer Beveled Boundary
      mmCtx.strokeStyle = 'rgba(255, 157, 66, 0.55)';
      mmCtx.lineWidth = 1.5;
      mmCtx.strokeRect(offX, offY, mapW, mapH);

      // Coordinate telemetry marks on large radar
      if (isLarge) {
        mmCtx.font = "bold 8.5px 'JetBrains Mono', monospace";
        mmCtx.fillStyle = 'rgba(255, 180, 84, 0.45)';
        mmCtx.fillText('MAPA TÁCTICO · 2800×2400', offX + 6, offY + 12);
        mmCtx.textAlign = 'right';
        mmCtx.fillText('MARS SECTOR 01', offX + mapW - 6, offY + 12);
        mmCtx.textAlign = 'left';
      }

      // Draw Mountains / Topographical Formations
      engine.mountains.forEach(m => {
        const mx = offX + m.x * scale;
        const my = offY + m.y * scale;
        const rx = m.radiusX * scale;
        const ry = m.radiusY * scale;

        // Rock elevation shadow
        mmCtx.fillStyle = 'rgba(40, 12, 6, 0.7)';
        mmCtx.beginPath();
        mmCtx.ellipse(mx, my + (isLarge ? 2.5 : 1), rx, ry, m.rotation, 0, Math.PI * 2);
        mmCtx.fill();

        // Rock surface contour
        mmCtx.fillStyle = 'rgba(135, 46, 20, 0.65)';
        mmCtx.beginPath();
        mmCtx.ellipse(mx, my, rx, ry, m.rotation, 0, Math.PI * 2);
        mmCtx.fill();
        mmCtx.strokeStyle = 'rgba(224, 98, 42, 0.5)';
        mmCtx.lineWidth = 1;
        mmCtx.stroke();
      });

      // Draw Sector Zones in Defense Missions
      if (engine.mission.type === 'defense' && isLarge) {
        mmCtx.save();
        mmCtx.setLineDash([4, 4]);
        engine.cores.forEach(c => {
          const cx = offX + c.x * scale;
          const cy = offY + c.y * scale;
          mmCtx.strokeStyle = 'rgba(255, 180, 84, 0.18)';
          mmCtx.lineWidth = 1;
          mmCtx.beginPath();
          mmCtx.arc(cx, cy, 38, 0, Math.PI * 2);
          mmCtx.stroke();
        });
        mmCtx.restore();
      }

      // Draw Extraction Portal (Central)
      if (engine.extractionPortal) {
        const px = offX + engine.extractionPortal.x * scale;
        const py = offY + engine.extractionPortal.y * scale;
        const portalRadius = isLarge ? 9 : 4.5;

        // Swirling energetic vortex
        mmCtx.fillStyle = engine.extractionPortal.isOpen ? 'rgba(0, 245, 255, 0.25)' : 'rgba(30, 58, 95, 0.25)';
        mmCtx.beginPath();
        mmCtx.arc(px, py, portalRadius * 1.5, 0, Math.PI * 2);
        mmCtx.fill();

        mmCtx.fillStyle = engine.extractionPortal.isOpen ? '#00f5ff' : '#2b5278';
        mmCtx.beginPath();
        mmCtx.arc(px, py, portalRadius, 0, Math.PI * 2);
        mmCtx.fill();
        mmCtx.strokeStyle = '#ffffff';
        mmCtx.lineWidth = 1.2;
        mmCtx.stroke();

        if (isLarge) {
          mmCtx.font = "bold 9px 'JetBrains Mono', monospace";
          mmCtx.fillStyle = '#00f5ff';
          mmCtx.textAlign = 'center';
          mmCtx.fillText('🌀 PORTAL CENTRAL', px, py + portalRadius + 11);
        }
      }

      // Draw Cores
      engine.cores.forEach(c => {
        const cx = offX + c.x * scale;
        const cy = offY + c.y * scale;
        const isFocused = targetCoreId === c.id || focusedCoreId === c.id;
        const isDefended = c.isDefended;
        const isDestroyed = c.hp <= 0 && !isDefended;

        // Concentric radar scan rings for focused or active core
        if (isFocused || c.isActive) {
          const pulse = 1 + Math.sin(Date.now() * 0.007) * 0.25;
          mmCtx.strokeStyle = isFocused ? '#ffd700' : '#ff9d42';
          mmCtx.lineWidth = 2;
          mmCtx.beginPath();
          mmCtx.arc(cx, cy, (isLarge ? 18 : 8) * pulse, 0, Math.PI * 2);
          mmCtx.stroke();

          // Golden Corner Crosshair Brackets
          if (isLarge && isFocused) {
            const bDist = 22;
            const bArm = 6;
            mmCtx.strokeStyle = '#ffd700';
            mmCtx.lineWidth = 2;
            // Top-left
            mmCtx.beginPath();
            mmCtx.moveTo(cx - bDist, cy - bDist + bArm); mmCtx.lineTo(cx - bDist, cy - bDist); mmCtx.lineTo(cx - bDist + bArm, cy - bDist);
            mmCtx.stroke();
            // Top-right
            mmCtx.beginPath();
            mmCtx.moveTo(cx + bDist - bArm, cy - bDist); mmCtx.lineTo(cx + bDist, cy - bDist); mmCtx.lineTo(cx + bDist, cy - bDist + bArm);
            mmCtx.stroke();
            // Bottom-left
            mmCtx.beginPath();
            mmCtx.moveTo(cx - bDist, cy + bDist - bArm); mmCtx.lineTo(cx - bDist, cy + bDist); mmCtx.lineTo(cx - bDist + bArm, cy + bDist);
            mmCtx.stroke();
            // Bottom-right
            mmCtx.beginPath();
            mmCtx.moveTo(cx + bDist - bArm, cy + bDist); mmCtx.lineTo(cx + bDist, cy + bDist); mmCtx.lineTo(cx + bDist, cy + bDist - bArm);
            mmCtx.stroke();
          }
        }

        // Core icon dot
        const dotRadius = isLarge ? (isFocused ? 8.5 : 6.5) : 4.5;
        mmCtx.fillStyle = isDefended ? '#2ed573' : isDestroyed ? '#ff4757' : (isFocused || c.isActive ? '#ffd700' : '#ff7728');
        mmCtx.beginPath();
        mmCtx.arc(cx, cy, dotRadius, 0, Math.PI * 2);
        mmCtx.fill();
        mmCtx.strokeStyle = '#ffffff';
        mmCtx.lineWidth = 1.4;
        mmCtx.stroke();

        // Sector Badge & Labels
        if (isLarge) {
          mmCtx.font = "bold 9.5px 'JetBrains Mono', monospace";
          mmCtx.fillStyle = isFocused ? '#ffd700' : (isDefended ? '#2ed573' : (isDestroyed ? '#ff4757' : '#ffffff'));
          mmCtx.textAlign = 'center';
          mmCtx.fillText(`[S${c.sectorIndex}] ${c.name}`, cx, cy - (isFocused ? 14 : 10));

          mmCtx.font = "bold 8px 'JetBrains Mono', monospace";
          mmCtx.fillStyle = isDefended ? '#2ed573' : (isFocused ? '#ffd700' : '#ff9d42');
          mmCtx.fillText(isDefended ? '✓ ASEGURADO' : isDestroyed ? '✕ CAÍDO' : (isFocused ? '★ ENFOCADO' : 'DISPONIBLE'), cx, cy + dotRadius + 10);
        }
      });

      // Draw Enemies & Generators & Bosses
      engine.enemies.forEach(e => {
        const ex = offX + e.x * scale;
        const ey = offY + e.y * scale;
        if (e.type === 'generator') {
          mmCtx.fillStyle = '#ffd700';
          mmCtx.beginPath();
          mmCtx.arc(ex, ey, isLarge ? 6.5 : 3.5, 0, Math.PI * 2);
          mmCtx.fill();
          mmCtx.strokeStyle = '#ffffff';
          mmCtx.lineWidth = 1;
          mmCtx.stroke();
        } else if (e.type === 'boss_behemoth') {
          mmCtx.fillStyle = '#ff2d55';
          mmCtx.beginPath();
          mmCtx.arc(ex, ey, isLarge ? 8.5 : 5, 0, Math.PI * 2);
          mmCtx.fill();
          mmCtx.strokeStyle = '#ffffff';
          mmCtx.lineWidth = 1.5;
          mmCtx.stroke();
        } else {
          mmCtx.fillStyle = '#ff4757';
          mmCtx.beginPath();
          mmCtx.arc(ex, ey, isLarge ? 3 : 2, 0, Math.PI * 2);
          mmCtx.fill();
        }
      });

      // Draw Allies
      engine.allies.forEach(a => {
        if (a.memberState.isAlive) {
          mmCtx.fillStyle = a.charDef.avatarColor || '#4dffc7';
          mmCtx.beginPath();
          mmCtx.arc(offX + a.x * scale, offY + a.y * scale, isLarge ? 4 : 2.5, 0, Math.PI * 2);
          mmCtx.fill();
        }
      });

      // Draw Player / Squad Position
      const plx = offX + engine.playerPos.x * scale;
      const ply = offY + engine.playerPos.y * scale;

      // Sonar Pulse
      const ping = ((Date.now() * 0.035) % (isLarge ? 24 : 12));
      mmCtx.strokeStyle = 'rgba(77, 255, 199, ' + (1 - ping / (isLarge ? 24 : 12)) + ')';
      mmCtx.lineWidth = 1.5;
      mmCtx.beginPath();
      mmCtx.arc(plx, ply, ping, 0, Math.PI * 2);
      mmCtx.stroke();

      // Player Dot
      mmCtx.fillStyle = '#4dffc7';
      mmCtx.beginPath();
      mmCtx.arc(plx, ply, isLarge ? 6 : 3.5, 0, Math.PI * 2);
      mmCtx.fill();
      mmCtx.strokeStyle = '#ffffff';
      mmCtx.lineWidth = 1.5;
      mmCtx.stroke();

      if (isLarge) {
        mmCtx.font = "bold 9px 'JetBrains Mono', monospace";
        mmCtx.fillStyle = '#4dffc7';
        mmCtx.textAlign = 'center';
        mmCtx.fillText('★ TU ESCUADRÓN', plx, ply + 12);
      }

      // Radar Sweep Beam
      if (isLarge) {
        const sweepAngle = (Date.now() * 0.002) % (Math.PI * 2);
        const sweepRadius = Math.max(mapW, mapH) * 0.7;
        const centerX = offX + mapW / 2;
        const centerY = offY + mapH / 2;

        mmCtx.save();
        mmCtx.beginPath();
        mmCtx.moveTo(centerX, centerY);
        mmCtx.arc(centerX, centerY, sweepRadius, sweepAngle, sweepAngle + 0.3);
        mmCtx.closePath();
        const sweepGrad = mmCtx.createRadialGradient(centerX, centerY, 0, centerX, centerY, sweepRadius);
        sweepGrad.addColorStop(0, 'rgba(77, 255, 199, 0.15)');
        sweepGrad.addColorStop(1, 'rgba(77, 255, 199, 0)');
        mmCtx.fillStyle = sweepGrad;
        mmCtx.fill();
        mmCtx.restore();
      }
    };

    const render = () => {
      if (minimapCanvasRef.current) {
        drawRadar(minimapCanvasRef.current, false);
      }
      if (radarCanvasRef.current) {
        drawRadar(radarCanvasRef.current, true, focusedCoreId);
      }
      if (fullMapCanvasRef.current) {
        drawRadar(fullMapCanvasRef.current, true, focusedCoreId);
      }
      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(animId);
  }, [engine, focusedCoreId, viewMode, isFullMapOpen]);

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
            <button
              onClick={() => {
                sound.playButtonClick();
                setIsFullMapOpen(true);
              }}
              className="px-2 py-1 bg-[#180d07]/90 hover:bg-[#2b170c] active:scale-95 border border-[#ff9d42]/60 hover:border-[#ffd700] rounded-lg text-[#ffd700] transition-all cursor-pointer flex items-center gap-1 text-[10px] font-mono font-bold shadow-sm"
              title="Abrir Mapa Táctico Completo del Sector"
            >
              <Navigation className="w-3 h-3" />
              <span>MAPA</span>
            </button>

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

          <button
            onClick={() => {
              sound.playButtonClick();
              setIsFullMapOpen(true);
            }}
            className="relative w-14 h-14 sm:w-16 sm:h-16 rounded-xl overflow-hidden border-2 border-[#ff9d42]/60 hover:border-[#ffd700] shadow-lg bg-black/75 backdrop-blur-sm group cursor-pointer transition-all active:scale-95"
            title="Toca para expandir el Mapa Táctico"
          >
            <canvas ref={minimapCanvasRef} width={64} height={64} className="w-full h-full block" />
            <div className="absolute inset-x-0 bottom-0 bg-black/85 text-[7px] font-mono text-[#ffd700] text-center font-bold tracking-tighter py-0.2">
              VER MAPA
            </div>
          </button>
        </div>
      </div>

      {/* 1. Live Drone Reconnaissance Camera View (When user toggled to view in 3D ground) */}
      {engine.mission.type === 'defense' && engine.waitingForCoreSelection && viewMode === 'live_drone' && !engine.isGameOver && !engine.isVictory && (() => {
        const previewedCore = engine.cores.find(c => c.id === focusedCoreId) || engine.cores[0];
        const distM = previewedCore ? Math.round(Math.hypot(previewedCore.x - engine.playerPos.x, previewedCore.y - engine.playerPos.y) / 15) : 0;

        return (
          <>
            {/* Top Notification Banner */}
            <div className="fixed top-3 inset-x-3 sm:inset-x-auto sm:left-1/2 sm:-translate-x-1/2 z-50 pointer-events-auto bg-[#140b07]/95 border-2 border-[#ffd700] px-4 py-2 rounded-2xl shadow-[0_0_30px_rgba(255,215,0,0.35)] backdrop-blur-md flex items-center gap-3 text-xs font-mono text-[#ffd700] animate-in fade-in slide-in-from-top-2 duration-200">
              <span className="w-2.5 h-2.5 rounded-full bg-[#ffd700] animate-ping shrink-0" />
              <div className="flex flex-col sm:flex-row sm:items-center sm:gap-2">
                <span className="font-bold text-white flex items-center gap-1.5">
                  <Satellite className="w-3.5 h-3.5 text-[#ffd700]" /> CÁMARA DE RECONOCIMIENTO EN VIVO:
                </span>
                <span className="text-[#ffd700] font-black">
                  {previewedCore?.name} (SECTOR {previewedCore?.sectorIndex})
                </span>
              </div>
            </div>

            {/* Drone Recon HUD Reticle Overlay on Canvas */}
            <div className="fixed inset-0 pointer-events-none z-30 flex items-center justify-center">
              <div className="relative w-48 h-48 sm:w-64 sm:h-64 border border-[#ffd700]/30 rounded-full animate-pulse flex items-center justify-center">
                <div className="w-full h-px bg-[#ffd700]/25 absolute inset-x-0" />
                <div className="h-full w-px bg-[#ffd700]/25 absolute inset-y-0" />
                <div className="w-24 h-24 border border-[#ffd700]/60 rounded-full" />
                <div className="absolute top-2 right-2 text-[9px] font-mono text-[#ffd700]/80">
                  ALT 45m · LOCK ON
                </div>
              </div>
            </div>

            {/* Bottom Reconnaissance Dock */}
            <div className="fixed bottom-4 inset-x-3 sm:inset-x-auto sm:left-1/2 sm:-translate-x-1/2 max-w-xl w-full z-50 pointer-events-auto bg-gradient-to-b from-[#1c0f08]/95 to-[#100805]/95 border-2 border-[#ffd700] rounded-2xl p-3 sm:p-4 shadow-[0_0_40px_rgba(255,215,0,0.4)] backdrop-blur-md flex flex-col gap-2.5 animate-in fade-in slide-in-from-bottom-2 duration-200">
              <div className="flex items-center justify-between pb-1.5 border-b border-[#381f12]">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-[#ffd700]/20 border border-[#ffd700] flex items-center justify-center text-[#ffd700] shrink-0">
                    <Eye className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-[9px] font-mono text-[#a3846f] uppercase font-bold">Cámara centrada en sector 0{previewedCore?.sectorIndex}</div>
                    <div className="text-sm font-black font-mono text-white">{previewedCore?.name}</div>
                  </div>
                </div>
                <div className="text-right font-mono text-[10px]">
                  <div className="text-[#ffd700] font-bold">Distancia: {distM}m</div>
                  <div className="text-[#2ed573]">Salud: {previewedCore?.hp}/{previewedCore?.maxHp} HP</div>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {/* Previous Core */}
                <button
                  type="button"
                  onClick={() => {
                    sound.playButtonClick();
                    const unDefended = engine.cores.filter(c => !c.isDefended && c.hp > 0);
                    const curIdx = unDefended.findIndex(c => c.id === focusedCoreId);
                    const prev = unDefended[(curIdx - 1 + unDefended.length) % unDefended.length];
                    setFocusedCoreId(prev.id);
                  }}
                  className="px-2.5 py-2 bg-[#251208] hover:bg-[#381b0c] active:scale-95 border border-[#ff7728]/50 text-[#ffb454] rounded-xl font-mono text-xs font-bold transition-all cursor-pointer"
                  title="Enfocar núcleo anterior"
                >
                  ◀
                </button>

                {/* Return to Sector Map */}
                <button
                  type="button"
                  onClick={() => {
                    sound.playButtonClick();
                    setViewMode('map');
                  }}
                  className="px-3 py-2 bg-[#24130b] hover:bg-[#381d11] active:scale-95 border border-[#ff9d42] text-[#ffd700] hover:text-white rounded-xl font-mono text-xs font-black transition-all cursor-pointer flex items-center gap-1.5 shadow-md"
                >
                  <Navigation className="w-3.5 h-3.5" />
                  <span>VER MAPA TÁCTICO</span>
                </button>

                {/* Commit Defend Button */}
                <button
                  type="button"
                  onClick={() => {
                    sound.playButtonClick();
                    if (previewedCore) {
                      engine.selectCoreToDefend(previewedCore.id);
                    }
                  }}
                  className="flex-1 py-2 px-3 bg-gradient-to-r from-[#ff7728] via-[#ffd700] to-[#ff7728] hover:brightness-110 active:scale-95 text-black font-black text-xs font-mono tracking-wider rounded-xl shadow-[0_0_20px_rgba(255,215,0,0.4)] flex items-center justify-center gap-1.5 cursor-pointer transition-all"
                >
                  <Shield className="w-4 h-4 fill-black" />
                  <span>DEFENDER ESTE NÚCLEO (25s PREP)</span>
                </button>

                {/* Next Core */}
                <button
                  type="button"
                  onClick={() => {
                    sound.playButtonClick();
                    const unDefended = engine.cores.filter(c => !c.isDefended && c.hp > 0);
                    const curIdx = unDefended.findIndex(c => c.id === focusedCoreId);
                    const next = unDefended[(curIdx + 1) % unDefended.length];
                    setFocusedCoreId(next.id);
                  }}
                  className="px-2.5 py-2 bg-[#251208] hover:bg-[#381b0c] active:scale-95 border border-[#ff7728]/50 text-[#ffb454] rounded-xl font-mono text-xs font-bold transition-all cursor-pointer"
                  title="Enfocar siguiente núcleo"
                >
                  ▶
                </button>
              </div>
            </div>
          </>
        );
      })()}

      {/* 2. Full Core Selection Terminal (Shown with interactive tactical map in center) */}
      {engine.mission.type === 'defense' && engine.waitingForCoreSelection && viewMode === 'map' && !engine.isGameOver && !engine.isVictory && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-md flex items-center justify-center pointer-events-auto p-2 sm:p-4 z-50 select-none animate-in fade-in duration-200">
          <div className="relative w-full max-w-2xl bg-gradient-to-b from-[#1c0d06]/98 via-[#120703]/98 to-[#0a0402]/98 border-2 border-[#ff7728] rounded-2xl sm:rounded-3xl p-3 sm:p-4 shadow-[0_0_60px_rgba(255,119,40,0.4)] flex flex-col items-center text-center max-h-[88vh] overflow-y-auto">
            
            {/* Absolute Floating Close Button */}
            <button
              type="button"
              onClick={() => {
                sound.playButtonClick();
                setViewMode('live_drone');
              }}
              className="absolute top-2.5 right-2.5 w-8 h-8 rounded-full bg-[#ff4757] hover:bg-[#ff6b81] active:scale-90 text-white font-black text-sm flex items-center justify-center shadow-lg border-2 border-white/80 cursor-pointer z-50 transition-all"
              title="Cerrar Mapa y Ver Terreno"
            >
              ✕
            </button>

            {/* Header */}
            <div className="flex items-center justify-between w-full pb-2 mb-2 border-b border-[#381f12] pr-10">
              <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-xl bg-[#ff7728]/20 border border-[#ff7728] flex items-center justify-center text-[#ff9d42] shadow-[0_0_15px_rgba(255,119,40,0.4)] shrink-0">
                  <Navigation className="w-4 h-4 text-[#ff9d42]" />
                </div>
                <div className="text-left min-w-0">
                  <h2 className="text-xs sm:text-sm font-black font-mono tracking-wider text-[#ffb454] uppercase truncate">
                    MAPA TÁCTICO · PLANICIE ROJA
                  </h2>
                  <p className="text-[9px] sm:text-[10px] font-mono text-[#c9a78f] truncate">
                    Toca un sector o pulsa defender abajo.
                  </p>
                </div>
              </div>

              {/* Mode switch to live drone */}
              <button
                type="button"
                onClick={() => {
                  sound.playButtonClick();
                  setViewMode('live_drone');
                }}
                className="px-2.5 py-1.5 bg-[#ff4757] hover:bg-[#ff6b81] active:scale-95 text-white rounded-xl text-[10px] font-mono font-bold flex items-center gap-1 transition-all shadow-md shrink-0 cursor-pointer"
                title="Cerrar el mapa y volar cámara al terreno"
              >
                <span>✕ CERRAR MAPA</span>
              </button>
            </div>

            {/* Interactive Radar Map of Level 1 Battlefield */}
            <div className="w-full bg-[#080402] border-2 border-[#ff7728]/60 rounded-xl p-1.5 mb-2 shadow-[inset_0_0_30px_rgba(0,0,0,0.8)] text-left flex flex-col gap-1">
              <div className="flex items-center justify-between text-[9px] font-mono text-[#ffb454] px-1">
                <span className="flex items-center gap-1 font-bold">
                  <Radio className="w-3 h-3 text-[#ff9d42] animate-pulse" /> Reconocimiento Orbital (2800×2400)
                </span>
                <span className="text-[9px] text-[#ffd700]">Toca cualquier núcleo para enfocarlo</span>
              </div>
              <div className="relative w-full h-[120px] sm:h-[150px] rounded-lg overflow-hidden border border-[#2d180f] bg-black shadow-inner">
                <canvas
                  ref={radarCanvasRef}
                  width={540}
                  height={150}
                  onClick={(e) => {
                    const rect = e.currentTarget.getBoundingClientRect();
                    const clickX = ((e.clientX - rect.left) / rect.width) * engine.mission.worldSize.width;
                    const clickY = ((e.clientY - rect.top) / rect.height) * engine.mission.worldSize.height;
                    let closest: any = null;
                    let minDist = 600;
                    engine.cores.forEach(c => {
                      const d = Math.hypot(c.x - clickX, c.y - clickY);
                      if (d < minDist) {
                        minDist = d;
                        closest = c;
                      }
                    });
                    if (closest && !closest.isDefended && closest.hp > 0) {
                      sound.playButtonClick();
                      setFocusedCoreId(closest.id);
                    }
                  }}
                  className="w-full h-full block cursor-pointer"
                />
              </div>
            </div>

            {/* Cores Grid */}
            <div className="w-full grid grid-cols-1 sm:grid-cols-3 gap-2 mb-2">
              {engine.cores.map((core) => {
                const isSelected = focusedCoreId === core.id;
                const isDefended = core.isDefended;
                const isDestroyed = core.hp <= 0;
                const distM = Math.round(Math.hypot(core.x - engine.playerPos.x, core.y - engine.playerPos.y) / 15);
                const hpPercent = Math.max(0, Math.min(100, (core.hp / core.maxHp) * 100));

                return (
                  <div
                    key={core.id}
                    onClick={() => {
                      if (!isDefended && !isDestroyed) {
                        sound.playButtonClick();
                        setFocusedCoreId(core.id);
                      }
                    }}
                    className={`p-2.5 rounded-xl border-2 text-left flex flex-col justify-between transition-all cursor-pointer ${
                      isDefended
                        ? 'bg-[#0a1f11]/90 border-[#2ed573]/60 opacity-85 cursor-default'
                        : isDestroyed
                        ? 'bg-[#290d0e]/90 border-[#ff4757]/40 opacity-60 cursor-default'
                        : isSelected
                        ? 'bg-gradient-to-b from-[#2d160b] to-[#1c0d06] border-[#ffd700] shadow-[0_0_20px_rgba(255,215,0,0.3)]'
                        : 'bg-[#1a0c06] hover:bg-[#251209] border-[#ff7728]/50 hover:border-[#ffd700]/70'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <span className={`text-[9px] font-mono px-1.5 py-0.2 rounded font-black border ${
                          isSelected ? 'bg-[#ffd700] text-black border-[#ffd700]' : 'bg-black/50 text-[#ffb454] border-[#ff7728]/30'
                        }`}>
                          SECTOR 0{core.sectorIndex}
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
                          <span className="text-[9px] font-mono text-[#ffd700] flex items-center gap-0.5 font-bold">
                            <MapPin className="w-2.5 h-2.5 text-[#ff9d42]" /> {distM}m
                          </span>
                        )}
                      </div>

                      <div className="font-bold text-xs text-[#fdf3ec] font-mono truncate">
                        {core.name}
                      </div>

                      {/* Health bar */}
                      <div className="mt-1.5">
                        <div className="flex items-center justify-between text-[9px] font-mono text-[#c9a78f] mb-0.5">
                          <span>Integridad:</span>
                          <span className={core.hp > 150 ? 'text-[#2ed573] font-bold' : 'text-[#ff4757] font-bold'}>
                            {Math.round(core.hp)}/{core.maxHp} HP
                          </span>
                        </div>
                        <div className="w-full h-1 bg-black/60 rounded-full overflow-hidden border border-white/10">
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
                    <div className="mt-2 flex flex-col gap-1">
                      {!isDefended && !isDestroyed ? (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              sound.playButtonClick();
                              setFocusedCoreId(core.id);
                              setViewMode('live_drone');
                            }}
                            className="flex-1 py-1 px-1.5 rounded-lg font-mono text-[9px] font-bold flex items-center justify-center gap-1 border border-[#ff9d42]/70 bg-[#251208] hover:bg-[#381a0b] active:scale-95 text-[#ffd700] transition-all cursor-pointer shadow-sm"
                            title="Ver en terreno con cámara de dron"
                          >
                            <Eye className="w-3 h-3" />
                            <span>Ver Terreno</span>
                          </button>

                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              sound.playButtonClick();
                              engine.selectCoreToDefend(core.id);
                            }}
                            className="flex-1 py-1 px-1.5 bg-gradient-to-r from-[#ff7728] to-[#ffd700] hover:brightness-110 active:scale-95 text-black font-black text-[9px] text-center rounded-lg font-mono tracking-wider shadow-[0_0_10px_rgba(255,157,66,0.3)] cursor-pointer transition-all"
                          >
                            DEFENDER
                          </button>
                        </div>
                      ) : (
                        <div className="py-0.5 text-center font-mono text-[9px] text-[#715444]">
                          {isDefended ? 'Sector completado' : 'Núcleo inoperativo'}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Bottom Primary Action Bar */}
            {(() => {
              const activeFocus = engine.cores.find(c => c.id === focusedCoreId) || engine.cores[0];
              const isDefended = activeFocus.isDefended;
              const isDestroyed = activeFocus.hp <= 0;

              return (
                <div className="w-full flex flex-col sm:flex-row items-center justify-between gap-2 pt-2 border-t border-[#381f12]">
                  <div className="text-left font-mono text-[10px] sm:text-[11px] text-[#c9a78f]">
                    <span>Enfocado: </span>
                    <strong className="text-white font-bold">{activeFocus.name}</strong>
                    <span className="text-[#a3846f]"> · 2 Oleadas (25s prep)</span>
                  </div>

                  <div className="flex items-center gap-2 w-full sm:w-auto">
                    <button
                      type="button"
                      onClick={() => {
                        sound.playButtonClick();
                        setViewMode('live_drone');
                      }}
                      className="flex-1 sm:flex-none px-3 py-1.5 bg-[#25130b] hover:bg-[#381c10] border border-[#ff9d42] text-[#ffd700] rounded-xl font-mono text-xs font-bold transition-all active:scale-95 flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <span>✕ CERRAR MAPA</span>
                    </button>

                    <button
                      type="button"
                      disabled={isDefended || isDestroyed}
                      onClick={() => {
                        sound.playButtonClick();
                        engine.selectCoreToDefend(activeFocus.id);
                      }}
                      className={`flex-1 sm:flex-none px-4 py-1.5 font-black font-mono text-xs rounded-xl shadow-lg flex items-center justify-center gap-1.5 tracking-wider transition-all ${
                        !isDefended && !isDestroyed
                          ? 'bg-gradient-to-r from-[#ff7728] via-[#ffd700] to-[#ff7728] hover:brightness-110 active:scale-95 text-black shadow-[0_0_25px_rgba(255,215,0,0.4)] cursor-pointer'
                          : 'bg-[#1c0f08] border border-[#381f12] text-[#6b5243] cursor-not-allowed'
                      }`}
                    >
                      <Shield className="w-4 h-4 fill-black" />
                      <span>INICIAR DEFENSA (25s)</span>
                    </button>
                  </div>
                </div>
              );
            })()}
          </div>
        </div>
      )}

      {/* 3. Fullscreen Tactical Sector Holo-Map Modal (Can be opened anytime in battle) */}
      {isFullMapOpen && (
        <div
          className="fixed inset-0 bg-black/85 backdrop-blur-md flex items-center justify-center p-2 sm:p-4 z-50 select-none animate-in fade-in duration-200 pointer-events-auto"
          onClick={() => setIsFullMapOpen(false)}
        >
          <div
            className="relative w-full max-w-lg max-h-[88vh] bg-gradient-to-b from-[#180e08] to-[#0e0704] border-2 border-[#ffd700] rounded-2xl sm:rounded-3xl p-3 sm:p-4 shadow-[0_0_50px_rgba(255,215,0,0.35)] flex flex-col gap-2.5 overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Absolute Floating Red Close Button */}
            <button
              type="button"
              onClick={() => {
                sound.playButtonClick();
                setIsFullMapOpen(false);
              }}
              className="absolute top-2.5 right-2.5 w-8 h-8 rounded-full bg-[#ff4757] hover:bg-[#ff6b81] active:scale-90 text-white font-black text-sm flex items-center justify-center shadow-lg border-2 border-white/80 cursor-pointer z-50 transition-all"
              title="Cerrar Mapa Táctico"
            >
              ✕
            </button>

            {/* Header */}
            <div className="flex items-center gap-2 pr-10 pb-2 border-b border-[#381f12]">
              <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-[#ffd700]/20 border border-[#ffd700] flex items-center justify-center text-[#ffd700] shrink-0">
                <Navigation className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              </div>
              <div className="min-w-0">
                <h2 className="text-xs sm:text-sm font-black font-mono text-[#ffd700] uppercase tracking-wider truncate">
                  RECONOCIMIENTO ORBITAL · MAPA
                </h2>
                <p className="text-[9px] sm:text-[10px] font-mono text-[#a3846f] truncate">{engine.mission.title}</p>
              </div>
            </div>

            {/* Map Canvas (Adaptive height: shrinks cleanly on smaller screens) */}
            <div className="w-full h-[150px] sm:h-[190px] md:h-[230px] rounded-xl overflow-hidden border-2 border-[#381f12] bg-black shrink-0">
              <canvas
                ref={fullMapCanvasRef}
                width={540}
                height={230}
                className="w-full h-full block cursor-pointer"
                onClick={() => setIsFullMapOpen(false)}
                title="Toca para cerrar o pulsa el botón de abajo"
              />
            </div>

            {/* Legend */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 font-mono text-[9px] sm:text-[10px] bg-[#120a06] p-1.5 sm:p-2 rounded-xl border border-[#2d160c]">
              <div className="flex items-center gap-1 text-[#4dffc7]">
                <span className="w-2 h-2 rounded-full bg-[#4dffc7] shrink-0" />
                <span className="truncate">Tu Escuadrón</span>
              </div>
              <div className="flex items-center gap-1 text-[#ffd700]">
                <span className="w-2 h-2 rounded-full bg-[#ffd700] shrink-0" />
                <span className="truncate">Núcleo/Objetivo</span>
              </div>
              <div className="flex items-center gap-1 text-[#00f5ff]">
                <span className="w-2 h-2 rounded-full bg-[#00f5ff] shrink-0" />
                <span className="truncate">Portal Salida</span>
              </div>
              <div className="flex items-center gap-1 text-[#ff4757]">
                <span className="w-2 h-2 rounded-full bg-[#ff4757] shrink-0" />
                <span className="truncate">Hostiles</span>
              </div>
            </div>

            {/* Prominent Bottom Close Button */}
            <button
              type="button"
              onClick={() => {
                sound.playButtonClick();
                setIsFullMapOpen(false);
              }}
              className="w-full py-2 bg-gradient-to-r from-[#ff4757] to-[#e84118] hover:brightness-110 active:scale-95 text-white font-black font-mono text-xs tracking-wider rounded-xl shadow-md flex items-center justify-center gap-1.5 cursor-pointer transition-all"
            >
              <span>✕ CERRAR MAPA (VOLVER AL COMBATE)</span>
            </button>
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

