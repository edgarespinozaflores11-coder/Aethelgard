import React, { useState } from 'react';
import { MISSIONS } from '../game/missions';
import { MissionDef } from '../types/game';
import { ArrowLeft, Shield, Zap, Skull, CheckCircle2, Lock, Play, AlertTriangle } from 'lucide-react';
import { sound } from '../game/audio';

interface MissionMapProps {
  onBack: () => void;
  onSelectMission: (mission: MissionDef) => void;
  credits: number;
  cores: number;
}

export const MissionMap: React.FC<MissionMapProps> = ({
  onBack,
  onSelectMission,
  credits,
  cores
}) => {
  const [selectedMissionId, setSelectedMissionId] = useState<string>('mission_1');
  const selectedMission = MISSIONS.find(m => m.id === selectedMissionId) || MISSIONS[0];

  const handleLaunch = () => {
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
            className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 bg-[#1f1109] hover:bg-[#2b170c] border border-[#3d2416] rounded-xl text-xs font-mono text-[#a3846f] hover:text-[#fdf3ec] transition-colors shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> <span className="hidden sm:inline">VOLVER A BASE</span>
          </button>

          <div className="text-center">
            <h2 className="text-sm sm:text-lg font-bold uppercase tracking-wider">Mapa Táctico Planetario</h2>
            <p className="text-[10px] sm:text-xs font-mono text-[#a3846f]">Selecciona un sector en disputa</p>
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
          <div className="text-[11px] font-mono tracking-wider text-[#a3846f] uppercase">
            Sectores de Operación Activos
          </div>

          <div className="space-y-2 sm:space-y-2.5">
            {MISSIONS.map((mission, idx) => {
              const isSelected = mission.id === selectedMissionId;

              return (
                <div
                  key={mission.id}
                  onClick={() => {
                    sound.playButtonClick();
                    setSelectedMissionId(mission.id);
                  }}
                  className={`p-3 rounded-xl border transition-all cursor-pointer flex items-center justify-between ${
                    isSelected
                      ? 'bg-[#29170e] border-[#ff9d42] shadow-lg shadow-[#ff9d42]/10 scale-[1.01]'
                      : 'bg-[#180d07] border-[#381f12] hover:border-[#522d1a]'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className={`w-9 h-9 sm:w-10 sm:h-10 rounded-xl flex items-center justify-center font-mono font-bold text-xs sm:text-sm shrink-0 ${
                      mission.completed
                        ? 'bg-[#2ed573]/20 text-[#2ed573] border border-[#2ed573]/40'
                        : isSelected
                        ? 'bg-[#ff9d42] text-black shadow-md'
                        : 'bg-[#2b170c] text-[#a3846f]'
                    }`}>
                      {mission.completed ? <CheckCircle2 className="w-4 h-4" /> : `0${idx + 1}`}
                    </div>

                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className="font-bold text-xs sm:text-sm tracking-tight">{mission.title}</span>
                        {mission.type === 'boss_hunt' && (
                          <span className="px-1.5 py-0.2 rounded bg-[#ff4757]/20 border border-[#ff4757]/40 text-[8px] font-mono text-[#ff4757]">
                            JEFE
                          </span>
                        )}
                        {mission.type === 'survival' && (
                          <span className="px-1.5 py-0.2 rounded bg-[#e056fd]/20 border border-[#e056fd]/40 text-[8px] font-mono text-[#e056fd]">
                            INFINITO
                          </span>
                        )}
                      </div>
                      <div className="text-[10px] sm:text-xs font-mono text-[#a3846f]">{mission.subtitle}</div>
                    </div>
                  </div>

                  {/* Rewards & Danger stars */}
                  <div className="flex flex-col items-end gap-0.5">
                    <div className="flex items-center gap-0.5">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Skull
                          key={i}
                          className={`w-3 h-3 ${
                            i < mission.difficulty ? 'text-[#ff4757] fill-[#ff4757]' : 'text-[#381f12]'
                          }`}
                        />
                      ))}
                    </div>
                    <div className="text-[10px] font-mono text-[#ffb454]">
                      +{mission.rewardCredits} CR · +{mission.rewardCores} NÚC
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Mission Briefing Panel (Right 5 Cols) */}
        <div className="lg:col-span-5 bg-[#180d07] border border-[#381f12] rounded-2xl p-4 flex flex-col justify-between gap-3">
          <div>
            <div className="flex items-center justify-between pb-2.5 border-b border-[#2b170c]">
              <div>
                <span className="text-[9px] font-mono uppercase text-[#ffb454] tracking-wider">Informe Táctico</span>
                <h3 className="text-base font-bold">{selectedMission.title}</h3>
              </div>
              <div className="flex items-center gap-0.5">
                {Array.from({ length: selectedMission.difficulty }).map((_, i) => (
                  <Skull key={i} className="w-3.5 h-3.5 text-[#ff4757] fill-[#ff4757]" />
                ))}
              </div>
            </div>

            <p className="text-[11px] text-[#cbb3a3] my-2.5 leading-relaxed bg-[#24130b] p-2.5 rounded-xl border border-[#3d2214]">
              {selectedMission.briefing}
            </p>

            <div className="space-y-1.5 mb-3">
              <div className="text-[10px] font-mono font-semibold text-[#ffb454] uppercase tracking-wider">
                Objetivos de Misión
              </div>
              {selectedMission.objectives.map((obj, i) => (
                <div key={i} className="flex items-start gap-1.5 text-[11px] font-mono text-[#a3846f]">
                  <div className="w-1.5 h-1.5 rounded-full bg-[#4dffc7] mt-1 shrink-0" />
                  <span>{obj}</span>
                </div>
              ))}
            </div>

            <div className="p-2.5 rounded-xl bg-[#24130b] border border-[#3d2214] flex items-center justify-between font-mono text-[11px]">
              <span className="text-[#a3846f]">Recompensas:</span>
              <div className="flex items-center gap-2">
                <span className="text-[#ffb454] font-bold">+{selectedMission.rewardCredits} CR</span>
                <span className="text-[#4dffc7] font-bold">+{selectedMission.rewardCores} NÚC</span>
              </div>
            </div>
          </div>

          <button
            onClick={handleLaunch}
            className="w-full mt-2 py-3 bg-gradient-to-r from-[#ff8c2b] to-[#ff6000] hover:from-[#ffa149] hover:to-[#ff731a] text-black font-extrabold font-mono text-xs tracking-wider rounded-xl shadow-lg shadow-[#ff7728]/25 flex items-center justify-center gap-2 transition-transform active:scale-95 cursor-pointer"
          >
            <Play className="w-4 h-4 fill-black" />
            INICIAR OPERACIÓN
          </button>
        </div>
      </div>
    </div>
  );
};
