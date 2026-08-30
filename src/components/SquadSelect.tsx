import React, { useState } from 'react';
import { CHARACTERS } from '../game/characters';
import { CharacterDef } from '../types/game';
import { ArrowLeft, Heart, Activity, Crosshair, Crown, Shield, Zap, Sparkles, ChevronRight, UserCheck } from 'lucide-react';
import { sound } from '../game/audio';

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

  const slots: { type: SlotType; label: string; roleHint: string; charId: string; icon: any; color: string }[] = [
    { type: 'leader', label: 'LÍDER', roleHint: 'MANUAL', charId: leaderId, icon: Crown, color: '#ff9d42' },
    { type: 'support1', label: 'APOYO 1', roleHint: 'IA TÁCTICA', charId: support1Id, icon: Shield, color: '#4dffc7' },
    { type: 'support2', label: 'APOYO 2', roleHint: 'IA TÁCTICA', charId: support2Id, icon: Zap, color: '#4dffc7' }
  ];

  return (
    <div className="w-full h-screen max-h-screen flex flex-col bg-[#0b0503] text-[#fdf3ec] select-none overflow-y-auto overscroll-contain">
      {/* Sticky Header Bar */}
      <header className="sticky top-0 z-40 bg-[#120805]/95 backdrop-blur-md border-b border-[#2d160c] px-3 sm:px-5 py-2 shadow-lg shrink-0">
        <div className="w-full max-w-6xl mx-auto flex items-center justify-between gap-2">
          <button
            onClick={() => {
              sound.playButtonClick();
              onBack();
            }}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-[#1f0e08] hover:bg-[#33170d] active:scale-95 border border-[#421f11] rounded-xl text-xs font-mono text-[#a3846f] hover:text-[#fdf3ec] transition-all cursor-pointer shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> <span>VOLVER</span>
          </button>

          <div className="text-center">
            <h1 className="text-sm sm:text-base font-black uppercase tracking-wider text-[#ffb454] flex items-center justify-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-[#ff9d42]" />
              DESPLIEGUE DE ESCUADRÓN
            </h1>
            <p className="text-[10px] font-mono text-[#a3846f]">
              Selecciona tu Líder y 2 Apoyos para la misión
            </p>
          </div>

          <button
            onClick={handleStartMission}
            className="flex items-center gap-1.5 px-4 py-1.5 bg-gradient-to-r from-[#ff8c2b] to-[#ff4e00] hover:from-[#ffa043] hover:to-[#ff6811] active:scale-95 text-black font-black font-mono text-xs tracking-wider rounded-xl shadow-lg shadow-[#ff7728]/30 transition-all cursor-pointer shrink-0"
          >
            <span>CONTINUAR</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Scrollable Body Content */}
      <main className="w-full max-w-6xl mx-auto p-3 sm:p-4 flex flex-col gap-3 pb-16 flex-1">
        {/* Active Squad Lineup */}
        <section className="bg-[#140a06] border border-[#2d160c] rounded-xl p-2.5 sm:p-3 shadow-md shrink-0">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[11px] font-mono font-bold text-[#ffb454] uppercase tracking-wider flex items-center gap-1">
              <UserCheck className="w-3.5 h-3.5 text-[#ff9d42]" />
              Formación Actual del Escuadrón
            </span>
            <span className="text-[10px] font-mono text-[#a3846f]">
              Toca una casilla para asignar al héroe seleccionado
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2">
            {slots.map((slot) => {
              const char = CHARACTERS.find(c => c.id === slot.charId)!;
              const isInspected = inspectId === char.id;
              const Icon = slot.icon;
              const isSlotLeader = slot.type === 'leader';

              return (
                <div
                  key={slot.type}
                  onClick={() => handleSlotClick(slot.type)}
                  className={`p-2 rounded-xl border-2 transition-all cursor-pointer flex flex-col gap-1.5 ${
                    isSlotLeader
                      ? 'bg-gradient-to-b from-[#24130a] to-[#1a0c06] border-[#ff9d42] shadow-[0_0_12px_rgba(255,157,66,0.15)]'
                      : 'bg-gradient-to-b from-[#18110c] to-[#120a06] border-[#382014] hover:border-[#4dffc7]/50'
                  } ${isInspected ? 'ring-2 ring-white/30' : ''}`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1">
                      <Icon className="w-3 h-3" style={{ color: slot.color }} />
                      <span className="text-[9px] sm:text-[11px] font-mono font-black tracking-wider uppercase" style={{ color: slot.color }}>
                        {slot.label}
                      </span>
                    </div>

                    <span className={`text-[8px] font-mono font-bold px-1.5 py-0.2 rounded ${
                      char.faction === 'human' ? 'bg-[#ff9d42]/20 text-[#ffb454]' : 'bg-[#4dffc7]/20 text-[#4dffc7]'
                    }`}>
                      {char.faction === 'human' ? 'HUM' : 'HAB'}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <div
                      className="w-7 h-7 sm:w-9 sm:h-9 rounded-lg flex items-center justify-center font-black text-xs sm:text-sm text-black shadow-md shrink-0 ring-1 ring-white/20"
                      style={{ backgroundColor: char.avatarColor }}
                    >
                      {char.name[0]}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="font-bold text-[11px] sm:text-xs truncate text-[#fdf3ec]">{char.name}</div>
                      <div className="text-[9px] font-mono text-[#a3846f] truncate">{char.role}</div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Hero Cards Grid vs Hero Inspector */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
          {/* Hero Cards Roster (Left 7 Cols) */}
          <section className="lg:col-span-7 flex flex-col gap-2">
            <div className="text-[11px] font-mono tracking-wider text-[#a3846f] uppercase flex items-center justify-between">
              <span className="font-bold text-[#fdf3ec]">Cartas de Héroe ({CHARACTERS.length})</span>
              <span className="text-[10px] text-[#ffb454]">Toca para ver / asignar</span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {CHARACTERS.map(char => {
                const isLeader = char.id === leaderId;
                const isSupport1 = char.id === support1Id;
                const isSupport2 = char.id === support2Id;
                const inSquad = isLeader || isSupport1 || isSupport2;
                const isInspected = char.id === inspectId;

                return (
                  <div
                    key={char.id}
                    onClick={() => handleCardClick(char.id)}
                    className={`relative p-2 rounded-xl border-2 transition-all cursor-pointer flex flex-col items-center text-center select-none ${
                      isInspected
                        ? 'bg-[#29170e] border-[#ff9d42] shadow-[0_0_15px_rgba(255,157,66,0.2)] scale-[1.01]'
                        : inSquad
                        ? 'bg-[#1a0e08] border-[#4a2b1b] hover:border-[#6e3e26]'
                        : 'bg-[#140a06] border-[#29140b] hover:border-[#4a2615] hover:bg-[#1a0d08]'
                    }`}
                  >
                    {/* Status Badge */}
                    {inSquad && (
                      <div className={`absolute top-1.5 right-1.5 px-1.5 py-0.2 rounded-full border text-[7.5px] font-mono font-black ${
                        isLeader
                          ? 'bg-[#ff9d42] text-black border-[#ff9d42]'
                          : 'bg-[#4dffc7]/20 border-[#4dffc7] text-[#4dffc7]'
                      }`}>
                        {isLeader ? '★ LÍDER' : isSupport1 ? 'AP. 1' : 'AP. 2'}
                      </div>
                    )}

                    {/* Character Avatar */}
                    <div
                      className="w-9 h-9 sm:w-11 sm:h-11 rounded-xl flex items-center justify-center font-black text-sm sm:text-base text-black shadow-md my-0.5 ring-1 ring-black/50"
                      style={{ backgroundColor: char.avatarColor }}
                    >
                      {char.name[0]}
                    </div>

                    <div className="font-bold text-[11px] sm:text-xs truncate w-full text-[#fdf3ec]">{char.name}</div>
                    <div className="text-[9px] font-mono text-[#a3846f] truncate w-full">{char.role}</div>

                    {/* Stats Quick Badges */}
                    <div className="flex items-center justify-center gap-1.5 mt-1 text-[8.5px] font-mono text-[#a3846f]">
                      <span className="text-[#ff4757] font-bold">♥ {char.baseHp}</span>
                      <span>•</span>
                      <span className="text-[#ffbe76] font-bold">⚔ {char.baseDamage}</span>
                    </div>

                    {/* Quick Assign Buttons */}
                    <div className="w-full grid grid-cols-3 gap-1 mt-1.5 pt-1.5 border-t border-[#2d180e]">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          assignToSlot(char.id, 'leader');
                        }}
                        title="Asignar como Líder"
                        className={`py-0.5 rounded text-[8px] font-mono font-bold transition-all cursor-pointer ${
                          isLeader
                            ? 'bg-[#ff9d42] text-black font-black'
                            : 'bg-[#24130a] hover:bg-[#ff9d42]/20 text-[#ffb454] border border-[#ff9d42]/40'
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
                        className={`py-0.5 rounded text-[8px] font-mono font-bold transition-all cursor-pointer ${
                          isSupport1
                            ? 'bg-[#4dffc7] text-black font-black'
                            : 'bg-[#24130a] hover:bg-[#4dffc7]/20 text-[#4dffc7] border border-[#4dffc7]/40'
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
                        className={`py-0.5 rounded text-[8px] font-mono font-bold transition-all cursor-pointer ${
                          isSupport2
                            ? 'bg-[#4dffc7] text-black font-black'
                            : 'bg-[#24130a] hover:bg-[#4dffc7]/20 text-[#4dffc7] border border-[#4dffc7]/40'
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
          <section className="lg:col-span-5 bg-[#140a06] border border-[#2d160c] rounded-xl p-3 flex flex-col justify-between gap-2 shadow-lg">
            <div>
              {/* Header */}
              <div className="flex items-start justify-between pb-2 border-b border-[#241209]">
                <div className="flex items-center gap-2.5">
                  <div
                    className="w-10 h-10 rounded-xl flex items-center justify-center font-black text-lg text-black shadow-lg ring-1 ring-white/10"
                    style={{ backgroundColor: inspectedChar.avatarColor }}
                  >
                    {inspectedChar.name[0]}
                  </div>
                  <div>
                    <h2 className="text-xs sm:text-sm font-bold text-[#fdf3ec]">{inspectedChar.name}</h2>
                    <div className="text-[10px] font-mono text-[#ffb454]">{inspectedChar.title}</div>
                  </div>
                </div>
                <span className={`text-[9px] font-mono font-bold px-1.5 py-0.5 rounded ${
                  inspectedChar.faction === 'human' ? 'bg-[#ff9d42]/20 text-[#ffb454]' : 'bg-[#4dffc7]/20 text-[#4dffc7]'
                }`}>
                  {inspectedChar.faction === 'human' ? 'HUMANO' : 'HABITANTE'}
                </span>
              </div>

              {/* Bio */}
              <p className="text-[10px] text-[#a3846f] my-1.5 leading-relaxed">
                {inspectedChar.bio}
              </p>

              {/* Core Stats */}
              <div className="grid grid-cols-3 gap-1.5 my-1.5 font-mono text-[10px]">
                <div className="bg-[#1f0f08] p-1.5 rounded-lg border border-[#381c10] text-center">
                  <div className="text-[8px] text-[#a3846f] flex items-center justify-center gap-1">
                    <Heart className="w-2.5 h-2.5 text-[#ff4757]" /> HP
                  </div>
                  <div className="font-black text-xs text-[#fdf3ec]">{inspectedChar.baseHp}</div>
                </div>
                <div className="bg-[#1f0f08] p-1.5 rounded-lg border border-[#381c10] text-center">
                  <div className="text-[8px] text-[#a3846f] flex items-center justify-center gap-1">
                    <Crosshair className="w-2.5 h-2.5 text-[#ffbe76]" /> DAÑO
                  </div>
                  <div className="font-black text-xs text-[#fdf3ec]">{inspectedChar.baseDamage}</div>
                </div>
                <div className="bg-[#1f0f08] p-1.5 rounded-lg border border-[#381c10] text-center">
                  <div className="text-[8px] text-[#a3846f] flex items-center justify-center gap-1">
                    <Activity className="w-2.5 h-2.5 text-[#4dffc7]" /> VEL
                  </div>
                  <div className="font-black text-xs text-[#fdf3ec]">{inspectedChar.baseSpeed}</div>
                </div>
              </div>

              {/* Ability Descriptions */}
              <div className="space-y-1.5 my-2">
                <div className="p-2 rounded-lg bg-[#1a0e08] border border-[#381c10]">
                  <div className="flex items-center justify-between text-[10px] font-mono font-bold text-[#ffbe76] mb-0.5">
                    <span>HABILIDAD: {inspectedChar.activeAbility.name}</span>
                    <span className="text-[8px] text-[#a3846f]">{inspectedChar.activeAbility.cooldown}s CD</span>
                  </div>
                  <div className="text-[9px] text-[#a3846f] leading-tight">{inspectedChar.activeAbility.description}</div>
                </div>

                <div className="p-2 rounded-lg bg-[#1a0e08] border border-[#ff9d42]/30">
                  <div className="flex items-center justify-between text-[10px] font-mono font-bold text-[#ff9d42] mb-0.5">
                    <span>ULTIMATE: {inspectedChar.ultimateAbility.name}</span>
                    <span className="text-[8px] text-[#4dffc7] font-bold">DEFINITIVA</span>
                  </div>
                  <div className="text-[9px] text-[#a3846f] leading-tight">{inspectedChar.ultimateAbility.description}</div>
                </div>

                <div className="p-1.5 rounded-lg bg-[#1a0e08] border border-[#381c10]">
                  <div className="text-[10px] font-mono font-bold text-[#4dffc7] mb-0.5">
                    PASIVA
                  </div>
                  <div className="text-[9px] text-[#a3846f] leading-tight">{inspectedChar.passiveDescription}</div>
                </div>
              </div>
            </div>

            {/* Direct Big Slot Buttons */}
            <div className="pt-2 border-t border-[#241209] flex flex-col gap-1.5">
              <div className="text-[9px] font-mono text-[#a3846f] uppercase text-center font-bold">
                Asignar a <span className="text-[#ffb454]">{inspectedChar.name}</span> al equipo:
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                <button
                  onClick={() => assignToSlot(inspectedChar.id, 'leader')}
                  className={`py-1.5 px-1 rounded-lg border font-mono text-[10px] font-black transition-all cursor-pointer flex items-center justify-center gap-1 shadow-md active:scale-95 ${
                    inspectedChar.id === leaderId
                      ? 'bg-[#ff9d42] text-black border-[#ff9d42]'
                      : 'bg-[#24130a] hover:bg-[#3d2012] border-[#ff9d42]/60 text-[#ffb454]'
                  }`}
                >
                  <Crown className="w-3 h-3" /> LÍDER
                </button>
                <button
                  onClick={() => assignToSlot(inspectedChar.id, 'support1')}
                  className={`py-1.5 px-1 rounded-lg border font-mono text-[10px] font-black transition-all cursor-pointer flex items-center justify-center gap-1 shadow-md active:scale-95 ${
                    inspectedChar.id === support1Id
                      ? 'bg-[#4dffc7] text-black border-[#4dffc7]'
                      : 'bg-[#181a13] hover:bg-[#202b1f] border-[#4dffc7]/60 text-[#4dffc7]'
                  }`}
                >
                  <Shield className="w-3 h-3" /> APOYO 1
                </button>
                <button
                  onClick={() => assignToSlot(inspectedChar.id, 'support2')}
                  className={`py-1.5 px-1 rounded-lg border font-mono text-[10px] font-black transition-all cursor-pointer flex items-center justify-center gap-1 shadow-md active:scale-95 ${
                    inspectedChar.id === support2Id
                      ? 'bg-[#4dffc7] text-black border-[#4dffc7]'
                      : 'bg-[#181a13] hover:bg-[#202b1f] border-[#4dffc7]/60 text-[#4dffc7]'
                  }`}
                >
                  <Zap className="w-3 h-3" /> APOYO 2
                </button>
              </div>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
};
