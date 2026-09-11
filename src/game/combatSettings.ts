import { CombatSettings } from '../types/game';

export const DEFAULT_COMBAT_SETTINGS: CombatSettings = {
  enemyDensity: 'tactical', // 'horde' (100%), 'tactical' (75%), 'light' (55%)
  resistance: 'standard', // 'reinforced' (-40% damage taken), 'standard', 'hardcore' (+30% damage taken)
  healthDrops: 'abundant', // 'abundant' (45%), 'normal' (28%), 'scarce' (12%)
  passiveRegen: true, // +5 HP/s when out of combat for 3.5s
  emergencyShield: true, // Second wind / Defibrillator once per run
  autoAim: true,
  perspective3D: true
};

const STORAGE_KEY = 'sinergia_combat_settings_v2';

export function getSavedCombatSettings(): CombatSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      return { ...DEFAULT_COMBAT_SETTINGS, ...JSON.parse(raw) };
    }
  } catch (e) {
    console.error('Failed to load combat settings', e);
  }
  return { ...DEFAULT_COMBAT_SETTINGS };
}

export function saveCombatSettings(settings: CombatSettings): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch (e) {
    console.error('Failed to save combat settings', e);
  }
}
