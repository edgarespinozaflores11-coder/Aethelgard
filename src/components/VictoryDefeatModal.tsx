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
}

export const VictoryDefeatModal: React.FC<VictoryDefeatModalProps> = ({
  isVictory,
  mission,
  stats,
  onRetry,
  onContinue
}) => {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-4 select-none">
      <div className={`w-full max-w-md bg-[#120a06] border rounded-3xl p-6 shadow-2xl text-center flex flex-col items-center ${
        isVictory ? 'border-[#4dffc7]/50 shadow-[#4dffc7]/10' : 'border-[#ff4757]/50 shadow-[#ff4757]/10'
      }`}>
        {/* Victory/Defeat Icon */}
        <div className={`w-16 h-16 rounded-2xl flex items-center justify-center mb-3 shadow-lg ${
          isVictory ? 'bg-[#4dffc7]/20 border border-[#4dffc7]' : 'bg-[#ff4757]/20 border border-[#ff4757]'
        }`}>
          {isVictory ? (
            <Trophy className="w-8 h-8 text-[#4dffc7]" />
          ) : (
            <Skull className="w-8 h-8 text-[#ff4757]" />
          )}
        </div>

        <h2 className={`text-2xl font-black uppercase tracking-wider mb-1 ${
          isVictory ? 'text-[#4dffc7]' : 'text-[#ff4757]'
        }`}>
          {isVictory ? '¡MISIÓN CUMPLIDA!' : 'ESCUADRÓN DERROTADO'}
        </h2>

        <p className="text-xs font-mono text-[#a3846f] mb-5">
          {mission.title}
        </p>

        {/* Rewards Earned (If victory) */}
        {isVictory && (
          <div className="w-full bg-[#1c0f08] border border-[#381f12] rounded-2xl p-3 mb-4 flex items-center justify-around font-mono text-xs">
            <div className="flex items-center gap-1.5 text-[#ffb454]">
              <Zap className="w-4 h-4 fill-[#ffb454]" />
              <span className="font-bold">+{mission.rewardCredits} CR</span>
            </div>
            <div className="w-px h-4 bg-[#381f12]" />
            <div className="flex items-center gap-1.5 text-[#4dffc7]">
              <Shield className="w-4 h-4 fill-[#4dffc7]" />
              <span className="font-bold">+{mission.rewardCores} NÚCLEOS</span>
            </div>
          </div>
        )}

        {/* Combat Stats Breakdown */}
        <div className="w-full bg-[#180d07] border border-[#2b170c] rounded-2xl p-4 mb-6 space-y-2 font-mono text-xs">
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
        <div className="w-full flex items-center gap-3">
          <button
            onClick={() => {
              sound.playButtonClick();
              onRetry();
            }}
            className="flex-1 py-3 bg-[#1c0f08] hover:bg-[#2b170c] border border-[#381f12] text-[#fdf3ec] font-mono text-xs font-bold rounded-xl flex items-center justify-center gap-2 transition-colors"
          >
            <RotateCcw className="w-4 h-4" /> REINTENTAR
          </button>

          <button
            onClick={() => {
              sound.playButtonClick();
              onContinue();
            }}
            className={`flex-1 py-3 font-bold font-mono text-xs tracking-wider rounded-xl shadow-lg flex items-center justify-center gap-2 transition-transform active:scale-95 ${
              isVictory
                ? 'bg-gradient-to-r from-[#4dffc7] to-[#2ed573] text-black shadow-[#4dffc7]/20'
                : 'bg-[#ff9d42] text-black'
            }`}
          >
            CONTINUAR <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
