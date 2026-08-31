import React from 'react';
import { CombatStats, MissionDef } from '../types/game';
import { Trophy, Skull, RotateCcw, ArrowRight, Zap, Shield, Sparkles } from 'lucide-react';
import { sound } from '../game/audio';

interface VictoryDefeatModalProps {
  isVictory: boolean;
  mission: MissionDef;
  stats: CombatStats;
  onRetry: () => void;
  onContinue: () => void;
  nextMissionTitle?: string;
}

export const VictoryDefeatModal: React.FC<VictoryDefeatModalProps> = ({
  isVictory,
  mission,
  stats,
  onRetry,
  onContinue,
  nextMissionTitle
}) => {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 select-none animate-in fade-in duration-200">
      <div className={`w-full max-w-[350px] bg-[#120a06] border rounded-2xl p-4.5 shadow-2xl text-center flex flex-col items-center ${
        isVictory ? 'border-[#4dffc7]/40 shadow-[#4dffc7]/10' : 'border-[#ff4757]/40 shadow-[#ff4757]/10'
      }`}>
        {/* Victory/Defeat Icon */}
        <div className={`w-11 h-11 rounded-xl flex items-center justify-center mb-2 shadow-md ${
          isVictory ? 'bg-[#4dffc7]/15 border border-[#4dffc7]/60' : 'bg-[#ff4757]/15 border border-[#ff4757]/60'
        }`}>
          {isVictory ? (
            <Trophy className="w-5 h-5 text-[#4dffc7]" />
          ) : (
            <Skull className="w-5 h-5 text-[#ff4757]" />
          )}
        </div>

        <h2 className={`text-lg font-black uppercase tracking-wider mb-0.5 ${
          isVictory ? 'text-[#4dffc7]' : 'text-[#ff4757]'
        }`}>
          {isVictory ? '¡MISIÓN CUMPLIDA!' : 'ESCUADRÓN DERROTADO'}
        </h2>

        <p className="text-[11px] font-mono text-[#a3846f] mb-3 line-clamp-1">
          {mission.title}
        </p>

        {/* Rewards Earned (If victory) */}
        {isVictory && (
          <div className="w-full bg-[#1c0f08] border border-[#381f12] rounded-xl py-2 px-3 mb-2.5 flex items-center justify-around font-mono text-[11px]">
            <div className="flex items-center gap-1.5 text-[#ffb454]">
              <Zap className="w-3.5 h-3.5 fill-[#ffb454]" />
              <span className="font-bold">+{mission.rewardCredits} CR</span>
            </div>
            <div className="w-px h-3.5 bg-[#381f12]" />
            <div className="flex items-center gap-1.5 text-[#4dffc7]">
              <Shield className="w-3.5 h-3.5 fill-[#4dffc7]" />
              <span className="font-bold">+{mission.rewardCores} NÚCLEOS</span>
            </div>
          </div>
        )}

        {/* Next Mission Unlocked Notification */}
        {isVictory && nextMissionTitle && (
          <div className="w-full bg-[#142319] border border-[#2ed573]/40 rounded-xl p-2 mb-3 text-[10px] font-mono text-[#2ed573] flex items-center justify-center gap-1.5 shadow-sm animate-pulse">
            <span>🔓</span>
            <span className="font-bold">¡SIGUIENTE SECTOR DESBLOQUEADO!</span>
          </div>
        )}

        {/* Combat Stats Breakdown */}
        <div className="w-full bg-[#180d07] border border-[#2b170c] rounded-xl p-3 mb-4 space-y-1.5 font-mono text-[11px]">
          <div className="flex items-center justify-between text-[#a3846f]">
            <span>Enemigos Eliminados:</span>
            <span className="font-bold text-[#fdf3ec]">{stats.enemiesKilled}</span>
          </div>
          <div className="flex items-center justify-between text-[#a3846f]">
            <span>Combos de Sinergia:</span>
            <span className="font-bold text-[#4dffc7] flex items-center gap-1">
              <Sparkles className="w-3 h-3" /> {stats.combosTriggered}
            </span>
          </div>
          <div className="flex items-center justify-between text-[#a3846f]">
            <span>Daño Infligido:</span>
            <span className="font-bold text-[#ffb454]">{Math.round(stats.damageDealt)}</span>
          </div>
          <div className="flex items-center justify-between text-[#a3846f]">
            <span>Tiempo de Combate:</span>
            <span className="font-bold text-[#fdf3ec]">{Math.round(stats.timeSurvivedSeconds)}s</span>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="w-full flex items-center gap-2.5">
          <button
            onClick={() => {
              sound.playButtonClick();
              onRetry();
            }}
            className="flex-1 py-2.5 bg-[#1c0f08] hover:bg-[#2b170c] border border-[#381f12] text-[#fdf3ec] font-mono text-xs font-bold rounded-xl flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" /> REINTENTAR
          </button>

          <button
            onClick={() => {
              sound.playButtonClick();
              onContinue();
            }}
            className={`flex-1 py-2.5 font-bold font-mono text-xs tracking-wider rounded-xl shadow-md flex items-center justify-center gap-1.5 transition-transform active:scale-95 cursor-pointer ${
              isVictory
                ? 'bg-gradient-to-r from-[#4dffc7] to-[#2ed573] text-black shadow-[#4dffc7]/20'
                : 'bg-[#ff9d42] text-black'
            }`}
          >
            CONTINUAR <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
