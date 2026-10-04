import React, { useState } from 'react';
import { UpgradeItem } from '../types/game';
import { X, Wrench, Shield, Zap, Sparkles, Plus, Check } from 'lucide-react';
import { sound } from '../game/audio';

interface WorkshopModalProps {
  onClose: () => void;
  upgrades: UpgradeItem[];
  credits: number;
  cores: number;
  onPurchaseUpgrade: (upgradeId: string) => void;
}

export const WorkshopModal: React.FC<WorkshopModalProps> = ({
  onClose,
  upgrades,
  credits,
  cores,
  onPurchaseUpgrade
}) => {
  const [activeTab, setActiveTab] = useState<'all' | 'tech' | 'bio' | 'synergy'>('all');

  const filteredUpgrades = upgrades.filter(
    u => activeTab === 'all' || u.category === activeTab
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-2 sm:p-4 select-none animate-in fade-in duration-200">
      <div className="w-full max-w-4xl max-h-[96vh] flex flex-col bg-gradient-to-b from-[#180e08] to-[#0e0704] border-2 border-[#3d2416] rounded-2xl sm:rounded-3xl overflow-hidden shadow-[0_0_50px_rgba(0,0,0,0.9)]">
        {/* Header */}
        <div className="flex items-center justify-between p-3 sm:p-5 border-b border-[#29170e]">
          <div className="flex items-center gap-2.5 sm:gap-3">
            <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl sm:rounded-2xl bg-[#ff9d42]/10 border border-[#ff9d42]/30 flex items-center justify-center shrink-0">
              <Wrench className="w-4 h-4 sm:w-5 sm:h-5 text-[#ffb454]" />
            </div>
            <div>
              <h2 className="text-sm sm:text-lg font-bold uppercase tracking-wider">Taller Híbrido Bio-Tech</h2>
              <p className="text-[10px] sm:text-xs font-mono text-[#a3846f] hidden sm:block">Mejora el arsenal de la expedición y la resonancia natural</p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <div className="flex items-center gap-2 bg-[#24140d] border border-[#3d2516] rounded-xl px-2.5 py-1 font-mono text-xs shadow-md">
              <span className="flex items-center gap-1 text-[#ffb454]">
                <Zap className="w-3 h-3 fill-[#ffb454]" />
                <span className="font-semibold">{credits}</span> <span className="text-[9px] text-[#a3846f]">CR</span>
              </span>
              <span className="w-px h-2.5 bg-[#3d2516]" />
              <span className="flex items-center gap-1 text-[#4dffc7]">
                <Shield className="w-3 h-3 fill-[#4dffc7]" />
                <span className="font-semibold">{cores}</span> <span className="text-[9px] text-[#a3846f]">NÚC</span>
              </span>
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
        </div>

        {/* Filter Tabs */}
        <div className="flex items-center gap-1.5 sm:gap-2 px-3 sm:px-6 pt-2.5 pb-2 border-b border-[#24140d] overflow-x-auto">
          {[
            { id: 'all', label: 'TODAS' },
            { id: 'tech', label: 'TECNOLOGÍA' },
            { id: 'bio', label: 'BIO-CANAL' },
            { id: 'synergy', label: 'SINERGIAS' }
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => {
                sound.playButtonClick();
                setActiveTab(tab.id as any);
              }}
              className={`px-3 py-1 sm:py-1.5 rounded-lg sm:rounded-xl font-mono text-[11px] sm:text-xs tracking-wide transition-all shrink-0 cursor-pointer ${
                activeTab === tab.id
                  ? 'bg-[#ff9d42] text-black font-bold shadow-md'
                  : 'bg-[#1c0f08] text-[#a3846f] hover:text-[#fdf3ec] border border-[#311b10]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Upgrades List Grid */}
        <div className="flex-1 overflow-y-auto p-3 sm:p-5 grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4">
          {filteredUpgrades.map(item => {
            const costCredits = item.costCredits * (item.level + 1);
            const costCores = item.costCores * (item.level + 1);
            const isMax = item.level >= item.maxLevel;
            const canAfford = credits >= costCredits && cores >= costCores;

            return (
              <div
                key={item.id}
                className="p-4 rounded-2xl bg-[#1a0f09] border border-[#381f12] flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between mb-1">
                    <div className="font-bold text-sm">{item.name}</div>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded-md bg-[#29170e] border border-[#422514] text-[#ffb454]">
                      NIVEL {item.level} / {item.maxLevel}
                    </span>
                  </div>

                  <p className="text-xs text-[#a3846f] my-2 leading-relaxed">
                    {item.description}
                  </p>

                  {/* Level Pips */}
                  <div className="flex gap-1.5 my-3">
                    {Array.from({ length: item.maxLevel }).map((_, i) => (
                      <div
                        key={i}
                        className={`h-1.5 flex-1 rounded-full ${
                          i < item.level ? 'bg-[#ff9d42]' : 'bg-[#29170e]'
                        }`}
                      />
                    ))}
                  </div>
                </div>

                {/* Purchase Button */}
                <button
                  disabled={isMax || !canAfford}
                  onClick={() => onPurchaseUpgrade(item.id)}
                  className={`w-full py-2.5 px-4 rounded-xl font-mono text-xs font-bold flex items-center justify-between transition-all ${
                    isMax
                      ? 'bg-[#24140d] text-[#6b5243] cursor-not-allowed border border-[#381f12]'
                      : canAfford
                      ? 'bg-[#ff9d42] hover:bg-[#ffaa54] text-black shadow-md active:scale-[0.98]'
                      : 'bg-[#24140d] text-[#a3846f] opacity-60 cursor-not-allowed border border-[#381f12]'
                  }`}
                >
                  {isMax ? (
                    <span className="w-full text-center flex items-center justify-center gap-1">
                      <Check className="w-4 h-4" /> MEJORA AL MÁXIMO
                    </span>
                  ) : (
                    <>
                      <span>MEJORAR</span>
                      <div className="flex items-center gap-2">
                        <span className="text-black font-semibold">{costCredits} CR</span>
                        <span className="text-black font-semibold">· {costCores} NÚC</span>
                      </div>
                    </>
                  )}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
