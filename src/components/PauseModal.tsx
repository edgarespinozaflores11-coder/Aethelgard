import React, { useState } from 'react';
import { Play, RotateCcw, Home, Volume2, VolumeX, HelpCircle, Sliders, Shield, Heart, Zap, Crosshair, Sparkles, Box } from 'lucide-react';
import { sound } from '../game/audio';
import { TacticalTutorialModal } from './TacticalTutorialModal';
import { CombatSettings, EnemyDensityOption, ResistanceOption, HealthDropOption } from '../types/game';
import { getSavedCombatSettings, saveCombatSettings } from '../game/combatSettings';

interface PauseModalProps {
  onResume: () => void;
  onRestart: () => void;
  onAbort: () => void;
  isMuted: boolean;
  onToggleMute: () => void;
  onUpdateCombatSettings?: (settings: Partial<CombatSettings>) => void;
  onCustomizeControls?: () => void;
}

export const PauseModal: React.FC<PauseModalProps> = ({
  onResume,
  onRestart,
  onAbort,
  isMuted,
  onToggleMute,
  onUpdateCombatSettings,
  onCustomizeControls
}) => {
  const [showTutorial, setShowTutorial] = useState(false);
  const [settings, setSettings] = useState<CombatSettings>(() => getSavedCombatSettings());
  const [activeTab, setActiveTab] = useState<'menu' | 'balance'>('menu');

  // Allow pressing Escape to resume
  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'Esc') {
        if (!showTutorial) {
          sound.playButtonClick();
          onResume();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onResume, showTutorial]);

  const updateSetting = <K extends keyof CombatSettings>(key: K, value: CombatSettings[K]) => {
    const updated = { ...settings, [key]: value };
    setSettings(updated);
    saveCombatSettings(updated);
    if (onUpdateCombatSettings) {
      onUpdateCombatSettings({ [key]: value });
    }
  };

  return (
    <>
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-3 sm:p-4 select-none animate-in fade-in duration-200">
        <div className="relative w-full max-w-md bg-gradient-to-b from-[#180e08] to-[#0e0704] border-2 border-[#3d2416] rounded-3xl p-5 sm:p-6 shadow-[0_0_50px_rgba(0,0,0,0.9)] text-center flex flex-col items-center max-h-[92vh] overflow-y-auto">
          {/* Top Holographic Chamfers */}
          <div className="absolute top-2.5 left-4 text-[9px] font-mono tracking-widest text-[#a3846f]/60 uppercase">
            ESTADO TÁCTICO // PAUSA_ACTIVA
          </div>
          <div className="absolute top-2.5 right-4 flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-[#ff9d42] animate-pulse" />
            <span className="text-[9px] font-mono tracking-wider text-[#ffb454] uppercase font-bold">
              STANDBY
            </span>
          </div>

          {/* Header */}
          <div className="mt-2 mb-4">
            <h2 className="text-lg sm:text-xl font-black uppercase tracking-wider text-[#fdf3ec]">
              Misión Pausada
            </h2>
            <p className="text-[11px] font-mono text-[#ffb454]">
              Planeta Aethelgard · Red Táctica En Espera
            </p>
          </div>

          {/* Navigation Tabs */}
          <div className="w-full grid grid-cols-2 gap-2 mb-4">
            <button
              onClick={() => {
                sound.playButtonClick();
                setActiveTab('menu');
              }}
              className={`py-2 px-3 rounded-xl font-mono text-xs font-bold transition-all cursor-pointer ${
                activeTab === 'menu'
                  ? 'bg-[#ff9d42] text-black shadow-md'
                  : 'bg-[#1c0f08] border border-[#381f12] text-[#a3846f] hover:text-[#fdf3ec]'
              }`}
            >
              OPCIONES PRINCIPALES
            </button>
            <button
              onClick={() => {
                sound.playButtonClick();
                setActiveTab('balance');
              }}
              className={`py-2 px-3 rounded-xl font-mono text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                activeTab === 'balance'
                  ? 'bg-[#2ed573] text-black shadow-md'
                  : 'bg-[#1c0f08] border border-[#381f12] text-[#2ed573] hover:bg-[#1f3a2b]'
              }`}
            >
              <Sliders className="w-3.5 h-3.5" />
              <span>AJUSTES DE DIFICULTAD</span>
            </button>
          </div>

          {activeTab === 'menu' ? (
            <div className="w-full space-y-2.5">
              <button
                onClick={() => {
                  sound.playButtonClick();
                  onResume();
                }}
                className="w-full py-3 bg-[#ff9d42] hover:bg-[#ffaa54] text-black font-bold font-mono text-xs tracking-wider rounded-xl shadow-md flex items-center justify-center gap-2 transition-transform active:scale-95 cursor-pointer"
              >
                <Play className="w-4 h-4 fill-black" /> REANUDAR MISIÓN
              </button>

              <button
                onClick={() => {
                  sound.playButtonClick();
                  setShowTutorial(true);
                }}
                className="w-full py-2.5 bg-[#29170e] hover:bg-[#3d2416] border border-[#ff7728] text-[#ffb454] font-mono text-xs font-bold rounded-xl flex items-center justify-center gap-2 transition-colors cursor-pointer shadow-sm"
              >
                <HelpCircle className="w-4 h-4 text-[#ff9d42]" /> GUÍA TÁCTICA & TUTORIAL
              </button>

              {onCustomizeControls && (
                <button
                  onClick={() => {
                    sound.playButtonClick();
                    onCustomizeControls();
                  }}
                  className="w-full py-2.5 bg-[#20100a] hover:bg-[#381c10] border border-[#ff9d42] text-[#ffb454] font-mono text-xs font-bold rounded-xl flex items-center justify-center gap-2 transition-colors cursor-pointer shadow-sm"
                >
                  <Sliders className="w-4 h-4 text-[#ff9d42]" /> PERSONALIZAR BOTONES (TAMAÑO / POSICIÓN)
                </button>
              )}

              <button
                onClick={() => {
                  sound.playButtonClick();
                  onToggleMute();
                }}
                className="w-full py-2.5 bg-[#1c0f08] hover:bg-[#2b170c] border border-[#381f12] text-[#fdf3ec] font-mono text-xs font-semibold rounded-xl flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                {isMuted ? <VolumeX className="w-4 h-4 text-[#ff4757]" /> : <Volume2 className="w-4 h-4 text-[#4dffc7]" />}
                SONIDO: {isMuted ? 'SILENCIADO' : 'ACTIVADO'}
              </button>

              <button
                onClick={() => {
                  sound.playButtonClick();
                  onRestart();
                }}
                className="w-full py-2.5 bg-[#1c0f08] hover:bg-[#2b170c] border border-[#381f12] text-[#a3846f] hover:text-[#fdf3ec] font-mono text-xs rounded-xl flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" /> REINICIAR MISIÓN
              </button>

              <button
                onClick={() => {
                  sound.playButtonClick();
                  onAbort();
                }}
                className="w-full py-2.5 bg-[#1c0f08] hover:bg-[#2b170c] border border-[#381f12] text-[#ff4757] font-mono text-xs rounded-xl flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <Home className="w-4 h-4" /> ABORTAR A BASE
              </button>
            </div>
          ) : (
            <div className="w-full space-y-3 text-left">
              {/* Enemy Swarm Density */}
              <div className="p-3 bg-[#180d07] border border-[#381f12] rounded-2xl">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-xs font-bold font-mono text-[#ffb454] flex items-center gap-1.5">
                    <Zap className="w-3.5 h-3.5 text-[#ff9d42]" /> Densidad de Enemigos
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {[
                    { id: 'horde', label: 'Horda (100%)', desc: 'Máximo' },
                    { id: 'tactical', label: 'Táctica (75%)', desc: 'Recomendado' },
                    { id: 'light', label: 'Ligera (55%)', desc: 'Reducida' }
                  ].map(opt => (
                    <button
                      key={opt.id}
                      onClick={() => {
                        sound.playButtonClick();
                        updateSetting('enemyDensity', opt.id as EnemyDensityOption);
                      }}
                      className={`p-2 rounded-xl text-center font-mono transition-all cursor-pointer ${
                        settings.enemyDensity === opt.id
                          ? 'bg-[#ff9d42] text-black font-bold shadow-md'
                          : 'bg-[#24130b] text-[#a3846f] hover:text-[#fdf3ec] border border-[#3d2416]'
                      }`}
                    >
                      <div className="text-[10px] leading-tight">{opt.label}</div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Character Resistance / Defense */}
              <div className="p-3 bg-[#180d07] border border-[#381f12] rounded-2xl">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-xs font-bold font-mono text-[#4dffc7] flex items-center gap-1.5">
                    <Shield className="w-3.5 h-3.5 text-[#4dffc7]" /> Blindaje y Resistencia
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {[
                    { id: 'reinforced', label: 'Reforzado (-40% daño)' },
                    { id: 'standard', label: 'Estándar (100%)' },
                    { id: 'hardcore', label: 'Hardcore (+30% daño)' }
                  ].map(opt => (
                    <button
                      key={opt.id}
                      onClick={() => {
                        sound.playButtonClick();
                        updateSetting('resistance', opt.id as ResistanceOption);
                      }}
                      className={`p-2 rounded-xl text-center font-mono transition-all cursor-pointer ${
                        settings.resistance === opt.id
                          ? 'bg-[#4dffc7] text-black font-bold shadow-md'
                          : 'bg-[#24130b] text-[#a3846f] hover:text-[#fdf3ec] border border-[#3d2416]'
                      }`}
                    >
                      <div className="text-[10px] leading-tight">{opt.label}</div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Health Nanite Drops (Strictly Limited) */}
              <div className="p-3 bg-[#180d07] border border-[#381f12] rounded-2xl">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs font-bold font-mono text-[#2ed573] flex items-center gap-1.5">
                    <Heart className="w-3.5 h-3.5 text-[#2ed573]" /> Límite de Botiquines Curativos
                  </span>
                  <span className="text-[9px] font-mono text-[#c9a78f]">Límite estricto en campo</span>
                </div>
                <div className="grid grid-cols-3 gap-1.5 mb-1.5">
                  {[
                    { id: 'abundant', label: 'Abundante', cap: 'Máx 3 en campo' },
                    { id: 'frequent', label: 'Normal', cap: 'Máx 2 en campo' },
                    { id: 'scarce', label: 'Escaso', cap: 'Máx 1 en campo' }
                  ].map(opt => (
                    <button
                      key={opt.id}
                      onClick={() => {
                        sound.playButtonClick();
                        updateSetting('healthDrops', opt.id as HealthDropOption);
                      }}
                      className={`p-2 rounded-xl text-center font-mono transition-all cursor-pointer ${
                        settings.healthDrops === opt.id
                          ? 'bg-[#2ed573] text-black font-bold shadow-md'
                          : 'bg-[#24130b] text-[#a3846f] hover:text-[#fdf3ec] border border-[#3d2416]'
                      }`}
                    >
                      <div className="text-[10px] font-bold leading-tight">{opt.label}</div>
                      <div className="text-[8px] opacity-85 leading-tight">{opt.cap}</div>
                    </button>
                  ))}
                </div>
                <p className="text-[9px] text-[#a3846f] italic">
                  * Evita saturar el campo con curaciones excesivas, preservando el equilibrio táctico.
                </p>
              </div>

              {/* Passive Toggles */}
              <div className="p-3 bg-[#180d07] border border-[#381f12] rounded-2xl space-y-2">
                <div className="flex items-center justify-between">
                  <div className="text-xs font-mono text-[#fdf3ec]">
                    <div className="font-bold flex items-center gap-1.5 text-[#ffd700]">
                      <Sparkles className="w-3 h-3" /> Desfibrilador de Emergencia
                    </div>
                    <div className="text-[10px] text-[#a3846f]">Revive 1 vez al morir con 50% HP e invulnerabilidad</div>
                  </div>
                  <button
                    onClick={() => {
                      sound.playButtonClick();
                      updateSetting('emergencyShield', !settings.emergencyShield);
                    }}
                    className={`px-3 py-1 rounded-lg font-mono text-xs font-bold cursor-pointer transition-all ${
                      settings.emergencyShield
                        ? 'bg-[#ffd700] text-black'
                        : 'bg-[#24130b] text-[#a3846f] border border-[#381f12]'
                    }`}
                  >
                    {settings.emergencyShield ? 'SÍ' : 'NO'}
                  </button>
                </div>

                <div className="h-px bg-[#29170e]" />

                <div className="flex items-center justify-between">
                  <div className="text-xs font-mono text-[#fdf3ec]">
                    <div className="font-bold flex items-center gap-1.5 text-[#2ed573]">
                      <Heart className="w-3 h-3" /> Regeneración Pasiva
                    </div>
                    <div className="text-[10px] text-[#a3846f]">Cura +5 HP/s tras 3.5s sin recibir daño</div>
                  </div>
                  <button
                    onClick={() => {
                      sound.playButtonClick();
                      updateSetting('passiveRegen', !settings.passiveRegen);
                    }}
                    className={`px-3 py-1 rounded-lg font-mono text-xs font-bold cursor-pointer transition-all ${
                      settings.passiveRegen
                        ? 'bg-[#2ed573] text-black'
                        : 'bg-[#24130b] text-[#a3846f] border border-[#381f12]'
                    }`}
                  >
                    {settings.passiveRegen ? 'SÍ' : 'NO'}
                  </button>
                </div>

                <div className="h-px bg-[#29170e]" />

                <div className="flex items-center justify-between">
                  <div className="text-xs font-mono text-[#fdf3ec]">
                    <div className="font-bold flex items-center gap-1.5 text-[#ff9d42]">
                      <Crosshair className="w-3 h-3" /> Auto-Apuntado Asistido
                    </div>
                    <div className="text-[10px] text-[#a3846f]">Apunta automáticamente al enemigo más cercano</div>
                  </div>
                  <button
                    onClick={() => {
                      sound.playButtonClick();
                      updateSetting('autoAim', !settings.autoAim);
                    }}
                    className={`px-3 py-1 rounded-lg font-mono text-xs font-bold cursor-pointer transition-all ${
                      settings.autoAim
                        ? 'bg-[#ff9d42] text-black'
                        : 'bg-[#24130b] text-[#a3846f] border border-[#381f12]'
                    }`}
                  >
                    {settings.autoAim ? 'SÍ' : 'NO'}
                  </button>
                </div>

                <div className="h-px bg-[#29170e]" />

                <div className="flex items-center justify-between">
                  <div className="text-xs font-mono text-[#fdf3ec]">
                    <div className="font-bold flex items-center gap-1.5 text-[#5ce1e6]">
                      <Box className="w-3 h-3" /> Perspectiva 2.5D (Estilo Brawl Stars)
                    </div>
                    <div className="text-[10px] text-[#a3846f]">Sombras de suelo, relieve cel-shaded y orden de profundidad Y</div>
                  </div>
                  <button
                    onClick={() => {
                      sound.playButtonClick();
                      updateSetting('perspective3D', settings.perspective3D === false ? true : false);
                    }}
                    className={`px-3 py-1 rounded-lg font-mono text-xs font-bold cursor-pointer transition-all ${
                      settings.perspective3D !== false
                        ? 'bg-[#5ce1e6] text-black'
                        : 'bg-[#24130b] text-[#a3846f] border border-[#381f12]'
                    }`}
                  >
                    {settings.perspective3D !== false ? 'SÍ' : 'NO'}
                  </button>
                </div>
              </div>

              <button
                onClick={() => {
                  sound.playButtonClick();
                  onResume();
                }}
                className="w-full py-2.5 bg-[#2ed573] hover:bg-[#34e77f] text-black font-bold font-mono text-xs tracking-wider rounded-xl shadow-md flex items-center justify-center gap-2 transition-transform active:scale-95 cursor-pointer mt-2"
              >
                <Play className="w-4 h-4 fill-black" /> APLICAR & CONTINUAR
              </button>
            </div>
          )}
        </div>
      </div>

      {showTutorial && (
        <TacticalTutorialModal onClose={() => setShowTutorial(false)} />
      )}
    </>
  );
};

