export type Faction = 'human' | 'native' | 'enemy';
export type CharacterRole = 'Asalto' | 'Tanque' | 'Control' | 'Apoyo' | 'Explorador' | 'Coloso';

export interface Ability {
  id: string;
  name: string;
  description: string;
  icon: string;
  cooldown: number; // in seconds
  comboType: 'plasma' | 'bullet' | 'laser' | 'spores' | 'crystal' | 'sap' | 'seismic';
  sound: string;
}

export interface CharacterDef {
  id: string;
  name: string;
  title: string;
  faction: Faction;
  role: CharacterRole;
  avatarColor: string;
  accentColor: string;
  bio: string;
  baseHp: number;
  baseSpeed: number;
  baseDamage: number;
  weaponName: string;
  weaponType: 'rapid_plasma' | 'heavy_shotgun' | 'sniper_gauss' | 'homing_thorn' | 'sap_beam' | 'seismic_strike';
  fireRate: number; // ms between shots
  activeAbility: Ability;
  ultimateAbility: Ability;
  passiveDescription: string;
  passiveSynergyType: 'tech_ignite' | 'tech_refract' | 'tech_amplify' | 'bio_root' | 'bio_heal' | 'bio_crystal';
}

export interface PlayerSquadMember {
  defId: string;
  level: number;
  currentHp: number;
  maxHp: number;
  activeCdRemaining: number;
  ultCharge: number; // 0 to 100
  isAlive: boolean;
}

export interface MissionDef {
  id: string;
  title: string;
  subtitle: string;
  type: 'defense' | 'sabotage' | 'escort' | 'boss_hunt' | 'survival';
  difficulty: 1 | 2 | 3 | 4 | 5;
  rewardCredits: number;
  rewardCores: number;
  description: string;
  briefing: string;
  objectives: string[];
  worldSize: { width: number; height: number };
  theme: 'sacred_forest' | 'crystal_valley' | 'cyber_outpost' | 'molten_core' | 'mars_red_plains';
  unlocked: boolean;
  completed: boolean;
  highScore?: number;
}

export interface CombatStats {
  enemiesKilled: number;
  damageDealt: number;
  damageTaken: number;
  combosTriggered: number;
  synergiesUsed: number;
  timeSurvivedSeconds: number;
}

export interface UpgradeItem {
  id: string;
  name: string;
  category: 'tech' | 'bio' | 'synergy';
  description: string;
  level: number;
  maxLevel: number;
  costCredits: number;
  costCores: number;
  bonusType: 'damage' | 'fire_rate' | 'hp' | 'cooldown' | 'synergy_multiplier' | 'move_speed';
  bonusValuePerLevel: number;
}

export interface SynergyComboEvent {
  name: string;
  description: string;
  x: number;
  y: number;
  color: string;
  time: number;
}

export type TacticalOrder = 'free' | 'focus_fire' | 'defend' | 'unleash_synergy';

export type EnemyDensityOption = 'horde' | 'tactical' | 'light';
export type ResistanceOption = 'reinforced' | 'standard' | 'hardcore';
export type HealthDropOption = 'abundant' | 'normal' | 'scarce';

export interface CombatSettings {
  enemyDensity: EnemyDensityOption; // 'horde' (100%), 'tactical' (75%), 'light' (55%)
  resistance: ResistanceOption; // 'reinforced' (-40% damage taken), 'standard', 'hardcore' (+30% damage taken)
  healthDrops: HealthDropOption; // 'abundant' (45%), 'normal' (28%), 'scarce' (12%)
  passiveRegen: boolean; // slowly regens health out of combat
  emergencyShield: boolean; // prevents 1 lethal blow and grants invulnerability & second wind
  autoAim: boolean;
  perspective3D: boolean; // 2.5D Brawl Stars isometric/tilted perspective
}

export interface HealthPickup {
  id: string;
  x: number;
  y: number;
  healAmount: number;
  life: number;
  maxLife: number;
  type: 'health_nanite' | 'shield_cell';
}
