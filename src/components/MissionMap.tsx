import React, { useState, useRef, useEffect } from 'react';
import { MissionDef } from '../types/game';
import { ArrowLeft, Shield, Zap, Skull, CheckCircle2, Lock, Play, AlertTriangle, ChevronRight, Sparkles, Compass, Radio, Navigation } from 'lucide-react';
import { sound } from '../game/audio';

interface MissionMapProps {
  onBack: () => void;
  onSelectMission: (mission: MissionDef) => void;
  credits: number;
  cores: number;
  missions: MissionDef[];
}

export const MissionMap: React.FC<MissionMapProps> = ({
  onBack,
  onSelectMission,
  credits,
  cores,
  missions
}) => {
  // Select the highest unlocked mission or first by default
  const [selectedMissionId, setSelectedMissionId] = useState<string>(() => {
    const lastUnlocked = [...missions].reverse().find(m => m.unlocked);
    return lastUnlocked ? lastUnlocked.id : missions[0].id;
  });

  const selectedMissionIndex = missions.findIndex(m => m.id === selectedMissionId);
  const selectedMission = missions[selectedMissionIndex] || missions[0];
  const isUnlocked = selectedMission.unlocked;
  const previousMission = selectedMissionIndex > 0 ? missions[selectedMissionIndex - 1] : null;

  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);

  // Animated Hologram Sector Radar Preview in Campaign Briefing
  useEffect(() => {
    let animId: number;

    const renderPreview = () => {
      const canvas = previewCanvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const W = canvas.width;
      const H = canvas.height;
      const now = Date.now();

      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = '#060302';
      ctx.fillRect(0, 0, W, H);

      // Border frame
      ctx.fillStyle = '#100704';
      ctx.fillRect(4, 4, W - 8, H - 8);
      ctx.strokeStyle = 'rgba(255, 119, 40, 0.4)';
      ctx.lineWidth = 1;
      ctx.strokeRect(4, 4, W - 8, H - 8);

      // Tactical grid
      ctx.strokeStyle = 'rgba(255, 119, 40, 0.12)';
      ctx.lineWidth = 1;
      for (let x = 4; x < W - 4; x += 24) {
        ctx.beginPath();
        ctx.moveTo(x, 4);
        ctx.lineTo(x, H - 4);
        ctx.stroke();
      }
      for (let y = 4; y < H - 4; y += 24) {
        ctx.beginPath();
        ctx.moveTo(4, y);
        ctx.lineTo(W - 4, y);
        ctx.stroke();
      }

      const worldW = selectedMission.worldSize.width;
      const worldH = selectedMission.worldSize.height;
      const scaleX = (W - 24) / worldW;
      const scaleY = (H - 24) / worldH;

      // Draw Mission Layout
      if (selectedMission.type === 'defense') {
        // Mission 1: 3 Ancestral Cores & Central Portal
        const cores = [
          { name: 'S1: Óxido Norte', x: worldW * 0.5, y: worldH * 0.22 },
          { name: 'S2: Cráter Oeste', x: worldW * 0.22, y: worldH * 0.72 },
          { name: 'S3: Cañón Este', x: worldW * 0.78, y: worldH * 0.72 }
        ];

        // Central Portal
        const px = 12 + (worldW * 0.5) * scaleX;
        const py = 12 + (worldH * 0.5) * scaleY;
        ctx.fillStyle = 'rgba(0, 245, 255, 0.25)';
        ctx.beginPath();
        ctx.arc(px, py, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#00f5ff';
        ctx.beginPath();
        ctx.arc(px, py, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.font = "bold 8px 'JetBrains Mono', monospace";
        ctx.fillStyle = '#00f5ff';
        ctx.textAlign = 'center';
        ctx.fillText('PORTAL', px, py + 14);

        // Draw Cores
        cores.forEach((c) => {
          const cx = 12 + c.x * scaleX;
          const cy = 12 + c.y * scaleY;
          const pulse = 1 + Math.sin(now * 0.006) * 0.25;

          ctx.strokeStyle = '#ffd700';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.arc(cx, cy, 8 * pulse, 0, Math.PI * 2);
          ctx.stroke();

          ctx.fillStyle = '#ff7728';
          ctx.beginPath();
          ctx.arc(cx, cy, 4, 0, Math.PI * 2);
          ctx.fill();

          ctx.font = "bold 8px 'JetBrains Mono', monospace";
          ctx.fillStyle = '#ffb454';
          ctx.textAlign = 'center';
          ctx.fillText(c.name, cx, cy - 8);
        });
      } else if (selectedMission.type === 'sabotage') {
        // Mission 2: 3 Generators
        const gens = [
          { name: 'GEN A', x: worldW * 0.25, y: worldH * 0.25 },
          { name: 'GEN B', x: worldW * 0.75, y: worldH * 0.25 },
          { name: 'GEN C', x: worldW * 0.5, y: worldH * 0.8 }
        ];
        gens.forEach(g => {
          const gx = 12 + g.x * scaleX;
          const gy = 12 + g.y * scaleY;
          ctx.fillStyle = '#ffd700';
          ctx.beginPath();
          ctx.arc(gx, gy, 5, 0, Math.PI * 2);
          ctx.fill();
          ctx.font = "bold 8px 'JetBrains Mono', monospace";
          ctx.fillStyle = '#ffd700';
          ctx.textAlign = 'center';
          ctx.fillText(g.name, gx, gy - 7);
        });
      } else if (selectedMission.type === 'escort') {
        // Mission 3: Escort Path
        ctx.strokeStyle = 'rgba(46, 213, 115, 0.6)';
        ctx.lineWidth = 2;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(12 + (worldW * 0.15) * scaleX, 12 + (worldH * 0.5) * scaleY);
        ctx.lineTo(12 + (worldW * 0.35) * scaleX, 12 + (worldH * 0.3) * scaleY);
        ctx.lineTo(12 + (worldW * 0.65) * scaleX, 12 + (worldH * 0.7) * scaleY);
        ctx.lineTo(12 + (worldW * 0.85) * scaleX, 12 + (worldH * 0.5) * scaleY);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Radar Sweep Animation
      const sweepAngle = (now * 0.002) % (Math.PI * 2);
      const sweepRadius = Math.max(W, H);
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(W / 2, H / 2);
      ctx.arc(W / 2, H / 2, sweepRadius, sweepAngle, sweepAngle + 0.35);
      ctx.closePath();
      const sweepGrad = ctx.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, sweepRadius);
      sweepGrad.addColorStop(0, 'rgba(77, 255, 199, 0.18)');
      sweepGrad.addColorStop(1, 'rgba(77, 255, 199, 0)');
      ctx.fillStyle = sweepGrad;
      ctx.fill();
      ctx.restore();

      animId = requestAnimationFrame(renderPreview);
    };

    animId = requestAnimationFrame(renderPreview);
    return () => cancelAnimationFrame(animId);
  }, [selectedMissionId, selectedMission]);

  const handleLaunch = () => {
    if (!isUnlocked) return;
    sound.playButtonClick();
    onSelectMission(selectedMission);
  };

  const completedCount = missions.filter(m => m.completed).length;
  const progressPercent = Math.round((completedCount / missions.length) * 100);

  return (
    <div className="w-full h-full min-h-screen max-h-screen flex flex-col bg-[#0b0503] text-[#fdf3ec] select-none overflow-y-auto overscroll-contain">
      {/* Sticky Tactical Header */}
      <header className="sticky top-0 z-40 bg-[#120805]/95 backdrop-blur-md border-b-2 border-[#381f12] px-3 sm:px-6 py-2.5 shadow-xl shrink-0">
        <div className="w-full max-w-6xl mx-auto flex items-center justify-between gap-3">
          <button
            onClick={() => {
              sound.playButtonClick();
              onBack();
            }}
            className="flex items-center gap-2 px-3 py-1.5 bg-[#1c0f08] hover:bg-[#2b170c] active:scale-95 border border-[#422513] rounded-xl text-xs font-mono text-[#a3846f] hover:text-[#fdf3ec] transition-all cursor-pointer shrink-0 shadow-md"
          >
            <ArrowLeft className="w-4 h-4 text-[#ff9d42]" /> <span>VOLVER A BASE</span>
          </button>

          <div className="text-center">
            <h1 className="text-xs sm:text-base font-black uppercase tracking-widest text-[#ffb454] flex items-center justify-center gap-2">
              <Compass className="w-4 h-4 text-[#ff9d42]" />
              MAPA TÁCTICO DE CAMPAÑA
            </h1>
            <p className="text-[10px] font-mono text-[#a3846f] hidden sm:block">
              Avance lineal por sectores hostiles de Aethelgard
            </p>
          </div>

          <div className="flex items-center gap-2 bg-[#1c0f08] border border-[#3d2516] rounded-xl px-3 py-1 font-mono text-xs shadow-md shrink-0">
            <span className="flex items-center gap-1.5 text-[#ffb454]">
              <Zap className="w-3.5 h-3.5 fill-[#ffb454]" />
              <span className="font-bold tabular-nums">{credits}</span>
              <span className="text-[9px] text-[#a3846f]">CR</span>
            </span>
            <span className="w-px h-3 bg-[#3d2516]" />
            <span className="flex items-center gap-1.5 text-[#4dffc7]">
              <Shield className="w-3.5 h-3.5 fill-[#4dffc7]" />
              <span className="font-bold tabular-nums">{cores}</span>
              <span className="text-[9px] text-[#a3846f]">NÚC</span>
            </span>
          </div>
        </div>
      </header>

      {/* Main Content Layout */}
      <div className="w-full max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-3.5 p-3 sm:p-5 flex-1 pb-16">
        {/* Mission Nodes Roster (Left 7 Cols) */}
        <div className="lg:col-span-7 flex flex-col gap-2.5">
          {/* Campaign Progress Status Bar */}
          <div className="bg-[#140a06] border border-[#2d160c] p-2.5 rounded-xl shadow-md flex flex-col gap-1.5">
            <div className="flex items-center justify-between text-[11px] font-mono tracking-wider uppercase">
              <span className="text-[#a3846f] font-bold flex items-center gap-1.5">
                <Radio className="w-3.5 h-3.5 text-[#ff9d42]" /> Red de Operaciones en Tierra
              </span>
              <span className="text-[#4dffc7] font-bold">
                {completedCount}/{missions.length} Sectores Asegurados ({progressPercent}%)
              </span>
            </div>
            <div className="w-full bg-black/60 rounded-full h-2 overflow-hidden border border-[#2d160c]">
              <div
                className="bg-gradient-to-r from-[#ff9d42] to-[#4dffc7] h-full rounded-full transition-all duration-500"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>

          {/* Sector Nodes List */}
          <div className="space-y-2">
            {missions.map((mission, idx) => {
              const isSelected = mission.id === selectedMissionId;
              const unlocked = mission.unlocked;
              const completed = mission.completed;
              const prevMissionName = idx > 0 ? missions[idx - 1].title : '';

              return (
                <div
                  key={mission.id}
                  onClick={() => {
                    sound.playButtonClick();
                    setSelectedMissionId(mission.id);
                  }}
                  className={`relative p-3 rounded-2xl border-2 transition-all cursor-pointer flex items-center justify-between shadow-md ${
                    isSelected
                      ? unlocked
                        ? 'bg-gradient-to-r from-[#2e190e] via-[#201007] to-[#1a0c06] border-[#ff9d42] shadow-[0_0_20px_rgba(255,157,66,0.2)] scale-[1.01]'
                        : 'bg-gradient-to-r from-[#281112] via-[#1c0a0c] to-[#140809] border-[#ff4757]/60 shadow-[0_0_15px_rgba(255,71,87,0.15)]'
                      : unlocked
                      ? completed
                        ? 'bg-[#121c15] border-[#2ed573]/40 hover:border-[#2ed573]/70'
                        : 'bg-[#160c07] border-[#381f12] hover:border-[#5a321d] hover:bg-[#1c0f09]'
                      : 'bg-[#0f0704]/70 border-[#24130b] opacity-60 hover:opacity-85'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {/* Mission Index / Status Icon */}
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-mono font-black text-xs sm:text-sm shrink-0 shadow-md border ${
                      !unlocked
                        ? 'bg-[#24130b] border-[#ff4757]/40 text-[#ff4757]'
                        : completed
                        ? 'bg-[#2ed573]/20 text-[#2ed573] border-[#2ed573]/50'
                        : isSelected
                        ? 'bg-[#ff9d42] text-black border-[#ff9d42] shadow-md'
                        : 'bg-[#2b170c] text-[#ffb454] border-[#4a2715]'
                    }`}>
                      {!unlocked ? (
                        <Lock className="w-4 h-4 text-[#ff4757]" />
                      ) : completed ? (
                        <CheckCircle2 className="w-4 h-4 text-[#2ed573]" />
                      ) : (
                        `0${idx + 1}`
                      )}
                    </div>

                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className={`font-bold text-xs sm:text-sm tracking-tight truncate ${
                          !unlocked ? 'text-[#a3846f]' : completed ? 'text-[#2ed573]' : 'text-[#fdf3ec]'
                        }`}>
                          {mission.title}
                        </span>

                        {!unlocked && (
                          <span className="px-1.5 py-0.5 rounded-full bg-[#ff4757]/20 border border-[#ff4757]/40 text-[8px] font-mono text-[#ff4757] flex items-center gap-0.5 font-bold">
                            <Lock className="w-2.5 h-2.5" /> BLOQUEADO
                          </span>
                        )}

                        {completed && (
                          <span className="px-1.5 py-0.5 rounded-full bg-[#2ed573]/20 border border-[#2ed573]/40 text-[8px] font-mono text-[#2ed573] font-bold">
                            ASEGURADO
                          </span>
                        )}

                        {mission.type === 'boss_hunt' && (
                          <span className="px-1.5 py-0.5 rounded-full bg-[#ff4757]/25 border border-[#ff4757]/50 text-[8px] font-mono text-[#ff4757] font-black">
                            JEFE
                          </span>
                        )}

                        {mission.type === 'survival' && (
                          <span className="px-1.5 py-0.5 rounded-full bg-[#e056fd]/20 border border-[#e056fd]/40 text-[8px] font-mono text-[#e056fd] font-bold">
                            SUPERVIVENCIA
                          </span>
                        )}
                      </div>

                      <div className="text-[10px] sm:text-xs font-mono text-[#a3846f] mt-0.5 truncate">
                        {!unlocked ? (
                          <span className="text-[#e17055]">
                            🔒 Requiere completar: 0{idx}. {prevMissionName}
                          </span>
                        ) : (
                          mission.subtitle
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Rewards & Difficulty Skulls */}
                  <div className="flex flex-col items-end gap-1 shrink-0 ml-2">
                    <div className="flex items-center gap-0.5">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Skull
                          key={i}
                          className={`w-3 h-3 ${
                            i < mission.difficulty
                              ? unlocked
                                ? 'text-[#ff4757] fill-[#ff4757]'
                                : 'text-[#8b2635] fill-[#8b2635]'
                              : 'text-[#381f12]'
                          }`}
                        />
                      ))}
                    </div>
                    <div className={`text-[10px] font-mono font-bold ${unlocked ? 'text-[#ffb454]' : 'text-[#6b5546]'}`}>
                      +{mission.rewardCredits} CR · +{mission.rewardCores} NÚC
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Mission Briefing Panel (Right 5 Cols) */}
        <div className="lg:col-span-5 bg-gradient-to-b from-[#180e08] to-[#120a06] border-2 border-[#3d2416] rounded-2xl p-4 flex flex-col justify-between gap-3 shadow-xl">
          <div>
            <div className="flex items-center justify-between pb-2.5 border-b border-[#29170e]">
              <div>
                <span className="text-[9px] font-mono uppercase text-[#ffb454] tracking-wider flex items-center gap-1.5">
                  <span className="font-bold">SECTOR 0{selectedMissionIndex + 1}</span>
                  <span>·</span>
                  <span className={`font-bold ${isUnlocked ? 'text-[#4dffc7]' : 'text-[#ff4757]'}`}>
                    {isUnlocked ? (selectedMission.completed ? 'SECTOR ASEGURADO' : 'OBJETIVO DISPONIBLE') : 'ACCESO RESTRINGIDO'}
                  </span>
                </span>
                <h3 className="text-sm sm:text-base font-black text-[#fdf3ec] mt-0.5">
                  {selectedMission.title}
                </h3>
              </div>
              <div className="flex items-center gap-0.5 bg-[#120805] px-2 py-1 rounded-xl border border-[#381f12]">
                {Array.from({ length: selectedMission.difficulty }).map((_, i) => (
                  <Skull key={i} className="w-3.5 h-3.5 text-[#ff4757] fill-[#ff4757]" />
                ))}
              </div>
            </div>

            {/* Lock Warning Banner if locked */}
            {!isUnlocked && (
              <div className="mt-2.5 p-3 rounded-xl bg-[#281112] border border-[#ff4757]/50 text-[#ff7675] font-mono text-[11px] flex items-start gap-2 shadow-sm">
                <AlertTriangle className="w-4 h-4 text-[#ff4757] shrink-0 mt-0.5" />
                <div>
                  <div className="font-black text-[#ff4757]">SECTOR BLOQUEADO</div>
                  <div className="text-[10px] text-[#e0a899] mt-0.5">
                    Este sector está bloqueado por el protocolo de avance táctico. Debes asegurar primero:{' '}
                    <span className="font-bold text-white underline">
                      0{selectedMissionIndex}. {previousMission?.title}
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* Tactical Sector Radar Hologram Preview */}
            <div className="my-2.5 bg-[#090403] border border-[#ff7728]/50 rounded-xl p-2 shadow-inner">
              <div className="flex items-center justify-between text-[10px] font-mono text-[#ffb454] mb-1">
                <span className="flex items-center gap-1 font-bold">
                  <Navigation className="w-3 h-3 text-[#ff9d42]" /> Topografía y Objetivos del Sector
                </span>
                <span className="text-[9px] text-[#a3846f]">
                  {selectedMission.worldSize.width}×{selectedMission.worldSize.height}
                </span>
              </div>
              <div className="relative w-full h-[120px] rounded-lg overflow-hidden border border-[#2d180f] bg-black">
                <canvas
                  ref={previewCanvasRef}
                  width={380}
                  height={120}
                  className="w-full h-full block"
                />
              </div>
            </div>

            {/* Briefing Narrative */}
            <p className="text-[11px] text-[#cbb3a3] mb-2.5 leading-relaxed bg-black/40 p-2.5 rounded-xl border border-[#2d180f] italic">
              "{selectedMission.briefing}"
            </p>

            {/* Tactical Objectives */}
            <div className="space-y-1.5 mb-3">
              <div className="text-[10px] font-mono font-bold text-[#ffb454] uppercase tracking-wider flex items-center gap-1.5">
                <Sparkles className="w-3 h-3 text-[#ff9d42]" /> Objetivos de Misión
              </div>
              {selectedMission.objectives.map((obj, i) => (
                <div key={i} className="flex items-start gap-2 text-[11px] font-mono text-[#a3846f] bg-[#140b07] p-1.5 rounded-lg border border-[#2d180f]">
                  <div className={`w-2 h-2 rounded-full mt-1 shrink-0 ${isUnlocked ? 'bg-[#4dffc7]' : 'bg-[#ff4757]'}`} />
                  <span className="text-[#fdf3ec]">{obj}</span>
                </div>
              ))}
            </div>

            {/* Bounty Rewards */}
            <div className="p-3 rounded-xl bg-[#140b07] border border-[#381f12] flex items-center justify-between font-mono text-[11px]">
              <span className="text-[#a3846f] font-bold">Botín de Sector:</span>
              <div className="flex items-center gap-2.5">
                <span className="text-[#ffb454] font-black flex items-center gap-1">
                  <Zap className="w-3.5 h-3.5 fill-[#ffb454]" /> +{selectedMission.rewardCredits} CR
                </span>
                <span className="text-[#4dffc7] font-black flex items-center gap-1">
                  <Shield className="w-3.5 h-3.5 fill-[#4dffc7]" /> +{selectedMission.rewardCores} NÚC
                </span>
              </div>
            </div>
          </div>

          {/* Launch Action */}
          {isUnlocked ? (
            <button
              onClick={handleLaunch}
              className="w-full mt-2 py-3 bg-gradient-to-r from-[#ff8c2b] to-[#ff4e00] hover:from-[#ffa043] hover:to-[#ff6811] text-black font-black font-mono text-xs tracking-wider rounded-xl shadow-lg shadow-[#ff7728]/35 flex items-center justify-center gap-2 transition-all active:scale-95 cursor-pointer"
            >
              <Play className="w-4 h-4 fill-black" />
              <span>{selectedMission.completed ? 'REJUGAR SECTOR' : 'INICIAR OPERACIÓN'}</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          ) : (
            <div className="w-full mt-2 py-3 bg-[#1a0e08] border border-[#3d2416] text-[#846b5a] font-mono text-xs font-bold rounded-xl flex items-center justify-center gap-2 cursor-not-allowed">
              <Lock className="w-4 h-4 text-[#ff4757]" />
              <span>SECTOR BLOQUEADO (COMPLETA ANTERIOR)</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

