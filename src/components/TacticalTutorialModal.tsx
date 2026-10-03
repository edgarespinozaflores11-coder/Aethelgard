import React, { useState } from 'react';
import { Target, Shield, Zap, Users, Flame, Sparkles, X, BookOpen, AlertCircle, CheckCircle, Wrench, Cpu, Bomb, Activity } from 'lucide-react';
import { sound } from '../game/audio';

interface TacticalTutorialModalProps {
  onClose: () => void;
  initialTab?: 'orders' | 'synergies' | 'defenses';
  isFirstTimeEntry?: boolean;
}

export const TacticalTutorialModal: React.FC<TacticalTutorialModalProps> = ({
  onClose,
  initialTab = 'orders',
  isFirstTimeEntry = false
}) => {
  const [activeTab, setActiveTab] = useState<'orders' | 'synergies' | 'defenses'>(initialTab);

  return (
    <div 
      className="fixed inset-0 bg-black/85 backdrop-blur-md flex items-center justify-center p-2 sm:p-4 z-[100] select-none animate-in fade-in duration-200 pointer-events-auto"
      onClick={(e) => {
        // Prevent background click from firing game inputs
        e.stopPropagation();
      }}
      onPointerDown={(e) => e.stopPropagation()}
      onTouchStart={(e) => e.stopPropagation()}
    >
      <div 
        className="w-full max-w-xl bg-gradient-to-b from-[#1c0f08] via-[#140a05] to-[#0d0603] border-2 border-[#ff7728] rounded-2xl shadow-[0_0_50px_rgba(255,119,40,0.4)] flex flex-col max-h-[88vh] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        
        {/* Header */}
        <div className="p-3 sm:p-3.5 border-b border-[#381f12] flex items-center justify-between bg-[#24130a]/90">
          <div className="flex items-center gap-2 sm:gap-2.5">
            <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-[#ff7728]/20 border border-[#ff7728] flex items-center justify-center text-[#ff9d42] shrink-0">
              <BookOpen className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-xs sm:text-sm font-black font-mono tracking-wider text-[#ffb454] uppercase">
                {isFirstTimeEntry ? '★ BRIEFING TÁCTICO: APRENDE A JUGAR' : 'GUÍA TÁCTICA: COMANDOS & SINERGIAS'}
              </h2>
              <p className="text-[9px] sm:text-[11px] text-[#a3846f]">
                Coordina tu escuadrón, enfoca objetivos y desata reacciones elementales.
              </p>
            </div>
          </div>

          <button
            onClick={() => {
              sound.playButtonClick();
              onClose();
            }}
            className="p-1 rounded-lg bg-[#1a0c06] hover:bg-[#33160a] text-[#a3846f] hover:text-[#fdf3ec] border border-[#381f12] transition-colors cursor-pointer"
            title="Cerrar Guía"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="flex border-b border-[#381f12] bg-[#170c06]">
          <button
            onClick={() => {
              sound.playButtonClick();
              setActiveTab('orders');
            }}
            className={`flex-1 py-2 text-center font-mono text-[9px] sm:text-xs font-bold transition-colors flex items-center justify-center gap-1 cursor-pointer border-r border-[#381f12] ${
              activeTab === 'orders'
                ? 'bg-[#29150b] text-[#ff9d42] border-b-2 border-b-[#ff9d42]'
                : 'text-[#8a6b57] hover:text-[#fdf3ec]'
            }`}
          >
            <Target className="w-3.5 h-3.5" />
            <span>ÓRDENES [1, 2, 3]</span>
          </button>

          <button
            onClick={() => {
              sound.playButtonClick();
              setActiveTab('synergies');
            }}
            className={`flex-1 py-2 text-center font-mono text-[9px] sm:text-xs font-bold transition-colors flex items-center justify-center gap-1 cursor-pointer border-r border-[#381f12] ${
              activeTab === 'synergies'
                ? 'bg-[#29150b] text-[#ffbe76] border-b-2 border-b-[#ffbe76]'
                : 'text-[#8a6b57] hover:text-[#fdf3ec]'
            }`}
          >
            <Zap className="w-3.5 h-3.5" />
            <span>SINERGIAS [4]</span>
          </button>

          <button
            onClick={() => {
              sound.playButtonClick();
              setActiveTab('defenses');
            }}
            className={`flex-1 py-2 text-center font-mono text-[9px] sm:text-xs font-bold transition-colors flex items-center justify-center gap-1 cursor-pointer ${
              activeTab === 'defenses'
                ? 'bg-[#29150b] text-[#ffd700] border-b-2 border-b-[#ffd700]'
                : 'text-[#8a6b57] hover:text-[#fdf3ec]'
            }`}
          >
            <Wrench className="w-3.5 h-3.5 text-[#ffd700]" />
            <span>DEFENSAS [25s PREP]</span>
          </button>
        </div>

        {/* Content Body with smooth scrolling */}
        <div className="p-3 sm:p-4 overflow-y-auto flex-1 flex flex-col gap-2.5 custom-scrollbar text-[#e6d0c2]">
          {activeTab === 'orders' ? (
            <div className="flex flex-col gap-2 sm:gap-2.5">
              {/* ENFOCAR */}
              <div className="p-2.5 sm:p-3 rounded-xl bg-[#211108] border border-[#ff4757]/40 flex flex-col gap-1">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-6 h-6 rounded-lg bg-[#ff4757]/20 border border-[#ff4757] flex items-center justify-center text-[#ff4757] shrink-0">
                      <Target className="w-3.5 h-3.5" />
                    </div>
                    <div>
                      <span className="font-mono font-black text-xs sm:text-sm text-[#ff6b81]">ENFOCAR FUEGO</span>
                      <span className="ml-2 px-1.5 py-0.2 rounded bg-[#ff4757]/20 border border-[#ff4757]/40 text-[9px] font-mono text-[#ffb454]">
                        TECLA [2]
                      </span>
                    </div>
                  </div>
                  <span className="text-[9px] sm:text-[10px] font-mono text-[#ff8f9e] font-semibold">Prioridad: Máximo DPS</span>
                </div>
                <p className="text-[10px] sm:text-xs leading-relaxed text-[#d4b5a1]">
                  Tus compañeros de apoyo concentran todo su fuego y habilidades en el enemigo más peligroso en pantalla (Jefes, Tanques pesados o marcados).
                </p>
                <div className="text-[9px] sm:text-[10px] font-mono text-[#a3846f] bg-[#140904] p-1.5 rounded-lg border border-[#2e170c]">
                  💡 <strong>Cuándo usarlo:</strong> Para eliminar rápidamente jefes o enemigos élite antes de que causen estragos.
                </div>
              </div>

              {/* DEFENDER */}
              <div className="p-2.5 sm:p-3 rounded-xl bg-[#171e22] border border-[#5ce1e6]/40 flex flex-col gap-1">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-6 h-6 rounded-lg bg-[#5ce1e6]/20 border border-[#5ce1e6] flex items-center justify-center text-[#5ce1e6] shrink-0">
                      <Shield className="w-3.5 h-3.5" />
                    </div>
                    <div>
                      <span className="font-mono font-black text-xs sm:text-sm text-[#5ce1e6]">DEFENDER NÚCLEO</span>
                      <span className="ml-2 px-1.5 py-0.2 rounded bg-[#5ce1e6]/20 border border-[#5ce1e6]/40 text-[9px] font-mono text-[#5ce1e6]">
                        TECLA [3]
                      </span>
                    </div>
                  </div>
                  <span className="text-[9px] sm:text-[10px] font-mono text-[#7eedf2] font-semibold">Perímetro Defensivo</span>
                </div>
                <p className="text-[10px] sm:text-xs leading-relaxed text-[#c2e2e4]">
                  Tus aliados abandonan tu posición y corren a rodear el <strong className="text-[#ffd700]">Núcleo Dorado activo</strong>, protegiéndolo de los proyectiles y asaltos enemigos.
                </p>
                <div className="text-[9px] sm:text-[10px] font-mono text-[#7ea0a3] bg-[#0c1417] p-1.5 rounded-lg border border-[#16272e]">
                  💡 <strong>Cuándo usarlo:</strong> En misiones de defensa para blindar el núcleo mientras te mueves libremente.
                </div>
              </div>

              {/* LIBRE */}
              <div className="p-2.5 sm:p-3 rounded-xl bg-[#1a120b] border border-[#381f12] flex flex-col gap-1">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-6 h-6 rounded-lg bg-[#ff9d42]/20 border border-[#ff9d42] flex items-center justify-center text-[#ff9d42] shrink-0">
                      <Users className="w-3.5 h-3.5" />
                    </div>
                    <div>
                      <span className="font-mono font-black text-xs sm:text-sm text-[#ffb454]">MODO LIBRE</span>
                      <span className="ml-2 px-1.5 py-0.2 rounded bg-[#ff9d42]/20 border border-[#ff9d42]/40 text-[9px] font-mono text-[#ffb454]">
                        TECLA [1]
                      </span>
                    </div>
                  </div>
                  <span className="text-[9px] sm:text-[10px] font-mono text-[#a3846f]">Modo Estándar</span>
                </div>
                <p className="text-[10px] sm:text-xs leading-relaxed text-[#c9a78f]">
                  Los aliados siguen tu posición y disparan automáticamente a las amenazas más cercanas a ti.
                </p>
              </div>
            </div>
          ) : activeTab === 'synergies' ? (
            <div className="flex flex-col gap-2 sm:gap-2.5">
              {/* Header explanation of synergy order */}
              <div className="p-2 sm:p-2.5 rounded-xl bg-[#29170e] border border-[#ff9d42]/50 flex items-start gap-2">
                <Zap className="w-4 h-4 sm:w-5 sm:h-5 text-[#ffbe76] shrink-0 mt-0.5" />
                <div className="text-[10px] sm:text-xs text-[#fdf3ec]">
                  <strong className="text-[#ffbe76]">ORDEN DE SINERGIA [TECLA 4]:</strong> Dispara al unísono las habilidades de todos los héroes aliados para crear combos elementales en cadena.
                </div>
              </div>

              {/* Grid of 4 main Synergies */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {/* 1. Ignición de Savia */}
                <div className="p-2 rounded-xl bg-[#240e0e] border border-[#ff4757]/50 flex flex-col gap-0.5">
                  <div className="flex items-center gap-1 text-[#ff6b6b] font-mono font-bold text-[11px] sm:text-xs">
                    <Flame className="w-3 h-3 text-[#ff4757]" />
                    <span>IGNICIÓN DE SAVIA</span>
                  </div>
                  <div className="text-[9px] font-mono text-[#ffb454]">
                    Esporas/Raíces + Fuego/Plasma
                  </div>
                  <p className="text-[9px] sm:text-[10px] text-[#e0b5a8] leading-tight">
                    El plasma prende fuego a las raíces orgánicas, provocando una detonación masiva (+100% Daño).
                  </p>
                </div>

                {/* 2. Refracción Prismática */}
                <div className="p-2 rounded-xl bg-[#0c1e22] border border-[#5ce1e6]/50 flex flex-col gap-0.5">
                  <div className="flex items-center gap-1 text-[#5ce1e6] font-mono font-bold text-[11px] sm:text-xs">
                    <Sparkles className="w-3 h-3 text-[#5ce1e6]" />
                    <span>REFRACCIÓN PRISMÁTICA</span>
                  </div>
                  <div className="text-[9px] font-mono text-[#7eedf2]">
                    Cristal/Holo + Láser Concentrado
                  </div>
                  <p className="text-[9px] sm:text-[10px] text-[#b8e5e8] leading-tight">
                    Los disparos se dividen en haces gemelos amplificados (+50% Daño) al atravesar estructuras transparentes.
                  </p>
                </div>

                {/* 3. Bio-Electrólisis */}
                <div className="p-2 rounded-xl bg-[#0e1d29] border border-[#48dbfb]/50 flex flex-col gap-0.5">
                  <div className="flex items-center gap-1 text-[#48dbfb] font-mono font-bold text-[11px] sm:text-xs">
                    <Zap className="w-3 h-3 text-[#48dbfb]" />
                    <span>BIO-ELECTRÓLISIS</span>
                  </div>
                  <div className="text-[9px] font-mono text-[#7ed6df]">
                    Charco de Savia + Granada PEM
                  </div>
                  <p className="text-[9px] sm:text-[10px] text-[#b4dce2] leading-tight">
                    La savia líquida conduce descargas eléctricas continuas en cadena a todos los enemigos cercanos.
                  </p>
                </div>

                {/* 4. Piratería Biocibernética */}
                <div className="p-2 rounded-xl bg-[#240e29] border border-[#e056fd]/50 flex flex-col gap-0.5">
                  <div className="flex items-center gap-1 text-[#e056fd] font-mono font-bold text-[11px] sm:text-xs">
                    <Target className="w-3 h-3 text-[#e056fd]" />
                    <span>PIRATERÍA BIOCIBERNÉTICA</span>
                  </div>
                  <div className="text-[9px] font-mono text-[#f39c12]">
                    Dron Marcador + Enraizado
                  </div>
                  <p className="text-[9px] sm:text-[10px] text-[#e3bee6] leading-tight">
                    Sobrecarga fatal sobre implantes de enemigos inmovilizados (+200% Daño Crítico).
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-2 sm:gap-2.5">
              {/* Header explanation of Fortifications & Tower Defense */}
              <div className="p-2 sm:p-2.5 rounded-xl bg-[#29170e] border border-[#ffd700]/50 flex items-start gap-2">
                <Wrench className="w-4 h-4 sm:w-5 sm:h-5 text-[#ffd700] shrink-0 mt-0.5" />
                <div className="text-[10px] sm:text-xs text-[#fdf3ec]">
                  <strong className="text-[#ffd700]">DESPLIEGUE TÁCTICO (25s DE PREPARACIÓN):</strong> En misiones de defensa, al elegir un núcleo recibes 100 de Chatarra y 25 segundos para levantar fortificaciones antes de que comience el asalto.
                </div>
              </div>

              {/* Grid of 3 Defense Structures */}
              <div className="flex flex-col gap-2">
                {/* 1. Sentry Turret */}
                <div className="p-2.5 rounded-xl bg-[#2b140a] border border-[#ff9d42]/50 flex flex-col gap-1">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5 text-[#ff9d42] font-mono font-bold text-xs">
                      <Cpu className="w-3.5 h-3.5 text-[#ff9d42]" />
                      <span>TORRETA CENTINELA (60 ⚙️)</span>
                    </div>
                    <span className="text-[9px] font-mono text-[#ffd700]">Duración: 65s</span>
                  </div>
                  <p className="text-[10px] sm:text-xs text-[#d4b5a1] leading-relaxed">
                    Torreta de combate doble cañón giratoria 360°. Detecta enemigos a 360m y dispara ráfagas continuas de plasma térmico.
                  </p>
                </div>

                {/* 2. Plasma Mine */}
                <div className="p-2.5 rounded-xl bg-[#2b1013] border border-[#ff4757]/50 flex flex-col gap-1">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5 text-[#ff6b81] font-mono font-bold text-xs">
                      <Bomb className="w-3.5 h-3.5 text-[#ff4757]" />
                      <span>MINA DE PLASMA (35 ⚙️)</span>
                    </div>
                    <span className="text-[9px] font-mono text-[#ffd700]">Duración: 90s</span>
                  </div>
                  <p className="text-[10px] sm:text-xs text-[#e0b5a8] leading-relaxed">
                    Mina de proximidad de alta sensibilidad. Al ser pisada por invasores o tanques marcianos detona una explosión de 120 de daño de área.
                  </p>
                </div>

                {/* 3. Repair Drone */}
                <div className="p-2.5 rounded-xl bg-[#0f2414] border border-[#2ed573]/50 flex flex-col gap-1">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5 text-[#2ed573] font-mono font-bold text-xs">
                      <Activity className="w-3.5 h-3.5 text-[#2ed573]" />
                      <span>DRON MÉDICO / REPARADOR (75 ⚙️)</span>
                    </div>
                    <span className="text-[9px] font-mono text-[#ffd700]">Duración: 55s</span>
                  </div>
                  <p className="text-[10px] sm:text-xs text-[#c2e2e4] leading-relaxed">
                    Proyecta un domo esmeralda sanador que repara la salud del núcleo defendido (+20 HP/s) y cura constantemente al escuadrón cercano (+15 HP/s).
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-2.5 sm:p-3 border-t border-[#381f12] bg-[#170c06] flex items-center justify-between gap-2">
          <span className="text-[9px] sm:text-[10px] font-mono text-[#a3846f] truncate">
            💡 Consulta esta guía en cualquier momento con el botón <strong>GUÍA [?]</strong>.
          </span>

          <button
            onClick={() => {
              sound.playButtonClick();
              onClose();
            }}
            className="px-4 py-1.5 rounded-xl bg-gradient-to-r from-[#ff7728] to-[#ff9d42] hover:from-[#ff9d42] hover:to-[#ffb454] text-black font-black font-mono text-xs shadow-md transition-transform active:scale-95 cursor-pointer shrink-0"
          >
            {isFirstTimeEntry ? '¡ENTENDIDO! EMPEZAR' : 'CERRAR GUÍA'}
          </button>
        </div>

      </div>
    </div>
  );
};
