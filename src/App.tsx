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

  const [squad, setSquad] = useState<CharacterDef[]>([
    CHARACTERS[0], // Scott (Human Assault)
    CHARACTERS[3], // Kaelen (Native Control)
    CHARACTERS[1]  // Valeria (Human Tank)
  ]);

  const [selectedMission, setSelectedMission] = useState<MissionDef>(MISSIONS[0]);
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

    // Unlock next mission
    const currentIndex = MISSIONS.findIndex(m => m.id === selectedMission.id);
    if (currentIndex >= 0 && currentIndex < MISSIONS.length - 1) {
      MISSIONS[currentIndex + 1].unlocked = true;
    }
    selectedMission.completed = true;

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
          onPause={() => setIsPaused(true)}
          isMuted={isMuted}
          onToggleMute={handleToggleMute}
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
        />
      )}

      {/* Victory / Defeat Modal */}
      {gameResult && (
        <VictoryDefeatModal
          isVictory={gameResult.isVictory}
          mission={selectedMission}
          stats={gameResult.stats}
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
