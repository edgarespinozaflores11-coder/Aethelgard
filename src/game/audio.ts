/**
 * Procedural Audio Synthesizer using Web Audio API
 * Generates all dynamic sound effects, ambient drones, and dynamic combat music without external asset dependencies.
 */

class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private isMuted: boolean = false;
  private musicInterval: any = null;
  private combatIntensity: number = 0; // 0 (calm) to 1 (frantic)

  public init() {
    if (this.ctx) return;
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.85;
      this.masterGain.connect(this.ctx.destination);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = 0.8;
      this.sfxGain.connect(this.masterGain);

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = 0.25;
      this.musicGain.connect(this.masterGain);

      if (this.ctx.state === 'suspended') {
        this.ctx.resume();
      }
      this.startAmbientMusic();
    } catch (e) {
      console.warn('AudioContext not supported or blocked:', e);
    }
  }

  public setMuted(muted: boolean) {
    this.isMuted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setValueAtTime(muted ? 0 : 0.85, this.ctx.currentTime);
    }
  }

  public toggleMute(): boolean {
    this.setMuted(!this.isMuted);
    return this.isMuted;
  }

  public getIsMuted(): boolean {
    return this.isMuted;
  }

  public setCombatIntensity(intensity: number) {
    this.combatIntensity = Math.max(0, Math.min(1, intensity));
  }

  private tNow(): number {
    return this.ctx ? this.ctx.currentTime : 0;
  }

  // --- Sound Effects ---

  public playLaserShot() {
    if (!this.ctx || this.isMuted) return;
    const t = this.tNow();
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(880, t);
    osc.frequency.exponentialRampToValueAtTime(180, t + 0.09);

    gain.gain.setValueAtTime(0.2, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.09);

    osc.connect(gain);
    gain.connect(this.sfxGain!);
    osc.start(t);
    osc.stop(t + 0.1);
  }

  public playPlasmaShot() {
    if (!this.ctx || this.isMuted) return;
    const t = this.tNow();
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(540, t);
    osc.frequency.exponentialRampToValueAtTime(120, t + 0.11);

    gain.gain.setValueAtTime(0.25, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.11);

    osc.connect(gain);
    gain.connect(this.sfxGain!);
    osc.start(t);
    osc.stop(t + 0.12);
    this.playNoise(0.06, 2400, 0.15, 'bandpass');
  }

  public playExplosion() {
    if (!this.ctx || this.isMuted) return;
    this.playNoise(0.35, 600, 0.5, 'lowpass');
    this.playTone(180, 0.25, 'sawtooth', 35, 0.4);
  }

  public playShotgun() {
    if (!this.ctx || this.isMuted) return;
    this.playNoise(0.18, 1200, 0.45, 'lowpass');
    this.playTone(160, 0.14, 'sawtooth', 60, 0.35);
  }

  public playGaussSniper() {
    if (!this.ctx || this.isMuted) return;
    const t = this.tNow();
    this.playTone(1200, 0.22, 'sine', 140, 0.4);
    this.playTone(440, 0.18, 'triangle', 80, 0.3);
    this.playNoise(0.12, 3500, 0.3, 'bandpass');
  }

  public playThornShot() {
    if (!this.ctx || this.isMuted) return;
    const t = this.tNow();
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(620, t);
    osc.frequency.exponentialRampToValueAtTime(400, t + 0.07);

    gain.gain.setValueAtTime(0.18, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.07);

    osc.connect(gain);
    gain.connect(this.sfxGain!);
    osc.start(t);
    osc.stop(t + 0.08);
  }

  public playSapBeam() {
    if (!this.ctx || this.isMuted) return;
    this.playTone(520, 0.1, 'triangle', 780, 0.15);
  }

  public playSeismicImpact() {
    if (!this.ctx || this.isMuted) return;
    this.playTone(90, 0.3, 'sine', 30, 0.5);
    this.playNoise(0.25, 400, 0.45, 'lowpass');
  }

  public playHit() {
    if (!this.ctx || this.isMuted) return;
    this.playNoise(0.04, 3200, 0.18, 'highpass');
  }

  public playEnemyExplode() {
    if (!this.ctx || this.isMuted) return;
    this.playNoise(0.2, 800, 0.35, 'lowpass');
    this.playTone(220, 0.18, 'sawtooth', 45, 0.25);
  }

  public playBossExplosion() {
    if (!this.ctx || this.isMuted) return;
    this.playNoise(0.7, 500, 0.6, 'lowpass');
    this.playTone(150, 0.6, 'sawtooth', 25, 0.5);
    setTimeout(() => {
      this.playNoise(0.5, 900, 0.5, 'bandpass');
      this.playTone(320, 0.4, 'triangle', 60, 0.4);
    }, 150);
  }

  public playSynergyCombo() {
    if (!this.ctx || this.isMuted) return;
    // Harmonic high-tech natural chord fanfare
    const chords = [523.25, 659.25, 783.99, 1046.5]; // C5, E5, G5, C6
    chords.forEach((freq, idx) => {
      setTimeout(() => {
        this.playTone(freq, 0.35, 'triangle', freq * 1.05, 0.25);
      }, idx * 45);
    });
    this.playNoise(0.18, 4500, 0.25, 'bandpass');
  }

  public playAbilityCast(type: string) {
    if (!this.ctx || this.isMuted) return;
    switch (type) {
      case 'plasma':
        this.playTone(300, 0.25, 'sawtooth', 850, 0.3);
        this.playNoise(0.2, 2000, 0.3, 'highpass');
        break;
      case 'crystal':
        this.playTone(880, 0.4, 'sine', 1320, 0.35);
        this.playTone(1100, 0.35, 'triangle', 1650, 0.25);
        break;
      case 'spores':
        this.playNoise(0.3, 1400, 0.35, 'bandpass');
        this.playTone(280, 0.25, 'sine', 120, 0.2);
        break;
      case 'sap':
        this.playTone(440, 0.3, 'sine', 660, 0.3);
        this.playTone(550, 0.35, 'triangle', 880, 0.25);
        break;
      default:
        this.playTone(600, 0.2, 'triangle', 900, 0.25);
    }
  }

  public playUltimateCast() {
    if (!this.ctx || this.isMuted) return;
    this.playTone(110, 0.6, 'sawtooth', 440, 0.5);
    this.playNoise(0.4, 2500, 0.4, 'bandpass');
    setTimeout(() => {
      [659.25, 830.61, 987.77, 1318.51].forEach((f, i) => {
        setTimeout(() => this.playTone(f, 0.4, 'triangle', f * 0.9, 0.3), i * 50);
      });
    }, 120);
  }

  public playCoreWarning() {
    if (!this.ctx || this.isMuted) return;
    this.playTone(800, 0.12, 'square', 400, 0.3);
  }

  public playVictoryFanfare() {
    if (!this.ctx || this.isMuted) return;
    const notes = [392, 523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => {
      setTimeout(() => {
        this.playTone(n, 0.45, 'triangle', undefined, 0.35);
      }, i * 110);
    });
  }

  public playDefeatSound() {
    if (!this.ctx || this.isMuted) return;
    const notes = [440, 370, 311, 220, 155];
    notes.forEach((n, i) => {
      setTimeout(() => {
        this.playTone(n, 0.4, 'sawtooth', n * 0.85, 0.3);
      }, i * 140);
    });
  }

  public playButtonClick() {
    if (!this.ctx || this.isMuted) return;
    this.playTone(700, 0.04, 'sine', 950, 0.15);
  }

  public playUpgradeSuccess() {
    if (!this.ctx || this.isMuted) return;
    this.playTone(440, 0.12, 'triangle', 880, 0.25);
    setTimeout(() => {
      this.playTone(880, 0.25, 'sine', 1320, 0.3);
    }, 80);
  }

  public playHealChime() {
    if (!this.ctx || this.isMuted) return;
    const notes = [523.25, 659.25, 783.99, 1046.5]; // C-E-G-C ascending celestial harmony
    notes.forEach((freq, idx) => {
      setTimeout(() => {
        this.playTone(freq, 0.32, 'sine', freq * 1.02, 0.22);
      }, idx * 60);
    });
  }

  public playNanitePickup() {
    if (!this.ctx || this.isMuted) return;
    this.playTone(659.25, 0.18, 'sine', 1046.5, 0.25);
    setTimeout(() => {
      this.playTone(1318.5, 0.14, 'triangle', 1567.98, 0.2);
    }, 45);
  }

  public playEmergencyRevive() {
    if (!this.ctx || this.isMuted) return;
    this.playTone(320, 0.4, 'sawtooth', 880, 0.35);
    setTimeout(() => {
      this.playTone(880, 0.5, 'sine', 1760, 0.3);
    }, 120);
  }

  // --- Synthesis Helpers ---

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    slideToFreq?: number,
    vol: number = 0.3
  ) {
    if (!this.ctx || this.isMuted) return;
    const t = this.tNow();
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideToFreq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideToFreq), t + duration);
    }
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(vol, t + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);

    osc.connect(gain);
    gain.connect(this.sfxGain!);
    osc.start(t);
    osc.stop(t + duration + 0.02);
  }

  private playNoise(
    duration: number,
    cutoffFreq: number = 2000,
    vol: number = 0.3,
    filterType: BiquadFilterType = 'lowpass'
  ) {
    if (!this.ctx || this.isMuted) return;
    const t = this.tNow();
    const bufferSize = Math.max(1, Math.floor(this.ctx.sampleRate * duration));
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufferSize, 1.8);
    }

    const src = this.ctx.createBufferSource();
    src.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(cutoffFreq, t);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain!);

    src.start(t);
  }

  // --- Dynamic Procedural Music Generator ---

  private startAmbientMusic() {
    if (this.musicInterval) return;
    // Cyber-Nature soundtrack bass & atmospheric arpeggio
    const bassScale = [65.41, 73.42, 82.41, 98.0, 110.0]; // C2, D2, E2, G2, A2
    const leadScale = [261.63, 329.63, 392.0, 493.88, 523.25, 659.25]; // C4, E4, G4, B4, C5, E5

    let step = 0;
    this.musicInterval = setInterval(() => {
      if (!this.ctx || this.isMuted) return;
      const t = this.tNow();

      // Ambient Bass Drone every 4 beats
      if (step % 4 === 0) {
        const bassFreq = bassScale[Math.floor(step / 4) % bassScale.length];
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.value = bassFreq;

        const filter = this.ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = 220 + this.combatIntensity * 400;

        gain.gain.setValueAtTime(0.001, t);
        gain.gain.linearRampToValueAtTime(0.2 + this.combatIntensity * 0.15, t + 0.1);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 1.8);

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(this.musicGain!);
        osc.start(t);
        osc.stop(t + 1.9);
      }

      // Arpeggiated melody (frequency increases with combat intensity)
      if (Math.random() < 0.6 + this.combatIntensity * 0.3) {
        const leadFreq = leadScale[step % leadScale.length];
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.value = leadFreq;

        gain.gain.setValueAtTime(0.0001, t);
        gain.gain.linearRampToValueAtTime(0.09 + this.combatIntensity * 0.08, t + 0.04);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.35);

        osc.connect(gain);
        gain.connect(this.musicGain!);
        osc.start(t);
        osc.stop(t + 0.4);
      }

      step++;
    }, 450);
  }
}

export const sound = new SoundEngine();
