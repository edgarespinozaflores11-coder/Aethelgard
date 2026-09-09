import React, { useState, useEffect } from 'react';
import { TitleScreen } from './components/TitleScreen';
import { SquadSelect } from './components/SquadSelect';
import { MissionMap } from './components/MissionMap';
import { WorkshopModal } from './components/WorkshopModal';
import { CodexModal } from './components/CodexModal';
import { GameCanvas } from './components/GameCanvas';
import { PauseModal } from './components/PauseModal';
import { VictoryDefeatModal } from './components/VictoryDefeatModal';
import { CHARACTERS } from './game/characters';
import { MISSIONS } from './game/missions';
import { INITIAL_UPGRADES } from './game/upgrades';
import { CharacterDef, MissionDef, UpgradeItem, CombatStats } from './types/game';
import { sound } from './game/audio';

type ScreenState = 'title' | 'squad_select' | 'mission_map' | 'gameplay';

export default function App() {
  const [screen, setScreen] = useState<ScreenState>('title');
  const [isWorkshopOpen, setIsWorkshopOpen] = useState<boolean>(false);
  const [isCodexOpen, setIsCodexOpen] = useState<boolean>(false);
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [isCustomizingControls, setIsCustomizingControls] = useState<boolean>(false);

  // Currencies & Progression
  const [credits, setCredits] = useState<number>(() => {
    const saved = localStorage.getItem('sinergia_credits');
    return saved ? parseInt(saved, 10) : 500;
  });
  const [cores, setCores] = useState<number>(() => {
    const saved = localStorage.getItem('sinergia_cores');
    return saved ? parseInt(saved, 10) : 3;
  });

  const [upgrades, setUpgrades] = useState<UpgradeItem[]>(() => {
    const saved = localStorage.getItem('sinergia_upgrades');
    return saved ? JSON.parse(saved) : INITIAL_UPGRADES;
  });

  const [missions, setMissions] = useState<MissionDef[]>(() => {
    try {
      const saved = localStorage.getItem('sinergia_missions_state_v2');
      if (saved) {
        const parsed: { id: string; unlocked: boolean; completed: boolean }[] = JSON.parse(saved);
        return MISSIONS.map(m => {
          const found = parsed.find(p => p.id === m.id);
          if (found) {
            // First mission is always unlocked, other missions follow saved unlocked state
            return {
              ...m,
              unlocked: m.id === 'mission_1' ? true : found.unlocked,
              completed: found.completed
            };
          }
          return m;
        });
      }
    } catch (e) {
      console.error('Error loading mission progression:', e);
    }
    return MISSIONS;
  });

  const [squad, setSquad] = useState<CharacterDef[]>([
    CHARACTERS[0], // Scott (Human Assault)
    CHARACTERS[3], // Kaelen (Native Control)
    CHARACTERS[1]  // Valeria (Human Tank)
  ]);

  const [selectedMission, setSelectedMission] = useState<MissionDef>(() => missions[0]);
  const [gameResult, setGameResult] = useState<{ isVictory: boolean; stats: CombatStats } | null>(null);
  const [isMuted, setIsMuted] = useState<boolean>(false);

  // Save to LocalStorage
  useEffect(() => {
    localStorage.setItem('sinergia_credits', credits.toString());
  }, [credits]);

  useEffect(() => {
    localStorage.setItem('sinergia_cores', cores.toString());
  }, [cores]);

  useEffect(() => {
    localStorage.setItem('sinergia_upgrades', JSON.stringify(upgrades));
  }, [upgrades]);

  useEffect(() => {
    const minimal = missions.map(m => ({ id: m.id, unlocked: m.unlocked, completed: m.completed }));
    localStorage.setItem('sinergia_missions_state_v2', JSON.stringify(minimal));
  }, [missions]);

  const handlePurchaseUpgrade = (upgradeId: string) => {
    const item = upgrades.find(u => u.id === upgradeId);
    if (!item) return;

    const costCredits = item.costCredits * (item.level + 1);
    const costCores = item.costCores * (item.level + 1);

    if (credits >= costCredits && cores >= costCores && item.level < item.maxLevel) {
      setCredits(c => c - costCredits);
      setCores(co => co - costCores);
      setUpgrades(prev =>
        prev.map(u => (u.id === upgradeId ? { ...u, level: u.level + 1 } : u))
      );
      sound.playUpgradeSuccess();
    }
  };

  const handleToggleMute = () => {
    const muted = sound.toggleMute();
    setIsMuted(muted);
  };

  const handleGameOver = (stats: CombatStats) => {
    setGameResult({ isVictory: false, stats });
  };

  const handleVictory = (stats: CombatStats) => {
    setCredits(c => c + selectedMission.rewardCredits);
    setCores(co => co + selectedMission.rewardCores);

    // Linear Unlock: Mark current completed & unlock the immediately next mission in chain
    setMissions(prevMissions => {
      const currentIndex = prevMissions.findIndex(m => m.id === selectedMission.id);
      return prevMissions.map((m, idx) => {
        if (m.id === selectedMission.id) {
          return { ...m, completed: true };
        }
        if (currentIndex !== -1 && idx === currentIndex + 1) {
          return { ...m, unlocked: true };
        }
        return m;
      });
    });

    setGameResult({ isVictory: true, stats });
  };

  return (
    <main className="w-full h-full min-h-screen bg-[#0e0705] font-sans antialiased text-[#fdf3ec]">
      {/* Title Screen */}
      {screen === 'title' && (
        <TitleScreen
          onStartCampaign={() => setScreen('squad_select')}
          onOpenWorkshop={() => setIsWorkshopOpen(true)}
          onOpenCodex={() => setIsCodexOpen(true)}
          credits={credits}
          cores={cores}
          isMuted={isMuted}
          onToggleMute={handleToggleMute}
        />
      )}

      {/* Squad Selection Screen */}
      {screen === 'squad_select' && (
        <SquadSelect
          onBack={() => setScreen('title')}
          onConfirmSquad={(newSquad) => {
            setSquad(newSquad);
            setScreen('mission_map');
          }}
        />
      )}

      {/* Mission Map Screen */}
      {screen === 'mission_map' && (
        <MissionMap
          onBack={() => setScreen('squad_select')}
          onSelectMission={(mission) => {
            setSelectedMission(mission);
            setGameResult(null);
            setIsPaused(false);
            setScreen('gameplay');
          }}
          credits={credits}
          cores={cores}
          missions={missions}
        />
      )}

      {/* Gameplay Canvas Screen */}
      {screen === 'gameplay' && (
        <GameCanvas
          mission={selectedMission}
          squad={squad}
          upgrades={upgrades}
          onGameOver={handleGameOver}
          onVictory={handleVictory}
          isPaused={isPaused}
          onPause={() => setIsPaused(true)}
          onResume={() => setIsPaused(false)}
          isMuted={isMuted}
          onToggleMute={handleToggleMute}
          isCustomizingControls={isCustomizingControls}
          onOpenCustomizeControls={() => setIsCustomizingControls(true)}
          onExitCustomizeControls={() => setIsCustomizingControls(false)}
        />
      )}

      {/* Workshop Modal */}
      {isWorkshopOpen && (
        <WorkshopModal
          onClose={() => setIsWorkshopOpen(false)}
          upgrades={upgrades}
          credits={credits}
          cores={cores}
          onPurchaseUpgrade={handlePurchaseUpgrade}
        />
      )}

      {/* Codex Modal */}
      {isCodexOpen && (
        <CodexModal onClose={() => setIsCodexOpen(false)} />
      )}

      {/* Pause Modal */}
      {isPaused && (
        <PauseModal
          onResume={() => setIsPaused(false)}
          onRestart={() => {
            setIsPaused(false);
            setGameResult(null);
            // Trigger fresh game
            setScreen('title');
            setTimeout(() => setScreen('gameplay'), 50);
          }}
          onAbort={() => {
            setIsPaused(false);
            setScreen('mission_map');
          }}
          isMuted={isMuted}
          onToggleMute={handleToggleMute}
          onCustomizeControls={() => {
            setIsPaused(false);
            setIsCustomizingControls(true);
          }}
        />
      )}

      {/* Victory / Defeat Modal */}
      {gameResult && (
        <VictoryDefeatModal
          isVictory={gameResult.isVictory}
          mission={selectedMission}
          stats={gameResult.stats}
          nextMissionTitle={(() => {
            const curIdx = missions.findIndex(m => m.id === selectedMission.id);
            return curIdx >= 0 && curIdx < missions.length - 1 ? missions[curIdx + 1].title : undefined;
          })()}
          onRetry={() => {
            setGameResult(null);
            setScreen('title');
            setTimeout(() => setScreen('gameplay'), 50);
          }}
          onContinue={() => {
            setGameResult(null);
            setScreen('mission_map');
          }}
        />
      )}

      {/* Landscape Orientation Advisory Overlay (Visible only when portrait on mobile/tablets) */}
      <div className="fixed bottom-3 right-3 sm:hidden z-50 pointer-events-none">
        <div className="bg-[#1a0c06]/90 border border-[#ff7728]/60 px-3 py-1.5 rounded-xl text-[10px] font-mono text-[#ffb454] shadow-lg backdrop-blur-md flex items-center gap-1.5">
          <span>🔄</span>
          <span>Recomendado: Jugar en Horizontal</span>
        </div>
      </div>
    </main>
  );
}
