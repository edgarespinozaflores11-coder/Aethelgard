import { UpgradeItem } from '../types/game';

export const INITIAL_UPGRADES: UpgradeItem[] = [
  {
    id: 'plasma_overdrive',
    name: 'Sobrecarga de Plasma',
    category: 'tech',
    description: 'Aumenta el daño base de todas las armas tecnológicas en un 12% por nivel.',
    level: 0,
    maxLevel: 5,
    costCredits: 200,
    costCores: 1,
    bonusType: 'damage',
    bonusValuePerLevel: 0.12
  },
  {
    id: 'recoil_stabilizer',
    name: 'Estabilizador de Cadencia',
    category: 'tech',
    description: 'Incrementa la velocidad de disparo del armamento tecnológico un 10% por nivel.',
    level: 0,
    maxLevel: 5,
    costCredits: 250,
    costCores: 1,
    bonusType: 'fire_rate',
    bonusValuePerLevel: 0.10
  },
  {
    id: 'exo_reinforcement',
    name: 'Blindaje Nano-Compuesto',
    category: 'tech',
    description: 'Aumenta la salud máxima de todo el escuadrón en +20 HP por nivel.',
    level: 0,
    maxLevel: 5,
    costCredits: 220,
    costCores: 1,
    bonusType: 'hp',
    bonusValuePerLevel: 20
  },
  {
    id: 'nature_resonance',
    name: 'Resonancia del Manto Ancestral',
    category: 'bio',
    description: 'Aumenta el daño de los poderes y espinas nativas en un 15% por nivel.',
    level: 0,
    maxLevel: 5,
    costCredits: 200,
    costCores: 1,
    bonusType: 'damage',
    bonusValuePerLevel: 0.15
  },
  {
    id: 'sap_potency',
    name: 'Savia Hiper-Nutricia',
    category: 'bio',
    description: 'Aumenta la curación y la duración de las pozas de savia un 20% por nivel.',
    level: 0,
    maxLevel: 5,
    costCredits: 260,
    costCores: 2,
    bonusType: 'synergy_multiplier',
    bonusValuePerLevel: 0.20
  },
  {
    id: 'crystal_hardness',
    name: 'Dureza de Cristal Sísmico',
    category: 'bio',
    description: 'Los monolitos de cristal y barreras duran más y reflejan 1 proyectil adicional.',
    level: 0,
    maxLevel: 5,
    costCredits: 280,
    costCores: 2,
    bonusType: 'hp',
    bonusValuePerLevel: 30
  },
  {
    id: 'hybrid_catalyst',
    name: 'Catalizador Bio-Tecnológico',
    category: 'synergy',
    description: 'Aumenta el daño de todos los combos de Sinergia (Refracción, Ignición, Bio-Electrólisis) un 25% por nivel.',
    level: 0,
    maxLevel: 5,
    costCredits: 350,
    costCores: 3,
    bonusType: 'synergy_multiplier',
    bonusValuePerLevel: 0.25
  },
  {
    id: 'cooldown_nanites',
    name: 'Sincronizador Sináptico',
    category: 'synergy',
    description: 'Reduce el tiempo de enfriamiento de todas las habilidades activas y definitivas un 8% por nivel.',
    level: 0,
    maxLevel: 5,
    costCredits: 320,
    costCores: 2,
    bonusType: 'cooldown',
    bonusValuePerLevel: 0.08
  }
];
