import React from 'react';
import { CombatStats, MissionDef } from '../types/game';
import { Trophy, Skull, RotateCcw, ArrowRight, Zap, Shield, Sparkles, Award, Target, Timer, Crosshair } from 'lucide-react';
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
  // Calculate performance rank
  const calculateRank = () => {
    if (!isVictory) return { rank: 'F', title: 'OPERACIÓN FALLIDA', color: '#ff4757', desc: 'Retirada estratégica requerida' };
    const score = stats.enemiesKilled * 100 + stats.combosTriggered * 250 + Math.round(stats.damageDealt * 0.1);
    if (score >= 2500 || (stats.combosTriggered >= 4 && stats.enemiesKilled >= 15)) {
      return { rank: 'S', title: 'DESPLIEGUE LEGENDARIO', color: '#ffb454', desc: 'Dominio táctico absoluto del sector' };
    }
    if (score >= 1200 || stats.enemiesKilled >= 8) {
      return { rank: 'A', title: 'OPERACIÓN IMPECABLE', color: '#4dffc7', desc: 'Objetivos cumplidos con alta precisión' };
    }
    return { rank: 'B', title: 'SECTOR ASEGURADO', color: '#68d8d6', desc: 'Misión concluida con éxito táctico' };
  };

  const rankInfo = calculateRank();

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}m ${secs < 10 ? '0' : ''}${secs}s`;
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-3 sm:p-5 select-none animate-in fade-in duration-200">
      {/* Outer Tactical Holo-Terminal */}
      <div className={`relative w-full max-w-[480px] max-h-[92vh] overflow-y-auto bg-[#100805] border-2 rounded-3xl p-4 sm:p-6 shadow-[0_0_50px_rgba(0,0,0,0.95)] flex flex-col items-center ${
        isVictory
          ? 'border-[#4dffc7]/50 shadow-[#4dffc7]/10'
          : 'border-[#ff4757]/50 shadow-[#ff4757]/10'
      }`}>
        {/* Holographic Corner Chamfers / Screws */}
        <div className="absolute top-2 left-3 text-[9px] font-mono tracking-widest text-[#a3846f]/60 uppercase">
          REPORTE TÁCTICO // {isVictory ? 'SEC_SECURED' : 'CRITICAL_ALERT'}
        </div>
        <div className="absolute top-2 right-3 flex items-center gap-1.5">
          <span className={`w-2 h-2 rounded-full ${isVictory ? 'bg-[#4dffc7] animate-pulse' : 'bg-[#ff4757] animate-ping'}`} />
          <span className="text-[9px] font-mono tracking-wider text-[#a3846f]/80 uppercase">
            {isVictory ? 'ÉXITO' : 'FALLO'}
          </span>
        </div>

        {/* Top Header Crest with Rank Badge */}
        <div className="mt-3 flex items-center gap-3 w-full pb-3 border-b border-[#29170e]">
          {/* Main Icon */}
          <div className={`w-14 h-14 rounded-2xl flex items-center justify-center shrink-0 shadow-lg border-2 ${
            isVictory
              ? 'bg-gradient-to-b from-[#1a382d] to-[#0c1f17] border-[#4dffc7] shadow-[#4dffc7]/20 text-[#4dffc7]'
              : 'bg-gradient-to-b from-[#3a1416] to-[#1c0809] border-[#ff4757] shadow-[#ff4757]/20 text-[#ff4757]'
          }`}>
            {isVictory ? (
              <Trophy className="w-7 h-7 drop-shadow-[0_0_8px_rgba(77,255,199,0.6)]" />
            ) : (
              <Skull className="w-7 h-7 drop-shadow-[0_0_8px_rgba(255,71,87,0.6)]" />
            )}
          </div>

          {/* Title and Subtitle */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <h2 className={`text-lg sm:text-xl font-black uppercase tracking-wider leading-tight ${
                isVictory ? 'text-[#4dffc7]' : 'text-[#ff4757]'
              }`}>
                {isVictory ? '¡Misión Cumplida!' : 'Escuadrón Derrotado'}
              </h2>
            </div>
            <p className="text-xs font-mono text-[#ffb454] truncate">
              {mission.title}
            </p>
            <div className="text-[10px] font-mono text-[#a3846f] mt-0.5">
              {rankInfo.desc}
            </div>
          </div>

          {/* Rank Badge */}
          <div className="flex flex-col items-center justify-center px-3 py-1.5 rounded-xl bg-[#1c0f08] border border-[#381f12] shadow-inner shrink-0">
            <span className="text-[8px] font-mono text-[#a3846f] uppercase tracking-wider font-bold">RANGO</span>
            <span
              className="text-2xl font-black font-mono leading-none drop-shadow-md"
              style={{ color: rankInfo.color }}
            >
              {rankInfo.rank}
            </span>
          </div>
        </div>

        {/* Victory Rewards Vault */}
        {isVictory && (
          <div className="w-full my-3 p-3 rounded-2xl bg-gradient-to-r from-[#1c120a] via-[#24170d] to-[#1c120a] border border-[#422513] shadow-md flex flex-col gap-2">
            <div className="text-[10px] font-mono font-bold tracking-wider text-[#ffb454] uppercase flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <Award className="w-3.5 h-3.5 text-[#ff9d42]" /> Botín y Recursos Asegurados
              </span>
              <span className="text-[9px] text-[#4dffc7]">BONO DE CONQUISTA</span>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="flex items-center gap-2.5 p-2 bg-[#120a06] border border-[#ff9d42]/30 rounded-xl">
                <div className="w-8 h-8 rounded-lg bg-[#ff9d42]/20 border border-[#ff9d42]/40 flex items-center justify-center shrink-0">
                  <Zap className="w-4 h-4 fill-[#ffb454] text-[#ffb454]" />
                </div>
                <div>
                  <div className="text-[9px] font-mono text-[#a3846f]">CRÉDITOS</div>
                  <div className="text-sm font-black font-mono text-[#ffb454] tabular-nums">+{mission.rewardCredits} CR</div>
                </div>
              </div>

              <div className="flex items-center gap-2.5 p-2 bg-[#120a06] border border-[#4dffc7]/30 rounded-xl">
                <div className="w-8 h-8 rounded-lg bg-[#4dffc7]/20 border border-[#4dffc7]/40 flex items-center justify-center shrink-0">
                  <Shield className="w-4 h-4 fill-[#4dffc7] text-[#4dffc7]" />
                </div>
                <div>
                  <div className="text-[9px] font-mono text-[#a3846f]">NÚCLEOS DE PODER</div>
                  <div className="text-sm font-black font-mono text-[#4dffc7] tabular-nums">+{mission.rewardCores} NÚC</div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Defeat Tactical Advisory */}
        {!isVictory && (
          <div className="w-full my-3 p-3 rounded-2xl bg-[#1f0b0d] border border-[#ff4757]/30 shadow-md">
            <div className="text-[10px] font-mono font-bold tracking-wider text-[#ff4757] uppercase flex items-center gap-1.5 mb-1">
              <span>⚠️ CONSEJO DE SUPERVIVENCIA</span>
            </div>
            <p className="text-xs text-[#d39c9f] leading-relaxed">
              Recuerda activar el Dash táctico para esquivar disparos y posicionar a tus aliados cerca para desatar combos de sinergia bio-tecnológica.
            </p>
          </div>
        )}

        {/* Unlocked Sector Announcement */}
        {isVictory && nextMissionTitle && (
          <div className="w-full mb-3 p-2.5 rounded-xl bg-gradient-to-r from-[#11241a] to-[#153123] border border-[#2ed573]/50 flex items-center justify-between text-xs font-mono shadow-sm">
            <div className="flex items-center gap-2 text-[#2ed573] font-bold">
              <span className="text-sm">🔓</span>
              <span>¡NUEVO SECTOR DESBLOQUEADO!</span>
            </div>
            <span className="text-[10px] text-[#4dffc7] underline font-semibold truncate max-w-[150px]">
              {nextMissionTitle}
            </span>
          </div>
        )}

        {/* Detailed Combat Telemetry Grid */}
        <div className="w-full mb-4">
          <div className="text-[10px] font-mono tracking-wider text-[#a3846f] uppercase mb-1.5 flex items-center justify-between">
            <span>Telemetría de Combate</span>
            <span className="text-[9px] text-[#ffb454]">REGISTRO EN VIVO</span>
          </div>

          <div className="grid grid-cols-2 gap-2 font-mono">
            {/* Stat 1: Enemies Killed */}
            <div className="p-2.5 rounded-xl bg-[#160c07] border border-[#2d180f] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Target className="w-4 h-4 text-[#ff7728]" />
                <span className="text-[10px] text-[#a3846f]">Bajas Enemigas:</span>
              </div>
              <span className="text-xs sm:text-sm font-bold text-[#fdf3ec] tabular-nums">
                {stats.enemiesKilled}
              </span>
            </div>

            {/* Stat 2: Combos Triggered */}
            <div className="p-2.5 rounded-xl bg-[#160c07] border border-[#2d180f] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#4dffc7]" />
                <span className="text-[10px] text-[#a3846f]">Combos Sinergia:</span>
              </div>
              <span className="text-xs sm:text-sm font-bold text-[#4dffc7] tabular-nums">
                {stats.combosTriggered}
              </span>
            </div>

            {/* Stat 3: Damage Dealt */}
            <div className="p-2.5 rounded-xl bg-[#160c07] border border-[#2d180f] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Crosshair className="w-4 h-4 text-[#ffb454]" />
                <span className="text-[10px] text-[#a3846f]">Daño Infligido:</span>
              </div>
              <span className="text-xs sm:text-sm font-bold text-[#ffb454] tabular-nums">
                {Math.round(stats.damageDealt)}
              </span>
            </div>

            {/* Stat 4: Time Survived */}
            <div className="p-2.5 rounded-xl bg-[#160c07] border border-[#2d180f] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Timer className="w-4 h-4 text-[#fdf3ec]" />
                <span className="text-[10px] text-[#a3846f]">Tiempo:</span>
              </div>
              <span className="text-xs sm:text-sm font-bold text-[#fdf3ec] tabular-nums">
                {formatTime(stats.timeSurvivedSeconds)}
              </span>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="w-full flex items-center gap-2.5 pt-2 border-t border-[#29170e]">
          <button
            onClick={() => {
              sound.playButtonClick();
              onRetry();
            }}
            className="flex-1 py-2.5 px-3 bg-[#1c0f08] hover:bg-[#2b170c] active:scale-95 border border-[#3d2416] hover:border-[#ff9d42]/50 text-[#fdf3ec] font-mono text-xs font-bold rounded-xl flex items-center justify-center gap-2 transition-all cursor-pointer shadow-md"
          >
            <RotateCcw className="w-3.5 h-3.5 text-[#ff9d42]" />
            <span>REINTENTAR</span>
          </button>

          <button
            onClick={() => {
              sound.playButtonClick();
              onContinue();
            }}
            className={`flex-1 py-2.5 px-3 font-bold font-mono text-xs tracking-wider rounded-xl shadow-lg flex items-center justify-center gap-2 transition-all active:scale-95 cursor-pointer ${
              isVictory
                ? 'bg-gradient-to-r from-[#4dffc7] to-[#2ed573] hover:from-[#62ffd0] hover:to-[#38e881] text-black shadow-[#4dffc7]/25'
                : 'bg-gradient-to-r from-[#ff8c2b] to-[#ff4e00] hover:from-[#ffa043] hover:to-[#ff6811] text-black shadow-[#ff7728]/25'
            }`}
          >
            <span>CONTINUAR</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
