import React, { useState, useEffect } from 'react';
import { Play, Shield, BookOpen, Wrench, Volume2, VolumeX, Sparkles, Zap, Crosshair, Maximize } from 'lucide-react';
import { sound } from '../game/audio';
import titleBgImage from '../assets/images/planet_title_bg_1789086484015.jpg';

interface TitleScreenProps {
  onStartCampaign: () => void;
  onOpenWorkshop: () => void;
  onOpenCodex: () => void;
  credits: number;
  cores: number;
  isMuted: boolean;
  onToggleMute: () => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  onStartCampaign,
  onOpenWorkshop,
  onOpenCodex,
  credits,
  cores,
  isMuted,
  onToggleMute
}) => {
  const [isLandscape, setIsLandscape] = useState<boolean>(true);

  useEffect(() => {
    const checkOrientation = () => {
      setIsLandscape(window.innerWidth >= window.innerHeight);
    };
    checkOrientation();
    window.addEventListener('resize', checkOrientation);
    window.addEventListener('orientationchange', checkOrientation);
    return () => {
      window.removeEventListener('resize', checkOrientation);
      window.removeEventListener('orientationchange', checkOrientation);
    };
  }, []);

  const handleFullscreen = () => {
    try {
      if (!document.fullscreenElement) {
        document.documentElement.requestFullscreen?.();
      } else {
        document.exitFullscreen?.();
      }
    } catch {
      // Ignore if not supported
    }
  };

  return (
    <div className={`relative w-full h-full min-h-screen max-h-screen flex ${isLandscape ? 'flex-row items-center justify-between p-3 sm:p-5 lg:p-8' : 'flex-col justify-between p-3 sm:p-4'} bg-[#070302] text-[#fdf3ec] select-none overflow-hidden font-sans`}>
      {/* Background Starfield and Planet Artwork */}
      <img
        src={titleBgImage}
        alt="Planeta Aethelgard"
        className="absolute inset-0 w-full h-full object-cover object-left-center opacity-100 z-0 pointer-events-none"
        referrerPolicy="no-referrer"
      />

      {/* Atmospheric Overlays */}
      <div className={`absolute inset-0 ${isLandscape ? 'bg-gradient-to-r from-transparent via-black/10 to-[#070302]/85' : 'bg-gradient-to-b from-transparent via-black/15 to-[#070302]/85'} pointer-events-none z-0`} />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_left,_var(--tw-gradient-stops))] from-transparent via-transparent to-black/50 pointer-events-none z-0" />

      {/* Left / Top Side: Open Planet Showcase Zone */}
      <div className={`z-10 flex-1 flex ${isLandscape ? 'flex-col justify-between h-full py-2 pr-4' : 'flex-row items-center justify-between w-full pt-1'} pointer-events-none`}>
        <div className="flex items-center gap-2 px-2.5 py-1 bg-black/75 backdrop-blur-md border border-[#ff9d42]/40 rounded-xl pointer-events-auto shadow-lg shadow-black/50 w-fit">
          <div className="w-2 h-2 rounded-full bg-[#ff7728] animate-ping" />
          <span className="text-[10px] sm:text-xs font-mono text-[#ffb454] tracking-wider uppercase font-bold">Órbita Aethelgard</span>
        </div>

        {isLandscape && (
          <div className="hidden lg:block text-[11px] font-mono text-[#a3846f]/90 bg-black/60 backdrop-blur-sm p-2.5 rounded-xl border border-white/5 max-w-[240px] shadow-lg pointer-events-auto">
            Planeta de corteza rica en mineral de ignición y redes miceliares.
          </div>
        )}
      </div>

      {/* Right / Bottom Side: Futuristic Bio-Cybernetic Terminal Panel */}
      <div className={`relative z-10 ${isLandscape ? 'w-[360px] sm:w-[390px] md:w-[410px] max-h-[95vh]' : 'w-full max-h-[75vh]'} bg-[#140c08f5] backdrop-blur-md border border-[#543622] rounded-2xl p-2.5 sm:p-3.5 shadow-[0_0_40px_rgba(0,0,0,0.9),0_0_15px_rgba(255,119,40,0.15)] flex flex-col justify-between`}>
        
        {/* Terminal Header Screws */}
        <div className="hidden sm:block absolute -top-1 left-4 w-2.5 h-0.5 bg-[#8c5936] rounded-sm" />
        <div className="hidden sm:block absolute -top-1 right-4 w-2.5 h-0.5 bg-[#8c5936] rounded-sm" />
        <div className="hidden sm:block absolute -bottom-1 left-4 w-2.5 h-0.5 bg-[#8c5936] rounded-sm" />
        <div className="hidden sm:block absolute -bottom-1 right-4 w-2.5 h-0.5 bg-[#8c5936] rounded-sm" />

        {/* Top Header Bar inside Terminal */}
        <div className="flex items-center justify-between border-b border-[#3b2416] pb-1.5 mb-1.5">
          <div className="flex items-center gap-1.5">
            <div className="w-6 h-6 rounded-lg bg-[#2ed573]/20 border border-[#2ed573]/40 flex items-center justify-center shrink-0">
              <Sparkles className="w-3 h-3 text-[#2ed573]" />
            </div>
            <div>
              <div className="text-[8px] sm:text-[9px] font-mono tracking-widest text-[#a3846f] uppercase font-bold leading-none">ALIANZA BIO-TECH</div>
              <div className="text-[10px] sm:text-[11px] font-bold text-[#fdf3ec] leading-tight">Aethelgard</div>
            </div>
          </div>

          {/* Currencies & Audio Controls */}
          <div className="flex items-center gap-1 sm:gap-1.5">
            <div className="flex items-center gap-1 sm:gap-1.5 bg-[#0e0705] border border-[#3d2516] rounded-lg px-2 py-0.5 font-mono text-[10px]">
              <span className="flex items-center gap-0.5 text-[#ffb454]">
                <Zap className="w-2.5 h-2.5 fill-[#ffb454]" />
                <span className="font-bold">{credits}</span>
                <span className="text-[7px] text-[#a3846f]">CR</span>
              </span>
              <span className="w-px h-2 bg-[#3d2516]" />
              <span className="flex items-center gap-0.5 text-[#4dffc7]">
                <Shield className="w-2.5 h-2.5 fill-[#4dffc7]" />
                <span className="font-bold">{cores}</span>
                <span className="text-[7px] text-[#a3846f]">NÚC</span>
              </span>
            </div>

            <button
              onClick={() => {
                sound.playButtonClick();
                onToggleMute();
              }}
              className="p-1 bg-[#0e0705] hover:bg-[#25130b] border border-[#3d2516] hover:border-[#ff9d42]/60 rounded-lg text-[#a3846f] hover:text-[#fdf3ec] transition-colors cursor-pointer"
              title="Silenciar / Activar Sonido"
            >
              {isMuted ? <VolumeX className="w-3 h-3 text-red-400" /> : <Volume2 className="w-3 h-3 text-[#ffb454]" />}
            </button>
          </div>
        </div>

        {/* Center Content / Game Title */}
        <div className="text-center my-0.5">
          <div className="inline-flex items-center gap-1 px-2 py-0.2 bg-[#0e0705] border border-[#ff9d42]/30 rounded-full text-[8px] font-mono text-[#ffb454] mb-0.5">
            <Crosshair className="w-2 h-2 text-[#ff9d42]" />
            ACCIÓN & ESTRATEGIA 2D
          </div>

          <h1 className="text-xl sm:text-2xl font-black tracking-wider text-[#ffffff] drop-shadow-[0_2px_8px_rgba(0,0,0,0.8)] leading-none">
            SINERGIA
          </h1>
          <div className="text-[9px] sm:text-[10px] font-bold text-[#ff9d42] mt-0.5 tracking-widest uppercase">
            ECOS DE ACERO Y <span className="text-[#2ed573]">RAÍZ</span>
          </div>

          <p className="text-[9px] sm:text-[10px] text-[#baa392] mt-1 mb-1.5 leading-tight max-w-xs mx-auto">
            Combina armamento táctico con poderes nativos y defiende los sectores.
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-col gap-1.5 pt-1.5 border-t border-[#3b2416]">
          <button
            onClick={() => {
              sound.playButtonClick();
              onStartCampaign();
            }}
            className="w-full py-2 px-3 bg-gradient-to-r from-[#ff8c2b] to-[#ff6000] hover:from-[#ffa149] hover:to-[#ff731a] text-black font-extrabold font-mono text-xs tracking-wider rounded-xl shadow-md shadow-[#ff7728]/30 flex items-center justify-center gap-1.5 transition-transform active:scale-95 cursor-pointer"
          >
            <Play className="w-3.5 h-3.5 fill-black" />
            <span>DESPLEGAR ESCUADRÓN</span>
          </button>

          <div className="grid grid-cols-2 gap-1.5">
            <button
              onClick={() => {
                sound.playButtonClick();
                onOpenWorkshop();
              }}
              className="py-1.5 px-2 bg-[#110906] hover:bg-[#24130a] border border-[#ff9d42]/40 hover:border-[#ff9d42] text-[#fdf3ec] font-bold font-mono text-[10px] sm:text-[11px] tracking-wider rounded-xl flex items-center justify-center gap-1 transition-all active:scale-95 cursor-pointer"
            >
              <Wrench className="w-3 h-3 text-[#ffb454]" />
              <span>TALLER</span>
            </button>

            <button
              onClick={() => {
                sound.playButtonClick();
                onOpenCodex();
              }}
              className="py-1.5 px-2 bg-[#110906] hover:bg-[#24130a] border border-[#4dffc7]/40 hover:border-[#4dffc7] text-[#fdf3ec] font-bold font-mono text-[10px] sm:text-[11px] tracking-wider rounded-xl flex items-center justify-center gap-1 transition-all active:scale-95 cursor-pointer"
            >
              <BookOpen className="w-3 h-3 text-[#4dffc7]" />
              <span>CÓDICE</span>
            </button>
          </div>
        </div>

        {/* Fullscreen & Footer */}
        <div className="flex items-center justify-between text-[8px] sm:text-[9px] font-mono text-[#7a5f4d] mt-1 pt-1 border-t border-[#26150c]">
          <span className="text-[#a3846f]">SINERGIA v1.0.5</span>
          
          <button
            onClick={handleFullscreen}
            className="flex items-center gap-1 px-1.5 py-0.5 bg-[#211209] hover:bg-[#331c10] border border-[#543622] rounded text-[#ffb454] active:scale-95 transition-transform cursor-pointer"
          >
            <Maximize className="w-2 h-2" />
            <span>Pantalla Completa</span>
          </button>
        </div>
      </div>
    </div>
  );
};
