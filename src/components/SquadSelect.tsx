import React, { useState } from 'react';
import { CHARACTERS } from '../game/characters';
import { CharacterDef } from '../types/game';
import { ArrowLeft, Heart, Activity, Crosshair, Crown, Shield, Zap, Sparkles, ChevronRight, UserCheck, Check, Layers } from 'lucide-react';
import { sound } from '../game/audio';
import { PixelCharacterAvatar } from '../game/PixelCharacterAvatar';

interface SquadSelectProps {
  onBack: () => void;
  onConfirmSquad: (selectedSquad: CharacterDef[]) => void;
}

type SlotType = 'leader' | 'support1' | 'support2';

export const SquadSelect: React.FC<SquadSelectProps> = ({ onBack, onConfirmSquad }) => {
  const [leaderId, setLeaderId] = useState<string>('scott');
  const [support1Id, setSupport1Id] = useState<string>('kaelen');
  const [support2Id, setSupport2Id] = useState<string>('valeria');

  const [inspectId, setInspectId] = useState<string>('scott');
  const [factionFilter, setFactionFilter] = useState<'all' | 'human' | 'native'>('all');

  const inspectedChar = CHARACTERS.find(c => c.id === inspectId) || CHARACTERS[0];

  // Assign a character directly to a specific slot with intelligent swapping
  const assignToSlot = (charId: string, targetSlot: SlotType) => {
    sound.playButtonClick();

    if (targetSlot === 'leader') {
      if (charId === leaderId) return;
      if (charId === support1Id) {
        setSupport1Id(leaderId);
        setLeaderId(charId);
      } else if (charId === support2Id) {
        setSupport2Id(leaderId);
        setLeaderId(charId);
      } else {
        setLeaderId(charId);
      }
    } else if (targetSlot === 'support1') {
      if (charId === support1Id) return;
      if (charId === leaderId) {
        setLeaderId(support1Id);
        setSupport1Id(charId);
      } else if (charId === support2Id) {
        setSupport2Id(support1Id);
        setSupport1Id(charId);
      } else {
        setSupport1Id(charId);
      }
    } else if (targetSlot === 'support2') {
      if (charId === support2Id) return;
      if (charId === leaderId) {
        setLeaderId(support2Id);
        setSupport2Id(charId);
      } else if (charId === support1Id) {
        setSupport1Id(support2Id);
        setSupport2Id(charId);
      } else {
        setSupport2Id(charId);
      }
    }
  };

  const handleCardClick = (charId: string) => {
    sound.playButtonClick();
    setInspectId(charId);
  };

  const handleSlotClick = (slotType: SlotType) => {
    sound.playButtonClick();
    assignToSlot(inspectId, slotType);
  };

  const handleStartMission = () => {
    sound.playButtonClick();
    const leader = CHARACTERS.find(c => c.id === leaderId)!;
    const s1 = CHARACTERS.find(c => c.id === support1Id)!;
    const s2 = CHARACTERS.find(c => c.id === support2Id)!;
    onConfirmSquad([leader, s1, s2]);
  };

  const filteredCharacters = CHARACTERS.filter(char => {
    if (factionFilter === 'human') return char.faction === 'human';
    if (factionFilter === 'native') return char.faction === 'native';
    return true;
  });

  const slots: { type: SlotType; label: string; roleHint: string; charId: string; icon: any; color: string }[] = [
    { type: 'leader', label: 'LÍDER SUPREMO', roleHint: 'CONTROL MANUAL', charId: leaderId, icon: Crown, color: '#ff9d42' },
    { type: 'support1', label: 'OFICIAL DE APOYO 1', roleHint: 'IA VANGUARDIA', charId: support1Id, icon: Shield, color: '#4dffc7' },
    { type: 'support2', label: 'OFICIAL DE APOYO 2', roleHint: 'IA RETAGUARDIA', charId: support2Id, icon: Zap, color: '#68d8d6' }
  ];

  return (
    <div className="w-full h-screen max-h-screen flex flex-col bg-[#0b0503] text-[#fdf3ec] select-none overflow-y-auto overscroll-contain">
      {/* Tactical Top Bar */}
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
              <Sparkles className="w-4 h-4 text-[#ff9d42]" />
              CENTRO DE DESPLIEGUE TÁCTICO
            </h1>
            <p className="text-[10px] font-mono text-[#a3846f] hidden sm:block">
              Asigna a tu Líder de combate y a 2 Oficiales de apoyo con IA
            </p>
          </div>

          <button
            onClick={handleStartMission}
            className="flex items-center gap-2 px-4 py-1.5 bg-gradient-to-r from-[#ff8c2b] to-[#ff4e00] hover:from-[#ffa043] hover:to-[#ff6811] active:scale-95 text-black font-black font-mono text-xs tracking-wider rounded-xl shadow-lg shadow-[#ff7728]/35 transition-all cursor-pointer shrink-0"
          >
            <span>DESPLEGAR</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Main Deployment Dock */}
      <main className="w-full max-w-6xl mx-auto p-3 sm:p-4 flex flex-col gap-3 pb-16 flex-1">
        {/* Squad Formation Holographic Podiums */}
        <section className="bg-gradient-to-b from-[#180e08] to-[#120a06] border-2 border-[#3d2416] rounded-2xl p-3 shadow-xl shrink-0">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-mono font-black text-[#ffb454] uppercase tracking-wider flex items-center gap-1.5">
              <UserCheck className="w-4 h-4 text-[#ff9d42]" />
              FORMACIÓN ACTIVA DEL ESCUADRÓN
            </span>
            <span className="text-[10px] font-mono text-[#a3846f]">
              Toca una cápsula para asignar al héroe inspeccionado
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
            {slots.map((slot) => {
              const char = CHARACTERS.find(c => c.id === slot.charId)!;
              const isInspected = inspectId === char.id;
              const Icon = slot.icon;
              const isSlotLeader = slot.type === 'leader';

              return (
                <div
                  key={slot.type}
                  onClick={() => handleSlotClick(slot.type)}
                  className={`relative p-2.5 rounded-xl border-2 transition-all cursor-pointer flex items-center gap-3 overflow-hidden shadow-md group ${
                    isSlotLeader
                      ? 'bg-gradient-to-r from-[#29170c] via-[#201007] to-[#1a0c06] border-[#ff9d42] shadow-[0_0_15px_rgba(255,157,66,0.18)]'
                      : 'bg-gradient-to-r from-[#181f1c] via-[#121714] to-[#0e1210] border-[#4dffc7]/50 hover:border-[#4dffc7] shadow-[0_0_15px_rgba(77,255,199,0.08)]'
                  } ${isInspected ? 'ring-2 ring-white/50' : ''}`}
                >
                  {/* Subtle Podium Lighting Glow */}
                  <div
                    className="absolute -right-4 -bottom-4 w-20 h-20 rounded-full blur-xl pointer-events-none opacity-20"
                    style={{ backgroundColor: slot.color }}
                  />

                  {/* Hero Animated Avatar on Hex Platform */}
                  <div className="relative w-12 h-12 rounded-xl bg-[#090403] border-2 border-[#382014] flex items-center justify-center shadow-lg shrink-0 overflow-hidden group-hover:scale-105 transition-transform">
                    <PixelCharacterAvatar charDef={char} size={44} animated={true} />
                    <div
                      className="absolute bottom-0 inset-x-0 h-1"
                      style={{ backgroundColor: slot.color }}
                    />
                  </div>

                  {/* Hero Information and Role */}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5">
                        <Icon className="w-3.5 h-3.5" style={{ color: slot.color }} />
                        <span className="text-[10px] font-mono font-black tracking-wider uppercase" style={{ color: slot.color }}>
                          {slot.label}
                        </span>
                      </div>
                      <span className="text-[8px] font-mono font-bold text-[#a3846f] px-1 py-0.2 rounded bg-black/40">
                        {slot.roleHint}
                      </span>
                    </div>

                    <div className="font-black text-xs sm:text-sm text-[#fdf3ec] truncate mt-0.5">
                      {char.name}
                    </div>
                    <div className="text-[9px] font-mono text-[#a3846f] truncate">
                      {char.title}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Hero Cards Grid vs Hero Inspector */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 flex-1">
          {/* Hero Cards Roster (Left 7 Cols) */}
          <section className="lg:col-span-7 flex flex-col gap-2">
            {/* Filter Tabs and Counter */}
            <div className="flex items-center justify-between gap-2 bg-[#140a06] border border-[#2d160c] p-1.5 rounded-xl">
              <div className="flex items-center gap-1 text-[11px] font-mono">
                <button
                  onClick={() => setFactionFilter('all')}
                  className={`px-2.5 py-1 rounded-lg font-bold transition-all cursor-pointer ${
                    factionFilter === 'all'
                      ? 'bg-[#ff9d42] text-black shadow-sm'
                      : 'text-[#a3846f] hover:text-[#fdf3ec]'
                  }`}
                >
                  TODOS ({CHARACTERS.length})
                </button>
                <button
                  onClick={() => setFactionFilter('human')}
                  className={`px-2.5 py-1 rounded-lg font-bold transition-all cursor-pointer ${
                    factionFilter === 'human'
                      ? 'bg-[#ff9d42] text-black shadow-sm'
                      : 'text-[#a3846f] hover:text-[#fdf3ec]'
                  }`}
                >
                  EXP. HUMANA
                </button>
                <button
                  onClick={() => setFactionFilter('native')}
                  className={`px-2.5 py-1 rounded-lg font-bold transition-all cursor-pointer ${
                    factionFilter === 'native'
                      ? 'bg-[#4dffc7] text-black shadow-sm'
                      : 'text-[#a3846f] hover:text-[#fdf3ec]'
                  }`}
                >
                  GUARDIANES
                </button>
              </div>

              <span className="text-[10px] font-mono text-[#ffb454] hidden sm:inline">
                Toca para inspeccionar y equipar
              </span>
            </div>

            {/* Grid of Character Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {filteredCharacters.map(char => {
                const isLeader = char.id === leaderId;
                const isSupport1 = char.id === support1Id;
                const isSupport2 = char.id === support2Id;
                const inSquad = isLeader || isSupport1 || isSupport2;
                const isInspected = char.id === inspectId;

                return (
                  <div
                    key={char.id}
                    onClick={() => handleCardClick(char.id)}
                    className={`relative p-2.5 rounded-2xl border-2 transition-all cursor-pointer flex flex-col items-center text-center select-none shadow-md ${
                      isInspected
                        ? 'bg-gradient-to-b from-[#2e190e] to-[#1c0f08] border-[#ff9d42] shadow-[0_0_20px_rgba(255,157,66,0.25)] scale-[1.02]'
                        : inSquad
                        ? 'bg-gradient-to-b from-[#1c120a] to-[#140b06] border-[#593420] hover:border-[#824b2c]'
                        : 'bg-[#120805] border-[#29170e] hover:border-[#4d2918] hover:bg-[#180c07]'
                    }`}
                  >
                    {/* Status Badge */}
                    {inSquad && (
                      <div className={`absolute top-2 right-2 px-1.5 py-0.5 rounded-full border text-[8px] font-mono font-black shadow-sm ${
                        isLeader
                          ? 'bg-[#ff9d42] text-black border-[#ff9d42]'
                          : 'bg-[#4dffc7] text-black border-[#4dffc7]'
                      }`}>
                        {isLeader ? '★ LÍDER' : isSupport1 ? 'AP. 1' : 'AP. 2'}
                      </div>
                    )}

                    {/* Character Avatar */}
                    <div className="w-12 h-12 rounded-xl bg-[#090403] border-2 border-[#382014] flex items-center justify-center shadow-lg my-1 overflow-hidden">
                      <PixelCharacterAvatar charDef={char} size={46} animated={isInspected} />
                    </div>

                    <div className="font-black text-xs text-[#fdf3ec] truncate w-full mt-0.5">
                      {char.name}
                    </div>
                    <div className="text-[9px] font-mono text-[#ffb454] truncate w-full">
                      {char.title}
                    </div>

                    {/* Stat Progress Bars */}
                    <div className="w-full mt-2 space-y-1 font-mono text-[8px]">
                      {/* HP Bar */}
                      <div className="flex items-center gap-1 text-[#a3846f]">
                        <Heart className="w-2.5 h-2.5 text-[#ff4757] shrink-0" />
                        <div className="flex-1 bg-black/60 rounded-full h-1.5 overflow-hidden">
                          <div
                            className="bg-[#ff4757] h-full rounded-full"
                            style={{ width: `${Math.min(100, (char.baseHp / 160) * 100)}%` }}
                          />
                        </div>
                        <span className="text-[#fdf3ec] font-bold w-5 text-right">{char.baseHp}</span>
                      </div>

                      {/* Damage Bar */}
                      <div className="flex items-center gap-1 text-[#a3846f]">
                        <Crosshair className="w-2.5 h-2.5 text-[#ffbe76] shrink-0" />
                        <div className="flex-1 bg-black/60 rounded-full h-1.5 overflow-hidden">
                          <div
                            className="bg-[#ffbe76] h-full rounded-full"
                            style={{ width: `${Math.min(100, (char.baseDamage / 35) * 100)}%` }}
                          />
                        </div>
                        <span className="text-[#fdf3ec] font-bold w-5 text-right">{char.baseDamage}</span>
                      </div>
                    </div>

                    {/* Quick Assign Buttons */}
                    <div className="w-full grid grid-cols-3 gap-1 mt-2.5 pt-2 border-t border-[#29170e]">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          assignToSlot(char.id, 'leader');
                        }}
                        title="Asignar como Líder"
                        className={`py-1 rounded-lg text-[8px] font-mono font-bold transition-all cursor-pointer ${
                          isLeader
                            ? 'bg-[#ff9d42] text-black font-black shadow-sm'
                            : 'bg-[#24130a] hover:bg-[#3d2012] text-[#ffb454] border border-[#ff9d42]/40'
                        }`}
                      >
                        LÍDER
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          assignToSlot(char.id, 'support1');
                        }}
                        title="Asignar como Apoyo 1"
                        className={`py-1 rounded-lg text-[8px] font-mono font-bold transition-all cursor-pointer ${
                          isSupport1
                            ? 'bg-[#4dffc7] text-black font-black shadow-sm'
                            : 'bg-[#181a13] hover:bg-[#202b1f] text-[#4dffc7] border border-[#4dffc7]/40'
                        }`}
                      >
                        AP. 1
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          assignToSlot(char.id, 'support2');
                        }}
                        title="Asignar como Apoyo 2"
                        className={`py-1 rounded-lg text-[8px] font-mono font-bold transition-all cursor-pointer ${
                          isSupport2
                            ? 'bg-[#4dffc7] text-black font-black shadow-sm'
                            : 'bg-[#181a13] hover:bg-[#202b1f] text-[#4dffc7] border border-[#4dffc7]/40'
                        }`}
                      >
                        AP. 2
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Character Detailed Inspector (Right 5 Cols) */}
          <section className="lg:col-span-5 bg-gradient-to-b from-[#180e08] to-[#120a06] border-2 border-[#3d2416] rounded-2xl p-3.5 flex flex-col justify-between gap-3 shadow-xl">
            <div>
              {/* Dossier Header */}
              <div className="flex items-start justify-between pb-2.5 border-b border-[#29170e]">
                <div className="flex items-center gap-3">
                  <div className="w-14 h-14 rounded-2xl bg-[#090403] border-2 border-[#ff9d42]/40 flex items-center justify-center shadow-lg overflow-hidden shrink-0">
                    <PixelCharacterAvatar charDef={inspectedChar} size={54} animated={true} />
                  </div>
                  <div>
                    <h2 className="text-sm sm:text-base font-black text-[#fdf3ec] leading-tight">
                      {inspectedChar.name}
                    </h2>
                    <div className="text-[11px] font-mono text-[#ffb454]">
                      {inspectedChar.title}
                    </div>
                    <div className="text-[9px] font-mono text-[#a3846f]">
                      Rol: {inspectedChar.role}
                    </div>
                  </div>
                </div>
                <span className={`text-[9px] font-mono font-black px-2 py-0.5 rounded-full border shadow-sm ${
                  inspectedChar.faction === 'human'
                    ? 'bg-[#ff9d42]/20 border-[#ff9d42] text-[#ffb454]'
                    : 'bg-[#4dffc7]/20 border-[#4dffc7] text-[#4dffc7]'
                }`}>
                  {inspectedChar.faction === 'human' ? 'HUMANO' : 'HABITANTE'}
                </span>
              </div>

              {/* Character Lore Quote */}
              <p className="text-[11px] text-[#c5a894] my-2 leading-relaxed italic bg-black/30 p-2 rounded-xl border border-[#2d180f]">
                "{inspectedChar.bio}"
              </p>

              {/* Core Attributes Matrix */}
              <div className="grid grid-cols-3 gap-2 my-2 font-mono text-[10px]">
                <div className="bg-[#1f0f08] p-2 rounded-xl border border-[#381c10] text-center">
                  <div className="text-[9px] text-[#a3846f] flex items-center justify-center gap-1 mb-0.5">
                    <Heart className="w-3 h-3 text-[#ff4757]" /> SALUD
                  </div>
                  <div className="font-black text-sm text-[#fdf3ec]">{inspectedChar.baseHp}</div>
                </div>
                <div className="bg-[#1f0f08] p-2 rounded-xl border border-[#381c10] text-center">
                  <div className="text-[9px] text-[#a3846f] flex items-center justify-center gap-1 mb-0.5">
                    <Crosshair className="w-3 h-3 text-[#ffbe76]" /> DAÑO
                  </div>
                  <div className="font-black text-sm text-[#fdf3ec]">{inspectedChar.baseDamage}</div>
                </div>
                <div className="bg-[#1f0f08] p-2 rounded-xl border border-[#381c10] text-center">
                  <div className="text-[9px] text-[#a3846f] flex items-center justify-center gap-1 mb-0.5">
                    <Activity className="w-3 h-3 text-[#4dffc7]" /> VELOCIDAD
                  </div>
                  <div className="font-black text-sm text-[#fdf3ec]">{inspectedChar.baseSpeed}</div>
                </div>
              </div>

              {/* Ability Breakdown Cards */}
              <div className="space-y-2 my-2">
                {/* Active Skill */}
                <div className="p-2.5 rounded-xl bg-[#1a0e08] border border-[#3d2416]">
                  <div className="flex items-center justify-between text-[11px] font-mono font-bold text-[#ffbe76] mb-1">
                    <span className="flex items-center gap-1.5">
                      <Zap className="w-3.5 h-3.5 text-[#ff9d42]" /> {inspectedChar.activeAbility.name}
                    </span>
                    <span className="text-[9px] text-[#a3846f] bg-black/40 px-1.5 py-0.5 rounded">
                      {inspectedChar.activeAbility.cooldown}s Enfriamiento
                    </span>
                  </div>
                  <div className="text-[10px] text-[#a3846f] leading-relaxed">
                    {inspectedChar.activeAbility.description}
                  </div>
                </div>

                {/* Ultimate Skill */}
                <div className="p-2.5 rounded-xl bg-gradient-to-r from-[#24130a] to-[#1a0e08] border-2 border-[#ff9d42]/40 shadow-sm">
                  <div className="flex items-center justify-between text-[11px] font-mono font-black text-[#ff9d42] mb-1">
                    <span className="flex items-center gap-1.5">
                      <Crown className="w-3.5 h-3.5 text-[#ffb454]" /> DEFINITIVA: {inspectedChar.ultimateAbility.name}
                    </span>
                    <span className="text-[8px] bg-[#ff9d42]/20 border border-[#ff9d42]/50 text-[#ffb454] px-1.5 py-0.5 rounded font-bold">
                      DEFINITIVA
                    </span>
                  </div>
                  <div className="text-[10px] text-[#c5a894] leading-relaxed">
                    {inspectedChar.ultimateAbility.description}
                  </div>
                </div>

                {/* Passive Synergy */}
                <div className="p-2 rounded-xl bg-[#140b07] border border-[#2d180f]">
                  <div className="text-[10px] font-mono font-bold text-[#4dffc7] mb-0.5 flex items-center gap-1.5">
                    <Sparkles className="w-3 h-3 text-[#4dffc7]" /> PASIVA DE ESCUADRÓN
                  </div>
                  <div className="text-[10px] text-[#a3846f] leading-tight">
                    {inspectedChar.passiveDescription}
                  </div>
                </div>
              </div>
            </div>

            {/* Direct High-Contrast Assignment Buttons */}
            <div className="pt-2 border-t border-[#29170e] flex flex-col gap-1.5">
              <div className="text-[9px] font-mono text-[#a3846f] uppercase text-center font-bold">
                Asignar a <span className="text-[#ffb454]">{inspectedChar.name}</span> al equipo activo:
              </div>
              <div className="grid grid-cols-3 gap-2">
                <button
                  onClick={() => assignToSlot(inspectedChar.id, 'leader')}
                  className={`py-2 px-1 rounded-xl border font-mono text-[10px] sm:text-xs font-black transition-all cursor-pointer flex items-center justify-center gap-1.5 shadow-md active:scale-95 ${
                    inspectedChar.id === leaderId
                      ? 'bg-[#ff9d42] text-black border-[#ff9d42] shadow-[0_0_12px_rgba(255,157,66,0.3)]'
                      : 'bg-[#24130a] hover:bg-[#3d2012] border-[#ff9d42]/60 text-[#ffb454]'
                  }`}
                >
                  <Crown className="w-3.5 h-3.5" /> LÍDER
                </button>
                <button
                  onClick={() => assignToSlot(inspectedChar.id, 'support1')}
                  className={`py-2 px-1 rounded-xl border font-mono text-[10px] sm:text-xs font-black transition-all cursor-pointer flex items-center justify-center gap-1.5 shadow-md active:scale-95 ${
                    inspectedChar.id === support1Id
                      ? 'bg-[#4dffc7] text-black border-[#4dffc7] shadow-[0_0_12px_rgba(77,255,199,0.3)]'
                      : 'bg-[#181a13] hover:bg-[#202b1f] border-[#4dffc7]/60 text-[#4dffc7]'
                  }`}
                >
                  <Shield className="w-3.5 h-3.5" /> APOYO 1
                </button>
                <button
                  onClick={() => assignToSlot(inspectedChar.id, 'support2')}
                  className={`py-2 px-1 rounded-xl border font-mono text-[10px] sm:text-xs font-black transition-all cursor-pointer flex items-center justify-center gap-1.5 shadow-md active:scale-95 ${
                    inspectedChar.id === support2Id
                      ? 'bg-[#4dffc7] text-black border-[#4dffc7] shadow-[0_0_12px_rgba(77,255,199,0.3)]'
                      : 'bg-[#181a13] hover:bg-[#202b1f] border-[#4dffc7]/60 text-[#4dffc7]'
                  }`}
                >
                  <Zap className="w-3.5 h-3.5" /> APOYO 2
                </button>
              </div>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
};
