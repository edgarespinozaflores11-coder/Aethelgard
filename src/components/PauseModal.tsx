import React, { useState } from 'react';
import { Play, RotateCcw, Home, Volume2, VolumeX, HelpCircle } from 'lucide-react';
import { sound } from '../game/audio';
import { TacticalTutorialModal } from './TacticalTutorialModal';

interface PauseModalProps {
  onResume: () => void;
  onRestart: () => void;
  onAbort: () => void;
  isMuted: boolean;
  onToggleMute: () => void;
}

export const PauseModal: React.FC<PauseModalProps> = ({
  onResume,
  onRestart,
  onAbort,
  isMuted,
  onToggleMute
}) => {
  const [showTutorial, setShowTutorial] = useState(false);

  return (
    <>
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4 select-none">
        <div className="w-full max-w-sm bg-[#120a06] border border-[#3d2416] rounded-3xl p-6 shadow-2xl text-center flex flex-col items-center">
          <h2 className="text-xl font-bold uppercase tracking-wider text-[#fdf3ec] mb-1">Misión Pausada</h2>
          <p className="text-xs font-mono text-[#a3846f] mb-6">Planeta Aethelgard · Red Táctica En Espera</p>

          <div className="w-full space-y-3">
            <button
              onClick={() => {
                sound.playButtonClick();
                onResume();
              }}
              className="w-full py-3 bg-[#ff9d42] hover:bg-[#ffaa54] text-black font-bold font-mono text-xs tracking-wider rounded-xl shadow-md flex items-center justify-center gap-2 transition-transform active:scale-95 cursor-pointer"
            >
              <Play className="w-4 h-4 fill-black" /> REANUDAR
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
        </div>
      </div>

      {showTutorial && (
        <TacticalTutorialModal onClose={() => setShowTutorial(false)} />
      )}
    </>
  );
};
