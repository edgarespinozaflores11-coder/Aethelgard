export interface ControlPosition {
  xPercent: number; // 0 - 100 percentage of screen width
  yPercent: number; // 0 - 100 percentage of screen height
  size: number;     // diameter in px (between 56px and 145px)
}

export interface TouchControlsConfig {
  enabled: boolean;
  opacity: number; // 0.3 to 1.0 (default: 0.75)
  move: ControlPosition;
  attack: ControlPosition;
}

export const DEFAULT_TOUCH_CONTROLS: TouchControlsConfig = {
  enabled: true,
  opacity: 0.75,
  move: {
    xPercent: 15,
    yPercent: 82,
    size: 86
  },
  attack: {
    xPercent: 85,
    yPercent: 82,
    size: 86
  }
};

export const SIZE_PRESETS = [
  { label: 'P', name: 'Pequeño', size: 66 },
  { label: 'M', name: 'Normal', size: 86 },
  { label: 'G', name: 'Grande', size: 108 },
  { label: 'XL', name: 'Extra', size: 130 }
];

const STORAGE_KEY = 'sinergia_touch_controls_v3';

export function getSavedTouchControls(): TouchControlsConfig {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        enabled: parsed.enabled !== undefined ? parsed.enabled : true,
        opacity: typeof parsed.opacity === 'number' ? parsed.opacity : 0.75,
        move: {
          xPercent: typeof parsed.move?.xPercent === 'number' ? Math.max(5, Math.min(95, parsed.move.xPercent)) : 15,
          yPercent: typeof parsed.move?.yPercent === 'number' ? Math.max(5, Math.min(95, parsed.move.yPercent)) : 82,
          size: typeof parsed.move?.size === 'number' ? Math.max(56, Math.min(145, parsed.move.size)) : 86
        },
        attack: {
          xPercent: typeof parsed.attack?.xPercent === 'number' ? Math.max(5, Math.min(95, parsed.attack.xPercent)) : 85,
          yPercent: typeof parsed.attack?.yPercent === 'number' ? Math.max(5, Math.min(95, parsed.attack.yPercent)) : 82,
          size: typeof parsed.attack?.size === 'number' ? Math.max(56, Math.min(145, parsed.attack.size)) : 86
        }
      };
    }
  } catch (e) {
    console.error('Failed to load touch control settings:', e);
  }
  return { ...DEFAULT_TOUCH_CONTROLS };
}

export function saveTouchControls(config: TouchControlsConfig): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
  } catch (e) {
    console.error('Failed to save touch control settings:', e);
  }
}

export function resetTouchControls(): TouchControlsConfig {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch (e) {
    console.error('Failed to reset touch control settings:', e);
  }
  return { ...DEFAULT_TOUCH_CONTROLS };
}
