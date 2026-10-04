import React, { useState } from 'react';
import { X, BookOpen, Sparkles, Shield, Cpu, Flame, Zap, Layers } from 'lucide-react';
import { sound } from '../game/audio';

interface CodexModalProps {
  onClose: () => void;
}

export const CodexModal: React.FC<CodexModalProps> = ({ onClose }) => {
  const [activeTab, setActiveTab] = useState<'lore' | 'synergies' | 'enemies'>('synergies');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-2 sm:p-4 select-none animate-in fade-in duration-200">
      <div className="w-full max-w-4xl max-h-[96vh] flex flex-col bg-gradient-to-b from-[#180e08] to-[#0e0704] border-2 border-[#3d2416] rounded-2xl sm:rounded-3xl overflow-hidden shadow-[0_0_50px_rgba(0,0,0,0.9)]">
        {/* Header */}
        <div className="flex items-center justify-between p-3 sm:p-5 border-b border-[#29170e]">
          <div className="flex items-center gap-2.5 sm:gap-3">
            <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl sm:rounded-2xl bg-[#4dffc7]/10 border border-[#4dffc7]/30 flex items-center justify-center shrink-0">
              <BookOpen className="w-4 h-4 sm:w-5 sm:h-5 text-[#4dffc7]" />
            </div>
            <div>
              <h2 className="text-sm sm:text-lg font-bold uppercase tracking-wider">Códice de Aethelgard</h2>
              <p className="text-[10px] sm:text-xs font-mono text-[#a3846f] hidden sm:block">Manual de combate, sinergias bio-tecnológicas e historia</p>
            </div>
          </div>

          <button
            onClick={() => {
              sound.playButtonClick();
              onClose();
            }}
            className="p-1.5 sm:p-2 rounded-xl bg-[#24140d] hover:bg-[#331c11] border border-[#3d2416] text-[#a3846f] hover:text-[#fdf3ec] transition-colors"
          >
            <X className="w-4 h-4 sm:w-5 sm:h-5" />
          </button>
        </div>

        {/* Tab Selector */}
        <div className="flex items-center gap-1.5 sm:gap-2 px-3 sm:px-6 pt-2.5 pb-2 border-b border-[#24140d] overflow-x-auto">
          {[
            { id: 'synergies', label: 'SINERGIAS' },
            { id: 'lore', label: 'HISTORIA' },
            { id: 'enemies', label: 'AMENAZAS' }
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => {
                sound.playButtonClick();
                setActiveTab(tab.id as any);
              }}
              className={`px-3 py-1 sm:py-1.5 rounded-lg sm:rounded-xl font-mono text-[11px] sm:text-xs tracking-wide transition-all shrink-0 cursor-pointer ${
                activeTab === tab.id
                  ? 'bg-[#4dffc7] text-black font-bold shadow-md'
                  : 'bg-[#1c0f08] text-[#a3846f] hover:text-[#fdf3ec] border border-[#311b10]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Tab Contents */}
        <div className="flex-1 overflow-y-auto p-3 sm:p-6 space-y-4">
          {activeTab === 'synergies' && (
            <div className="space-y-4">
              <div className="p-4 rounded-2xl bg-[#1a0f09] border border-[#5ce1e6]/40">
                <div className="flex items-center gap-2 font-bold text-sm text-[#5ce1e6] mb-1">
                  <Sparkles className="w-4 h-4" /> 1. Refracción Prismática (Cristal + Plasma/Balas)
                </div>
                <p className="text-xs text-[#a3846f] leading-relaxed">
                  Cuando un disparo humano (Capitán Scott, Valeria o Echo-7) atraviesa un <strong className="text-[#fdf3ec]">Muro de Cristal de Gorath</strong> o una <strong className="text-[#fdf3ec]">Barrera Holo de Valeria</strong>, el proyectil se refracta y divide en 3 rayos de energía concentrada con un multiplicador de daño x2.2.
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-[#1a0f09] border border-[#ff6b6b]/40">
                <div className="flex items-center gap-2 font-bold text-sm text-[#ff6b6b] mb-1">
                  <Flame className="w-4 h-4" /> 2. Ignición de Savia (Zarzas/Esporas + Fuego/Plasma)
                </div>
                <p className="text-xs text-[#a3846f] leading-relaxed">
                  Cuando los enemigos son atrapados por las <strong className="text-[#fdf3ec]">Zarzas de Kaelen</strong> o cubiertos de esporas y reciben daño de plasma o explosivos, las raíces vivas se inflaman desatando una explosión de ácido flamígero en área (x2.5 daño).
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-[#1a0f09] border border-[#48dbfb]/40">
                <div className="flex items-center gap-2 font-bold text-sm text-[#48dbfb] mb-1">
                  <Zap className="w-4 h-4" /> 3. Bio-Electrólisis (Savia de Nari + Balas/Láser)
                </div>
                <p className="text-xs text-[#a3846f] leading-relaxed">
                  La <strong className="text-[#fdf3ec]">Poza de Savia de Nari</strong> cura a los aliados pero también empapa a los enemigos que osan cruzarla. Los disparos sobre enemigos empapados conducen arcos voltaicos que saltan a otros objetivos cercanos.
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-[#1a0f09] border border-[#e056fd]/40">
                <div className="flex items-center gap-2 font-bold text-sm text-[#e056fd] mb-1">
                  <Cpu className="w-4 h-4" /> 4. Piratería Crítica (Dron de Echo-7 + Enraizamiento)
                </div>
                <p className="text-xs text-[#a3846f] leading-relaxed">
                  Un enemigo inmovilizado por raíces que además es escaneado por el <strong className="text-[#fdf3ec]">Microdron de Echo-7</strong> sufre un cortocircuito crítico de sus implantes mecánicos, recibiendo x3.0 de daño total de todo el escuadrón.
                </p>
              </div>
            </div>
          )}

          {activeTab === 'lore' && (
            <div className="space-y-4 text-xs text-[#a3846f] leading-relaxed">
              <div className="p-4 rounded-2xl bg-[#1a0f09] border border-[#381f12]">
                <h3 className="font-bold text-sm text-[#ffb454] mb-2">La Llegada de la Expedición Humana</h3>
                <p>
                  Tras décadas de viaje estelar, la nave expedicionaria humana "Prometeo" detectó señales de socorro emitidas desde Aethelgard, un planeta cubierto de flora viva hiper-resonante. Al descender, descubrieron una civilización ancestral asediada por seres biológicos corrompidos con tecnología invasora.
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-[#1a0f09] border border-[#381f12]">
                <h3 className="font-bold text-sm text-[#4dffc7] mb-2">Los Habitantes Nativos de Aethelgard</h3>
                <p>
                  Los nativos no emplean metales ni cables; canalizan directamente la savia luminosa del planeta, moldeando cristales primordiales, espinas teledirigidas y tormentas de esporas. La unión con el armamento balístico y cuántico humano dio origen al "Protocolo Sinergia".
                </p>
              </div>
            </div>
          )}

          {activeTab === 'enemies' && (
            <div className="space-y-3 text-xs text-[#a3846f]">
              <div className="p-3 rounded-xl bg-[#1a0f09] border border-[#ff4757]/30 flex items-start gap-3">
                <div className="w-8 h-8 rounded-lg bg-[#ff4757]/20 flex items-center justify-center text-[#ff4757] font-bold shrink-0">
                  DR
                </div>
                <div>
                  <div className="font-bold text-sm text-[#ff4757]">Drones Biónicos de Enjambre</div>
                  <div>Rápidos, se abalanzan en grupo para detonar o morder objetivos. Vulnerables al fuego continuo y PEM.</div>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-[#1a0f09] border border-[#ff4757]/30 flex items-start gap-3">
                <div className="w-8 h-8 rounded-lg bg-[#ff4757]/20 flex items-center justify-center text-[#ff4757] font-bold shrink-0">
                  SO
                </div>
                <div>
                  <div className="font-bold text-sm text-[#ff4757]">Soldados de Infantería Biónica</div>
                  <div>Equipados con fusiles de plasma pesados y armaduras de choque. Disparan a media distancia.</div>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-[#1a0f09] border border-[#ff4757]/30 flex items-start gap-3">
                <div className="w-8 h-8 rounded-lg bg-[#ff4757]/20 flex items-center justify-center text-[#ff4757] font-bold shrink-0">
                  BE
                </div>
                <div>
                  <div className="font-bold text-sm text-[#ff4757]">Ciber-Behemoth MK-X (Gran Coloso)</div>
                  <div>El comandante mecánico supremo. Portador de escudos rotatorios autónomos, salvas de misiles y cañones de antimateria. Requiere sinergias constantes para abatir su blindaje.</div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
