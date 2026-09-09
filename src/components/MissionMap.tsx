import React, { useState } from 'react';
import { MissionDef } from '../types/game';
import { ArrowLeft, Shield, Zap, Skull, CheckCircle2, Lock, Play, AlertTriangle, ChevronRight, Sparkles } from 'lucide-react';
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

  const handleLaunch = () => {
    if (!isUnlocked) return;
    sound.playButtonClick();
    onSelectMission(selectedMission);
  };

  return (
    <div className="w-full h-full min-h-screen max-h-screen flex flex-col bg-[#0e0705] text-[#fdf3ec] select-none overflow-y-auto">
      {/* Sticky Header */}
      <div className="sticky top-0 z-30 bg-[#0e0705]/95 backdrop-blur-md border-b border-[#29170e] px-4 py-2.5 sm:py-3 shadow-md">
        <div className="w-full max-w-6xl mx-auto flex items-center justify-between gap-2">
          <button
            onClick={() => {
              sound.playButtonClick();
              onBack();
            }}
            className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 bg-[#1f1109] hover:bg-[#2b170c] border border-[#3d2416] rounded-xl text-xs font-mono text-[#a3846f] hover:text-[#fdf3ec] transition-colors shrink-0 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> <span className="hidden sm:inline">VOLVER A BASE</span>
          </button>

          <div className="text-center">
            <h2 className="text-sm sm:text-lg font-bold uppercase tracking-wider">Campaña Táctica Marciana</h2>
            <p className="text-[10px] sm:text-xs font-mono text-[#ffb454]">Progresión Lineal de Operaciones</p>
          </div>

          <div className="flex items-center gap-2 bg-[#24140d] border border-[#3d2516] rounded-xl px-2.5 py-1 font-mono text-xs shadow-md shrink-0">
            <span className="flex items-center gap-1 text-[#ffb454]">
              <Zap className="w-3 h-3 fill-[#ffb454]" />
              <span className="font-bold">{credits}</span>
              <span className="text-[9px] text-[#a3846f]">CR</span>
            </span>
            <span className="w-px h-2.5 bg-[#3d2516]" />
            <span className="flex items-center gap-1 text-[#4dffc7]">
              <Shield className="w-3 h-3 fill-[#4dffc7]" />
              <span className="font-bold">{cores}</span>
              <span className="text-[9px] text-[#a3846f]">NÚC</span>
            </span>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="w-full max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-4 p-3 sm:p-5 flex-1 pb-12">
        {/* Mission Nodes (Left 7 Cols) */}
        <div className="lg:col-span-7 flex flex-col gap-2.5">
          <div className="flex items-center justify-between text-[11px] font-mono tracking-wider text-[#a3846f] uppercase">
            <span>Cadena de Misiones (Secuencia Obligatoria)</span>
            <span className="text-[#4dffc7]">
              {missions.filter(m => m.completed).length}/{missions.length} Asegurados
            </span>
          </div>

          <div className="space-y-2 sm:space-y-2.5">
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
                  className={`relative p-3 rounded-2xl border transition-all cursor-pointer flex items-center justify-between ${
                    isSelected
                      ? unlocked
                        ? 'bg-[#29170e] border-[#ff9d42] shadow-lg shadow-[#ff9d42]/15 scale-[1.01]'
                        : 'bg-[#180d07] border-[#ff4757]/60 shadow-md shadow-[#ff4757]/10'
                      : unlocked
                      ? completed
                        ? 'bg-[#141e17] border-[#2ed573]/30 hover:border-[#2ed573]/60'
                        : 'bg-[#180d07] border-[#381f12] hover:border-[#522d1a]'
                      : 'bg-[#0f0704]/80 border-[#24130b] opacity-65 hover:opacity-85'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    {/* Mission Index / Status Icon */}
                    <div className={`w-9 h-9 sm:w-10 sm:h-10 rounded-xl flex items-center justify-center font-mono font-bold text-xs sm:text-sm shrink-0 shadow-sm ${
                      !unlocked
                        ? 'bg-[#24130b] border border-[#ff4757]/30 text-[#ff4757]'
                        : completed
                        ? 'bg-[#2ed573]/20 text-[#2ed573] border border-[#2ed573]/40'
                        : isSelected
                        ? 'bg-[#ff9d42] text-black shadow-md'
                        : 'bg-[#2b170c] text-[#ffb454]'
                    }`}>
                      {!unlocked ? (
                        <Lock className="w-4 h-4 text-[#ff4757]" />
                      ) : completed ? (
                        <CheckCircle2 className="w-4 h-4 text-[#2ed573]" />
                      ) : (
                        `0${idx + 1}`
                      )}
                    </div>

                    <div>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className={`font-bold text-xs sm:text-sm tracking-tight ${
                          !unlocked ? 'text-[#a3846f]' : completed ? 'text-[#2ed573]' : 'text-[#fdf3ec]'
                        }`}>
                          {mission.title}
                        </span>

                        {!unlocked && (
                          <span className="px-1.5 py-0.2 rounded bg-[#ff4757]/15 border border-[#ff4757]/30 text-[8px] font-mono text-[#ff4757] flex items-center gap-0.5">
                            <Lock className="w-2.5 h-2.5" /> BLOQUEADO
                          </span>
                        )}

                        {completed && (
                          <span className="px-1.5 py-0.2 rounded bg-[#2ed573]/15 border border-[#2ed573]/30 text-[8px] font-mono text-[#2ed573]">
                            COMPLETADO
                          </span>
                        )}

                        {mission.type === 'boss_hunt' && (
                          <span className="px-1.5 py-0.2 rounded bg-[#ff4757]/20 border border-[#ff4757]/40 text-[8px] font-mono text-[#ff4757]">
                            JEFE
                          </span>
                        )}

                        {mission.type === 'survival' && (
                          <span className="px-1.5 py-0.2 rounded bg-[#e056fd]/20 border border-[#e056fd]/40 text-[8px] font-mono text-[#e056fd]">
                            1:00 MIN
                          </span>
                        )}
                      </div>

                      <div className="text-[10px] sm:text-xs font-mono text-[#a3846f] mt-0.5">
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

                  {/* Rewards & Difficulty Skull */}
                  <div className="flex flex-col items-end gap-0.5 shrink-0 ml-2">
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
                    <div className={`text-[10px] font-mono ${unlocked ? 'text-[#ffb454]' : 'text-[#6b5546]'}`}>
                      +{mission.rewardCredits} CR · +{mission.rewardCores} NÚC
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Mission Briefing Panel (Right 5 Cols) */}
        <div className="lg:col-span-5 bg-[#180d07] border border-[#381f12] rounded-2xl p-4 flex flex-col justify-between gap-3 shadow-xl">
          <div>
            <div className="flex items-center justify-between pb-2.5 border-b border-[#2b170c]">
              <div>
                <span className="text-[9px] font-mono uppercase text-[#ffb454] tracking-wider flex items-center gap-1">
                  <span>Sector 0{selectedMissionIndex + 1}</span>
                  <span>·</span>
                  <span className={isUnlocked ? 'text-[#4dffc7]' : 'text-[#ff4757]'}>
                    {isUnlocked ? (selectedMission.completed ? 'Sector Asegurado' : 'Objetivo Disponible') : 'Acceso Restringido'}
                  </span>
                </span>
                <h3 className="text-base font-bold mt-0.5">{selectedMission.title}</h3>
              </div>
              <div className="flex items-center gap-0.5">
                {Array.from({ length: selectedMission.difficulty }).map((_, i) => (
                  <Skull key={i} className="w-3.5 h-3.5 text-[#ff4757] fill-[#ff4757]" />
                ))}
              </div>
            </div>

            {/* Lock Warning Banner if locked */}
            {!isUnlocked && (
              <div className="mt-2.5 p-3 rounded-xl bg-[#2b100e] border border-[#ff4757]/50 text-[#ff7675] font-mono text-[11px] flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-[#ff4757] shrink-0 mt-0.5" />
                <div>
                  <div className="font-bold text-[#ff4757]">SECTOR BLOQUEADO</div>
                  <div className="text-[10px] text-[#e0a899] mt-0.5">
                    Este sector está bloqueado por el protocolo de avance lineal. Debes superar primero:{' '}
                    <span className="font-bold text-white">
                      0{selectedMissionIndex}. {previousMission?.title}
                    </span>
                  </div>
                </div>
              </div>
            )}

            <p className="text-[11px] text-[#cbb3a3] my-2.5 leading-relaxed bg-[#24130b] p-2.5 rounded-xl border border-[#3d2214]">
              {selectedMission.briefing}
            </p>

            <div className="space-y-1.5 mb-3">
              <div className="text-[10px] font-mono font-semibold text-[#ffb454] uppercase tracking-wider">
                Objetivos de Misión
              </div>
              {selectedMission.objectives.map((obj, i) => (
                <div key={i} className="flex items-start gap-1.5 text-[11px] font-mono text-[#a3846f]">
                  <div className={`w-1.5 h-1.5 rounded-full mt-1 shrink-0 ${isUnlocked ? 'bg-[#4dffc7]' : 'bg-[#ff4757]'}`} />
                  <span>{obj}</span>
                </div>
              ))}
            </div>

            <div className="p-2.5 rounded-xl bg-[#24130b] border border-[#3d2214] flex items-center justify-between font-mono text-[11px]">
              <span className="text-[#a3846f]">Recompensas al vencer:</span>
              <div className="flex items-center gap-2">
                <span className="text-[#ffb454] font-bold">+{selectedMission.rewardCredits} CR</span>
                <span className="text-[#4dffc7] font-bold">+{selectedMission.rewardCores} NÚC</span>
              </div>
            </div>
          </div>

          {isUnlocked ? (
            <button
              onClick={handleLaunch}
              className="w-full mt-2 py-3 bg-gradient-to-r from-[#ff8c2b] to-[#ff6000] hover:from-[#ffa149] hover:to-[#ff731a] text-black font-extrabold font-mono text-xs tracking-wider rounded-xl shadow-lg shadow-[#ff7728]/25 flex items-center justify-center gap-2 transition-transform active:scale-95 cursor-pointer"
            >
              <Play className="w-4 h-4 fill-black" />
              {selectedMission.completed ? 'REJUGAR SECTOR' : 'INICIAR OPERACIÓN'}
            </button>
          ) : (
            <div className="w-full mt-2 py-3 bg-[#24130b] border border-[#3d2416] text-[#846b5a] font-mono text-xs font-bold rounded-xl flex items-center justify-center gap-2 cursor-not-allowed">
              <Lock className="w-4 h-4 text-[#ff4757]" />
              SECTOR BLOQUEADO (COMPLETA ANTERIOR)
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

