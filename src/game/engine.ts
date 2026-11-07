import { CharacterDef, MissionDef, PlayerSquadMember, TacticalOrder, CombatStats, UpgradeItem, CombatSettings, HealthPickup } from '../types/game';
import { CHARACTERS } from './characters';
import { checkSynergyInteraction } from './synergies';
import { sound } from './audio';
import { drawProceduralCharacter, drawProceduralEnemy } from './characterRenderer';
import { getSavedCombatSettings, saveCombatSettings } from './combatSettings';
import portalSpriteUrl from '../assets/images/portal_vortex.png';

export interface Projectile {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  damage: number;
  owner: 'player' | 'ally' | 'enemy';
  ownerCharId?: string;
  color: string;
  type: 'plasma' | 'bullet' | 'laser' | 'thorn' | 'sap_beam' | 'seismic';
  life: number;
  maxLife: number;
  piercesLeft?: number;
  isRefracted?: boolean;
  targetEnemyId?: string;
}

export interface EnemyEntity {
  id: string;
  type: 'drone' | 'soldier' | 'tank' | 'sniper' | 'miniboss' | 'boss_behemoth' | 'generator';
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  hp: number;
  maxHp: number;
  speed: number;
  color: string;
  damage: number;
  fireCooldown: number;
  fireTimer: number;
  isRanged: boolean;
  range: number;
  laserAimTimer?: number;
  laserAimTarget?: { x: number; y: number };
  isRooted: boolean;
  rootTimer: number;
  isSapCovered: boolean;
  sapTimer: number;
  isMarkedByDrone: boolean;
  markTimer: number;
  rotation: number;
  flashTimer: number;
  shieldHp?: number;
  maxShieldHp?: number;
  isKamikaze?: boolean;
  fuseArmed?: boolean;
  fuseTimer?: number;
  hasDetonated?: boolean;
}

export interface PlacedStructure {
  id: string;
  type: 'crystal_wall' | 'holo_shield' | 'sap_pool' | 'turret' | 'emp_zone' | 'sentry_turret' | 'plasma_mine' | 'repair_drone';
  x: number;
  y: number;
  radius: number;
  hp?: number;
  maxHp?: number;
  lifeTimer: number;
  maxLife: number;
  ownerId?: string;
  color: string;
  rotation?: number;
  fireCooldown?: number;
  fireTimer?: number;
  healTimer?: number;
  isTriggered?: boolean;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  radius: number;
  life: number;
  maxLife: number;
}

export interface FloatingText {
  id: string;
  text: string;
  x: number;
  y: number;
  color: string;
  fontSize: number;
  life: number;
  maxLife: number;
  isCombo?: boolean;
}

export interface MountainDef {
  x: number;
  y: number;
  radiusX: number;
  radiusY: number;
  rotation: number;
  height: number;
  baseColor: string;
  peakColor: string;
  ridges: { x1: number; y1: number; x2: number; y2: number }[];
}

export interface ObjectiveCore {
  id: string;
  x: number;
  y: number;
  radius: number;
  hp: number;
  maxHp: number;
  name: string;
  sectorIndex: number;
  isDefended: boolean;
  isActive: boolean;
  wavesTotal: number;
  wavesCompleted: number;
}

export interface ExtractionPortal {
  x: number;
  y: number;
  radius: number;
  isOpen: boolean;
  chargeTimer: number;
  pulseAngle: number;
}

export interface EscortTitan {
  x: number;
  y: number;
  radius: number;
  hp: number;
  maxHp: number;
  targetX: number;
  targetY: number;
  speed: number;
  waypoints: { x: number; y: number }[];
  currentWaypointIdx: number;
  healCooldown: number;
  healTimer: number;
  healPulseAnim: number;
}

export class GameEngine {
  public canvas: HTMLCanvasElement;
  public ctx: CanvasRenderingContext2D;
  public mission: MissionDef;
  public squadMembers: PlayerSquadMember[];
  public leaderIndex: number = 0;
  public upgrades: UpgradeItem[];
  
  // Game Entities
  public playerPos = { x: 1400, y: 1200, vx: 0, vy: 0 };
  public playerWalkCycle = 0;
  public playerRecoil = 0;
  public playerFacingAngle = 0;
  public allies: {
    charDef: CharacterDef;
    memberState: PlayerSquadMember;
    x: number;
    y: number;
    vx: number;
    vy: number;
    targetX: number;
    targetY: number;
    fireTimer: number;
    invulnTimer: number;
    walkCycle: number;
    recoil: number;
    aimAngle: number;
  }[] = [];
  public enemies: EnemyEntity[] = [];
  public projectiles: Projectile[] = [];
  public structures: PlacedStructure[] = [];
  public particles: Particle[] = [];
  public floatingTexts: FloatingText[] = [];
  public cores: ObjectiveCore[] = [];
  public selectedCoreId: string | null = null;
  public extractionPortal: ExtractionPortal | null = null;
  public escortTitan: EscortTitan | null = null;
  public mountains: MountainDef[] = [];
  public healthPickups: HealthPickup[] = [];
  public emergencyShieldAvailable: boolean = true;
  public timeSinceLastDamageTaken: number = 10;
  public combatSettings: CombatSettings = getSavedCombatSettings();
  public is3DMode: boolean = false;
  public survivalTimeRemaining: number = 60;
  public survivalTargetTime: number = 60;
  private lastSurvivalMilestoneAnnounced: number = 60;

  // Boss state
  public bossState: {
    phase: number;
    attackPatternTimer: number;
    shieldDrones: { x: number; y: number; angle: number; hp: number }[];
  } | null = null;

  // Camera & Viewport
  public camera = { x: 1400, y: 1200 };
  public cameraTarget: { x: number; y: number } | null = null;
  public previewedCoreId: string | null = null;
  public screenShake = 0;
  public globalTime = 0;

  // Controls & Inputs
  public moveInput = { x: 0, y: 0 };
  public aimInput = { active: false, x: 0, y: 0 };
  public isAttacking = false;
  public isMouseDown = false;
  public mousePos = { x: 0, y: 0 };
  public playerFireTimer = 0;
  public playerInvulnTimer = 0;
  private wavePickupsDropped = 0;
  private survivalPickupCooldown = 0;

  // Orders & State
  public tacticalOrder: TacticalOrder = 'free';
  public orderTimer = 0;
  public synergyOrderCdRemaining = 0;
  public corePrepTimer = 0;
  public currentWave = 1;
  public maxWaves = 3;
  public waveSpawnTimer = 0;
  public enemiesToSpawnInWave = 0;
  public waveActive = false;
  public isGameOver = false;
  public isVictory = false;
  public isPaused = false;
  public waitingForCoreSelection = false;
  public scrap = 150; // Tactical Scrap Currency for deploying fortifications
  public maxScrap = 500;
  public selectedDefenseType: 'sentry_turret' | 'plasma_mine' | 'repair_drone' | null = null;

  // Stats
  public stats: CombatStats = {
    enemiesKilled: 0,
    damageDealt: 0,
    damageTaken: 0,
    combosTriggered: 0,
    synergiesUsed: 0,
    timeSurvivedSeconds: 0
  };

  private animationFrameId: number | null = null;
  private lastTimestamp: number = 0;
  public onStateChange?: () => void;
  private portalImg: HTMLImageElement | null = null;

  constructor(
    canvas: HTMLCanvasElement,
    mission: MissionDef,
    squadDefs: CharacterDef[],
    upgrades: UpgradeItem[]
  ) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d')!;
    this.mission = mission;
    this.upgrades = upgrades;

    if (typeof window !== 'undefined') {
      this.portalImg = new Image();
      this.portalImg.src = portalSpriteUrl;
    }

    this.squadMembers = squadDefs.map(def => ({
      defId: def.id,
      level: 1,
      currentHp: this.getUpgradedHp(def.baseHp),
      maxHp: this.getUpgradedHp(def.baseHp),
      activeCdRemaining: 0,
      ultCharge: 30,
      isAlive: true
    }));

    this.initWorld();
  }

  private getUpgradedDamage(baseDmg: number): number {
    const upgrade = this.upgrades.find(u => u.id === 'plasma_overdrive' || u.id === 'nature_resonance');
    const mult = 1 + (upgrade ? upgrade.level * upgrade.bonusValuePerLevel : 0);
    return Math.round(baseDmg * mult);
  }

  private getUpgradedHp(baseHp: number): number {
    const hpUpgrade = this.upgrades.find(u => u.id === 'exo_reinforcement');
    const extra = hpUpgrade ? hpUpgrade.level * hpUpgrade.bonusValuePerLevel : 0;
    return baseHp + extra;
  }

  private getSynergyMultiplier(): number {
    const synUpgrade = this.upgrades.find(u => u.id === 'hybrid_catalyst');
    return 1 + (synUpgrade ? synUpgrade.level * synUpgrade.bonusValuePerLevel : 0);
  }

  private getCooldownMultiplier(): number {
    const cdUpgrade = this.upgrades.find(u => u.id === 'cooldown_nanites');
    return Math.max(0.4, 1 - (cdUpgrade ? cdUpgrade.level * cdUpgrade.bonusValuePerLevel : 0));
  }

  private initWorld() {
    const W = this.mission.worldSize.width;
    const H = this.mission.worldSize.height;

    this.playerPos = { x: W / 2, y: H / 2, vx: 0, vy: 0 };
    this.camera.x = this.playerPos.x;
    this.camera.y = this.playerPos.y;

    // Generate Mars Mountains & Rock Formations
    this.generateMountains(W, H);

    // Setup Allies
    this.allies = [];
    for (let i = 1; i < this.squadMembers.length; i++) {
      const member = this.squadMembers[i];
      const charDef = CHARACTERS.find(c => c.id === member.defId)!;
      const angle = (i * Math.PI) / 2;
      const offX = Math.cos(angle) * 60;
      const offY = Math.sin(angle) * 60;

      this.allies.push({
        charDef,
        memberState: member,
        x: this.playerPos.x + offX,
        y: this.playerPos.y + offY,
        vx: 0,
        vy: 0,
        targetX: this.playerPos.x + offX,
        targetY: this.playerPos.y + offY,
        fireTimer: 0,
        invulnTimer: 0,
        walkCycle: 0,
        recoil: 0,
        aimAngle: 0
      });
    }

    // Extraction Portal at Center of Map
    this.extractionPortal = {
      x: W / 2,
      y: H / 2,
      radius: 55,
      isOpen: false,
      chargeTimer: 0,
      pulseAngle: 0
    };

    // Setup Mission Objectives
    if (this.mission.type === 'defense') {
      // 3 distinct cores spread far across the Martian map
      this.cores = [
        {
          id: 'core_norte',
          name: 'Núcleo Óxido Norte',
          sectorIndex: 1,
          x: W / 2,
          y: H * 0.22,
          radius: 34,
          hp: 400,
          maxHp: 400,
          isDefended: false,
          isActive: false,
          wavesTotal: 2,
          wavesCompleted: 0
        },
        {
          id: 'core_oeste',
          name: 'Núcleo Cráter Oeste',
          sectorIndex: 2,
          x: W * 0.22,
          y: H * 0.72,
          radius: 34,
          hp: 400,
          maxHp: 400,
          isDefended: false,
          isActive: false,
          wavesTotal: 2,
          wavesCompleted: 0
        },
        {
          id: 'core_este',
          name: 'Núcleo Cañón Este',
          sectorIndex: 3,
          x: W * 0.78,
          y: H * 0.72,
          radius: 34,
          hp: 400,
          maxHp: 400,
          isDefended: false,
          isActive: false,
          wavesTotal: 2,
          wavesCompleted: 0
        }
      ];
      this.waitingForCoreSelection = true;
      this.moveInput = { x: 0, y: 0 };
      this.aimInput = { active: false, x: 0, y: 0 };
      this.isAttacking = false;
      this.isMouseDown = false;
      this.waveActive = false;
      this.addFloatingText('SELECCIONA EL PRIMER NÚCLEO A DEFENDER', this.playerPos.x, this.playerPos.y - 60, '#ff9d42', 20, true);
    } else if (this.mission.type === 'sabotage') {
      // Create 3 Enemy Generators in Martian Outposts (Cañones Marcianos - Marcados en Dorado)
      const genPositions = [
        { x: W * 0.25, y: H * 0.25 },
        { x: W * 0.75, y: H * 0.25 },
        { x: W * 0.5, y: H * 0.8 }
      ];
      genPositions.forEach((pos, idx) => {
        this.enemies.push({
          id: `generator_${idx + 1}`,
          type: 'generator',
          x: pos.x,
          y: pos.y,
          vx: 0,
          vy: 0,
          radius: 46,
          hp: 1600,
          maxHp: 1600,
          speed: 0,
          color: '#ffd700',
          damage: 22,
          fireCooldown: 1800,
          fireTimer: 1000 + idx * 500,
          isRanged: true,
          range: 300,
          isRooted: true,
          rootTimer: 9999,
          isSapCovered: false,
          sapTimer: 0,
          isMarkedByDrone: false,
          markTimer: 0,
          rotation: 0,
          flashTimer: 0,
          shieldHp: 800,
          maxShieldHp: 800
        });
      });
      this.addFloatingText('🎯 OBJETIVO: DESTRUYE LOS 3 CAÑONES MARCIANOS (EN DORADO EN EL MAPA)', this.playerPos.x, this.playerPos.y - 60, '#ffd700', 18, true);
      this.startNextWave();
    } else if (this.mission.type === 'escort') {
      const diffScale = 1 + (this.mission.difficulty - 1) * 0.25;
      const titanHp = Math.round(3400 * diffScale);
      this.escortTitan = {
        x: W * 0.15,
        y: H / 2,
        radius: 46,
        hp: titanHp,
        maxHp: titanHp,
        targetX: W * 0.85,
        targetY: H / 2,
        speed: 34,
        healCooldown: 7.0,
        healTimer: 7.0,
        healPulseAnim: 0,
        waypoints: [
          { x: W * 0.15, y: H / 2 },
          { x: W * 0.35, y: H * 0.3 },
          { x: W * 0.65, y: H * 0.7 },
          { x: W * 0.85, y: H / 2 }
        ],
        currentWaypointIdx: 0
      };
      this.addFloatingText('🛡️ ESCOLTA AL TITÁN (3400 HP - EMITE ONDAS DE CURACIÓN CADA 7s)', this.playerPos.x, this.playerPos.y - 60, '#2ed573', 18, true);
      this.startNextWave();
    } else if (this.mission.type === 'boss_hunt') {
      this.spawnBoss();
      this.startNextWave();
    } else if (this.mission.type === 'survival') {
      this.survivalTimeRemaining = 60;
      this.survivalTargetTime = 60;
      this.lastSurvivalMilestoneAnnounced = 60;
      this.addFloatingText('⏱️ OBJETIVO: ¡SOBREVIVE 1:00 MINUTO PARA GANAR!', this.playerPos.x, this.playerPos.y - 60, '#ffd700', 20, true);
      this.startNextWave();
    } else {
      this.startNextWave();
    }
  }

  private generateMountains(worldW: number, worldH: number) {
    this.mountains = [];
    const count = 16;
    for (let i = 0; i < count; i++) {
      const x = (0.1 + Math.random() * 0.8) * worldW;
      const y = (0.1 + Math.random() * 0.8) * worldH;
      // Keep center portal and starting area clear
      if (Math.hypot(x - worldW / 2, y - worldH / 2) < 320) continue;

      const radiusX = 60 + Math.random() * 70;
      const radiusY = 40 + Math.random() * 50;
      const rotation = Math.random() * Math.PI;
      const height = 40 + Math.random() * 30;

      const ridges = [];
      for (let r = 0; r < 4; r++) {
        ridges.push({
          x1: (Math.random() - 0.5) * radiusX * 0.8,
          y1: (Math.random() - 0.5) * radiusY * 0.8,
          x2: (Math.random() - 0.5) * radiusX * 1.1,
          y2: (Math.random() - 0.5) * radiusY * 1.1
        });
      }

      this.mountains.push({
        x,
        y,
        radiusX,
        radiusY,
        rotation,
        height,
        baseColor: '#6e230d',
        peakColor: '#d65b27',
        ridges
      });
    }
  }

  // --- Player Selecting Core to Defend ---
  public previewCore(coreId: string | null) {
    this.previewedCoreId = coreId;
    if (!coreId) {
      this.cameraTarget = null;
      if (this.onStateChange) this.onStateChange();
      return;
    }
    const core = this.cores.find(c => c.id === coreId);
    if (core) {
      this.cameraTarget = { x: core.x, y: core.y };
      // Move camera directly towards the core immediately for responsive instant feedback
      this.camera.x = core.x;
      this.camera.y = core.y;
    }
    if (this.onStateChange) this.onStateChange();
  }

  public selectCoreToDefend(coreId: string) {
    const core = this.cores.find(c => c.id === coreId);
    if (!core || core.isDefended || core.hp <= 0) return;

    this.previewedCoreId = null;
    this.cameraTarget = null; // Return camera smoothly to player

    // Deselect other cores
    this.cores.forEach(c => (c.isActive = false));
    core.isActive = true;
    this.selectedCoreId = core.id;
    this.waitingForCoreSelection = false;

    // 25-second preparation timer before enemies spawn
    this.corePrepTimer = 25.0;
    this.waveActive = false;
    this.enemiesToSpawnInWave = 0;
    this.currentWave = 1;
    this.maxWaves = core.wavesTotal;
    // Grant tactical scrap for fortifications
    this.scrap = Math.min(this.maxScrap, this.scrap + 100);

    this.addFloatingText(`★ ${core.name.toUpperCase()} ACTIVADO (DORADO) ★`, core.x, core.y - 70, '#ffd700', 22, true);
    this.addFloatingText(`¡PREPARACIÓN: 25s! +100 CHATARRA TÁCTICA`, this.playerPos.x, this.playerPos.y - 50, '#ffb454', 18, true);
    sound.playAbilityCast('crystal');
  }

  // --- Tactical Defenses Deployment (Tower Defense System) ---
  public getDefenseCost(type: 'sentry_turret' | 'plasma_mine' | 'repair_drone'): number {
    switch (type) {
      case 'sentry_turret': return 60;
      case 'plasma_mine': return 35;
      case 'repair_drone': return 75;
      default: return 50;
    }
  }

  public deployDefenseStructure(type: 'sentry_turret' | 'plasma_mine' | 'repair_drone', targetX?: number, targetY?: number): boolean {
    const cost = this.getDefenseCost(type);
    if (this.scrap < cost) {
      this.addFloatingText('¡CHATARRA INSUFICIENTE!', this.playerPos.x, this.playerPos.y - 45, '#ff4757', 16, true);
      sound.playAbilityCast('bullet');
      return false;
    }

    const deployX = targetX !== undefined ? targetX : this.playerPos.x;
    const deployY = targetY !== undefined ? targetY : this.playerPos.y;

    this.scrap -= cost;

    if (type === 'sentry_turret') {
      this.structures.push({
        id: `sentry_${Date.now()}_${Math.random()}`,
        type: 'sentry_turret',
        x: deployX,
        y: deployY,
        radius: 18,
        hp: 220,
        maxHp: 220,
        lifeTimer: 0,
        maxLife: 65, // Lasts 65 seconds
        color: '#ff9d42',
        rotation: 0,
        fireCooldown: 0.22,
        fireTimer: 0
      });
      this.addFloatingText('TORRETA CENTINELA DESPLEGADA', deployX, deployY - 35, '#ff9d42', 16, true);
      sound.playAbilityCast('laser');
    } else if (type === 'plasma_mine') {
      this.structures.push({
        id: `mine_${Date.now()}_${Math.random()}`,
        type: 'plasma_mine',
        x: deployX,
        y: deployY,
        radius: 35, // Trigger radius
        hp: 1,
        lifeTimer: 0,
        maxLife: 90,
        color: '#ff4757',
        isTriggered: false
      });
      this.addFloatingText('MINA DE PLASMA ARMADA', deployX, deployY - 35, '#ff4757', 16, true);
      sound.playAbilityCast('bullet');
    } else if (type === 'repair_drone') {
      this.structures.push({
        id: `drone_${Date.now()}_${Math.random()}`,
        type: 'repair_drone',
        x: deployX,
        y: deployY,
        radius: 120, // Aura radius
        hp: 160,
        maxHp: 160,
        lifeTimer: 0,
        maxLife: 55,
        color: '#2ed573',
        healTimer: 0
      });
      this.addFloatingText('DRON REPARADOR ACTIVO', deployX, deployY - 35, '#2ed573', 16, true);
      sound.playAbilityCast('sap');
    }

    if (this.onStateChange) this.onStateChange();
    return true;
  }

  public skipCorePreparation() {
    if (this.corePrepTimer > 0) {
      this.corePrepTimer = 0;
      this.startNextWave();
      sound.playBossExplosion();
      const activeCore = this.cores.find(c => c.isActive && c.hp > 0);
      const targetX = activeCore ? activeCore.x : this.playerPos.x;
      const targetY = activeCore ? activeCore.y : this.playerPos.y;
      this.addFloatingText('¡ASALTO INICIADO! ¡DEFIENDE EL NÚCLEO!', targetX, targetY - 60, '#ff4757', 20, true);
    }
  }

  private spawnBoss() {
    const W = this.mission.worldSize.width;
    const diffScale = 1 + (this.mission.difficulty - 1) * 0.3;
    
    this.enemies.push({
      id: 'boss_behemoth_1',
      type: 'boss_behemoth',
      x: W / 2,
      y: 450,
      vx: 0,
      vy: 0,
      radius: 65,
      hp: Math.round(2400 * diffScale),
      maxHp: Math.round(2400 * diffScale),
      speed: 48,
      color: '#ff2d55',
      damage: Math.round(44 * diffScale),
      fireCooldown: 1000,
      fireTimer: 400,
      isRanged: true,
      range: 550,
      isRooted: false,
      rootTimer: 0,
      isSapCovered: false,
      sapTimer: 0,
      isMarkedByDrone: false,
      markTimer: 0,
      rotation: 0,
      flashTimer: 0,
      shieldHp: Math.round(600 * diffScale),
      maxShieldHp: Math.round(600 * diffScale)
    });

    this.bossState = {
      phase: 1,
      attackPatternTimer: 0,
      shieldDrones: [
        { x: W / 2 - 95, y: 450, angle: 0, hp: 130 },
        { x: W / 2 + 95, y: 450, angle: Math.PI, hp: 130 },
        { x: W / 2, y: 450 - 95, angle: Math.PI / 2, hp: 130 },
        { x: W / 2, y: 450 + 95, angle: (3 * Math.PI) / 2, hp: 130 }
      ]
    };
  }

  public updateCombatSettings(newSettings: Partial<CombatSettings>) {
    this.combatSettings = { ...this.combatSettings, ...newSettings };
    saveCombatSettings(this.combatSettings);
    if (this.onStateChange) this.onStateChange();
  }

  private getEffectiveIncomingDamage(baseDmg: number): number {
    let mult = 1.0;
    if (this.combatSettings.resistance === 'reinforced') {
      mult = 0.6; // 40% damage reduction
    } else if (this.combatSettings.resistance === 'hardcore') {
      mult = 1.3; // 30% extra damage
    }
    return Math.max(1, Math.round(baseDmg * mult));
  }

  public startNextWave() {
    this.waveActive = true;
    this.wavePickupsDropped = 0; // Reset exact drop limit count per wave
    let densityMult = 0.75;
    if (this.combatSettings.enemyDensity === 'horde') densityMult = 1.0;
    else if (this.combatSettings.enemyDensity === 'light') densityMult = 0.55;

    const baseCount = 8 + this.currentWave * 5 + this.mission.difficulty * 4;
    const count = Math.max(5, Math.round(baseCount * densityMult));
    this.enemiesToSpawnInWave = count;
    this.waveSpawnTimer = 200;
    
    this.addFloatingText(`¡OLEADA ${this.currentWave} INICIADA! (${count} ENEMIGOS)`, this.playerPos.x, this.playerPos.y - 60, '#ffbe76', 22, true);
    sound.playAbilityCast('plasma');
  }

  public start() {
    this.lastTimestamp = performance.now();
    sound.init();
    const loop = (timestamp: number) => {
      const dt = Math.min(0.05, (timestamp - this.lastTimestamp) / 1000);
      this.lastTimestamp = timestamp;

      if (!this.isPaused && !this.isGameOver && !this.isVictory) {
        this.update(dt);
      }

      this.render();
      this.animationFrameId = requestAnimationFrame(loop);
    };
    this.animationFrameId = requestAnimationFrame(loop);
  }

  public stop() {
    if (this.animationFrameId) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }
  }

  public triggerVictory() {
    if (this.isVictory) return;
    this.isVictory = true;
    this.mission.completed = true;
    sound.playVictoryFanfare();
    
    // Spawn extraction fireworks / warp particles
    for (let i = 0; i < 30; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 60 + Math.random() * 160;
      this.particles.push({
        x: this.playerPos.x,
        y: this.playerPos.y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        color: i % 2 === 0 ? '#4dffc7' : '#ffb454',
        radius: 3 + Math.random() * 4,
        life: 1.0,
        maxLife: 1.0
      });
    }

    if (this.onStateChange) this.onStateChange();
  }

  public triggerGameOver() {
    if (this.isGameOver) return;
    this.isGameOver = true;
    sound.playDefeatSound();
    if (this.onStateChange) this.onStateChange();
  }

  // --- Main Update Loop ---
  public update(dt: number) {
    if (this.isGameOver || this.isVictory || this.isPaused) {
      if (this.onStateChange) this.onStateChange();
      return;
    }

    this.globalTime += dt;
    this.stats.timeSurvivedSeconds += dt;
    this.timeSinceLastDamageTaken += dt;
    if (this.screenShake > 0) this.screenShake -= dt;
    if (this.orderTimer > 0) this.orderTimer -= dt;
    if (this.synergyOrderCdRemaining > 0) {
      this.synergyOrderCdRemaining = Math.max(0, this.synergyOrderCdRemaining - dt);
    }
    if (this.survivalPickupCooldown > 0) {
      this.survivalPickupCooldown = Math.max(0, this.survivalPickupCooldown - dt);
    }

    // Out-of-Combat Passive Health Regeneration (+5 HP/s after 3.5s without taking damage)
    if (this.combatSettings.passiveRegen && this.timeSinceLastDamageTaken > 3.5) {
      const leader = this.squadMembers[0];
      if (leader.isAlive && leader.currentHp < leader.maxHp) {
        leader.currentHp = Math.min(leader.maxHp, leader.currentHp + dt * 5.0);
      }
      this.allies.forEach(a => {
        if (a.memberState.isAlive && a.memberState.currentHp < a.memberState.maxHp) {
          a.memberState.currentHp = Math.min(a.memberState.maxHp, a.memberState.currentHp + dt * 3.5);
        }
      });
    }

    // Core Preparation Countdown (25s delay before enemies arrive)
    if (this.corePrepTimer > 0) {
      this.corePrepTimer -= dt;
      if (this.corePrepTimer <= 0) {
        this.corePrepTimer = 0;
        this.startNextWave();
        sound.playBossExplosion();
        const activeCore = this.cores.find(c => c.isActive && c.hp > 0);
        const targetX = activeCore ? activeCore.x : this.playerPos.x;
        const targetY = activeCore ? activeCore.y : this.playerPos.y;
        this.addFloatingText('¡LOS ENEMIGOS HAN LLEGADO! ¡DEFIENDE EL NÚCLEO!', targetX, targetY - 60, '#ff4757', 20, true);
      }
    }

    // Survival Mode Countdown (1:00 -> 0:00)
    if (this.mission.type === 'survival') {
      this.survivalTimeRemaining = Math.max(0, this.survivalTimeRemaining - dt);

      // Milestone announcements (e.g. 45s, 30s, 15s, 5s)
      const milestones = [45, 30, 15, 5];
      for (const m of milestones) {
        if (this.lastSurvivalMilestoneAnnounced > m && this.survivalTimeRemaining <= m) {
          this.lastSurvivalMilestoneAnnounced = m;
          const mins = Math.floor(m / 60);
          const secs = (m % 60).toString().padStart(2, '0');
          const timeStr = mins > 0 ? `${mins}:${secs}` : `${secs}s`;
          this.addFloatingText(
            `⏳ ¡TIEMPO RESTANTE: ${timeStr} PARA LA VICTORIA!`,
            this.playerPos.x,
            this.playerPos.y - 65,
            m <= 15 ? '#ff4757' : '#ffd700',
            20,
            true
          );
          sound.playUpgradeSuccess();
          break;
        }
      }

      if (this.survivalTimeRemaining <= 0) {
        this.survivalTimeRemaining = 0;
        this.triggerVictory();
        this.addFloatingText('🏆 ¡SUPERVIVENCIA COMPLETADA! ¡CONTADOR A CERO! ¡VICTORIA!', this.playerPos.x, this.playerPos.y - 70, '#2ed573', 24, true);
        return;
      }
    }

    // Leader Character Def
    const leaderDef = CHARACTERS.find(c => c.id === this.squadMembers[0].defId)!;
    const leaderState = this.squadMembers[0];

    // Player Cooldowns & Ult Charge
    if (leaderState.activeCdRemaining > 0) {
      leaderState.activeCdRemaining = Math.max(0, leaderState.activeCdRemaining - dt);
    }
    if (leaderState.ultCharge < 100) {
      leaderState.ultCharge = Math.min(100, leaderState.ultCharge + dt * 2.8);
    }
    if (this.playerInvulnTimer > 0) this.playerInvulnTimer -= dt;

    // Player Movement
    const speed = leaderDef.baseSpeed * 1.15;
    let mvX = this.moveInput.x;
    let mvY = this.moveInput.y;
    const len = Math.hypot(mvX, mvY);
    if (len > 0.05) {
      mvX /= len;
      mvY /= len;
      this.playerPos.x += mvX * speed * dt;
      this.playerPos.y += mvY * speed * dt;
      this.playerWalkCycle += dt * 6;

      // Subtle footstep dust particles
      if (Math.random() < 0.14) {
        this.particles.push({
          x: this.playerPos.x + (Math.random() - 0.5) * 8,
          y: this.playerPos.y + 12,
          vx: -mvX * 12 + (Math.random() - 0.5) * 6,
          vy: -mvY * 12 + (Math.random() - 0.5) * 6,
          color: 'rgba(180, 140, 110, 0.4)',
          radius: 2 + Math.random() * 2,
          life: 0.25,
          maxLife: 0.25
        });
      }
    }

    // Decay player weapon recoil
    if (this.playerRecoil > 0) {
      this.playerRecoil = Math.max(0, this.playerRecoil - dt * 6);
    }

    // Boundary clamp
    this.playerPos.x = Math.max(40, Math.min(this.mission.worldSize.width - 40, this.playerPos.x));
    this.playerPos.y = Math.max(40, Math.min(this.mission.worldSize.height - 40, this.playerPos.y));

    // Smooth Camera Follow (Follows cameraTarget if previewing or playerPos by default - perfectly centered)
    const targetCamX = this.cameraTarget ? this.cameraTarget.x : this.playerPos.x;
    const targetCamY = this.cameraTarget ? this.cameraTarget.y : this.playerPos.y;
    const cameraSpeed = this.cameraTarget ? 5 : 7;
    this.camera.x += (targetCamX - this.camera.x) * cameraSpeed * dt;
    this.camera.y += (targetCamY - this.camera.y) * cameraSpeed * dt;

    // Aim & Shooting (Auto-Aim + Manual Override)
    this.playerFireTimer -= dt * 1000;
    let aimAngle: number | null = null;

    // 1. Manual aim input (touch joystick or active mouse drag)
    if (this.aimInput.active && Math.hypot(this.aimInput.x, this.aimInput.y) > 0.05) {
      aimAngle = Math.atan2(this.aimInput.y, this.aimInput.x);
    } else if (this.isMouseDown) {
      const screenX = this.playerPos.x - this.camera.x + this.canvas.width / 2;
      const screenY = this.playerPos.y - this.camera.y + this.canvas.height / 2;
      aimAngle = Math.atan2(this.mousePos.y - screenY, this.mousePos.x - screenX);
    } else if (this.isAttacking || this.combatSettings.autoAim) {
      // 2. Auto-Aim or Explicit Attack button: Target nearest enemy in range automatically
      let nearestDist = 520; // auto-aim radius
      let nearestEnemy: EnemyEntity | null = null;

      for (const enemy of this.enemies) {
        const d = Math.hypot(enemy.x - this.playerPos.x, enemy.y - this.playerPos.y);
        if (d < nearestDist) {
          nearestDist = d;
          nearestEnemy = enemy;
        }
      }

      if (nearestEnemy) {
        aimAngle = Math.atan2(nearestEnemy.y - this.playerPos.y, nearestEnemy.x - this.playerPos.x);
      } else if (this.isAttacking) {
        // Fallback to player facing direction if attacking with no enemies in range
        aimAngle = this.playerFacingAngle;
      }
    }

    // Update facing angle
    if (aimAngle !== null) {
      this.playerFacingAngle = aimAngle;
    } else if (len > 0.05) {
      this.playerFacingAngle = Math.atan2(mvY, mvX);
    }

    if (aimAngle !== null && this.playerFireTimer <= 0 && leaderState.isAlive) {
      this.firePlayerWeapon(leaderDef, aimAngle);
      this.playerFireTimer = leaderDef.fireRate;
      this.playerRecoil = 1.0;
    }

    // Update Extraction Portal
    if (this.extractionPortal) {
      this.extractionPortal.pulseAngle += dt * 2.8;

      // Spawn swirling cosmic particles drawn into the vortex
      if (this.extractionPortal.isOpen && Math.random() < 0.45) {
        const spawnAngle = Math.random() * Math.PI * 2;
        const spawnDist = this.extractionPortal.radius * (1.1 + Math.random() * 0.9);
        const px = this.extractionPortal.x + Math.cos(spawnAngle) * spawnDist;
        const py = this.extractionPortal.y + Math.sin(spawnAngle) * (spawnDist * 0.7);
        const toCenterAngle = Math.atan2(this.extractionPortal.y - py, this.extractionPortal.x - px);
        const swirlSpeed = 90 + Math.random() * 70;
        const swirlAngle = toCenterAngle + (Math.PI / 2) * 0.65;
        this.particles.push({
          x: px,
          y: py,
          vx: Math.cos(swirlAngle) * swirlSpeed + Math.cos(toCenterAngle) * (swirlSpeed * 0.8),
          vy: Math.sin(swirlAngle) * swirlSpeed + Math.sin(toCenterAngle) * (swirlSpeed * 0.8),
          color: Math.random() < 0.5 ? '#00f5ff' : '#ffffff',
          radius: 1.5 + Math.random() * 2,
          life: 0.65,
          maxLife: 0.65
        });
      }

      // Check player entering active portal
      if (this.extractionPortal.isOpen) {
        const distToPortal = Math.hypot(this.playerPos.x - this.extractionPortal.x, this.playerPos.y - this.extractionPortal.y);
        if (distToPortal < this.extractionPortal.radius + 35) {
          this.triggerVictory();
          return;
        }
      }
    }

    // Update Allies
    this.updateAllies(dt);

    // Spawning Waves
    this.updateSpawns(dt);

    // Update Enemies
    this.updateEnemies(dt);

    // Update Health / Nanite Pickups
    this.updatePickups(dt);

    // Update Boss
    this.updateBoss(dt);

    // Update Escort Titan
    this.updateEscortTitan(dt);

    // Update Placed Structures
    this.updateStructures(dt);

    // Update Projectiles & Collisions
    this.updateProjectiles(dt);

    // Update Particles & Floating Text
    this.updateParticlesAndText(dt);

    // Check Victory / Defeat Conditions
    this.checkEndConditions();

    if (this.onStateChange) this.onStateChange();
  }

  private firePlayerWeapon(charDef: CharacterDef, angle: number) {
    const baseDamage = this.getUpgradedDamage(charDef.baseDamage);

    switch (charDef.weaponType) {
      case 'rapid_plasma':
        this.spawnProjectile(this.playerPos.x, this.playerPos.y, angle, 400, baseDamage, 'player', '#ff9d42', 'plasma', 1.2, 5);
        sound.playLaserShot();
        break;
      case 'heavy_shotgun':
        for (let i = -2; i <= 2; i++) {
          const spreadAngle = angle + (i * Math.PI) / 22;
          this.spawnProjectile(this.playerPos.x, this.playerPos.y, spreadAngle, 350 + Math.random() * 40, Math.round(baseDamage * 0.45), 'player', '#5ce1e6', 'bullet', 0.6, 4);
        }
        sound.playShotgun();
        this.screenShake = 0.12;
        break;
      case 'sniper_gauss':
        this.spawnProjectile(this.playerPos.x, this.playerPos.y, angle, 720, Math.round(baseDamage * 1.8), 'player', '#e056fd', 'laser', 1.6, 6, 4);
        sound.playGaussSniper();
        this.screenShake = 0.18;
        break;
      case 'homing_thorn':
        for (let i = -1; i <= 1; i++) {
          const spreadAngle = angle + (i * Math.PI) / 16;
          this.spawnProjectile(this.playerPos.x, this.playerPos.y, spreadAngle, 300, Math.round(baseDamage * 0.65), 'player', '#2ed573', 'thorn', 1.4, 4);
        }
        sound.playThornShot();
        break;
      case 'sap_beam':
        this.spawnProjectile(this.playerPos.x, this.playerPos.y, angle, 330, baseDamage, 'player', '#48dbfb', 'sap_beam', 1.0, 5);
        sound.playSapBeam();
        break;
      case 'seismic_strike':
        this.spawnProjectile(this.playerPos.x, this.playerPos.y, angle, 260, Math.round(baseDamage * 1.4), 'player', '#ff4757', 'seismic', 0.7, 10, 2);
        sound.playSeismicImpact();
        this.screenShake = 0.15;
        break;
    }
  }

  private spawnProjectile(
    x: number,
    y: number,
    angle: number,
    speed: number,
    damage: number,
    owner: 'player' | 'ally' | 'enemy',
    color: string,
    type: 'plasma' | 'bullet' | 'laser' | 'thorn' | 'sap_beam' | 'seismic',
    life: number,
    radius: number,
    piercesLeft?: number,
    isRefracted?: boolean
  ) {
    this.projectiles.push({
      id: `proj_${Date.now()}_${Math.random()}`,
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      radius,
      damage,
      owner,
      color,
      type,
      life,
      maxLife: life,
      piercesLeft: piercesLeft || 1,
      isRefracted: isRefracted || false
    });

    // Muzzle flash particle
    this.particles.push({
      x: x + Math.cos(angle) * 12,
      y: y + Math.sin(angle) * 12,
      vx: Math.cos(angle) * 30,
      vy: Math.sin(angle) * 30,
      color,
      radius: radius * 1.4,
      life: 0.08,
      maxLife: 0.08
    });
  }

  // --- Tactical Orders & Active Abilities ---

  public setTacticalOrder(order: TacticalOrder): boolean {
    if (order === 'unleash_synergy' && this.synergyOrderCdRemaining > 0) {
      sound.playHit();
      this.addFloatingText(`SINERGIA EN ENFRIAMIENTO (${Math.ceil(this.synergyOrderCdRemaining)}s)`, this.playerPos.x, this.playerPos.y - 40, '#ffbe76', 14);
      return false;
    }

    this.tacticalOrder = order;
    this.orderTimer = 6;
    sound.playButtonClick();

    let orderMsg = '';
    let color = '#ffffff';
    if (order === 'focus_fire') {
      orderMsg = '¡ORDEN: ENFOCAR FUEGO EN EL OBJETIVO MÁS FUERTE!';
      color = '#ff4757';
    } else if (order === 'defend') {
      orderMsg = '¡ORDEN: POSICIÓN DEFENSIVA Y PROTECCIÓN DE NÚCLEO!';
      color = '#5ce1e6';
    } else if (order === 'unleash_synergy') {
      orderMsg = '¡ORDEN: DESATAR SINERGIA COORDINADA!';
      color = '#ffbe76';
      this.synergyOrderCdRemaining = 8.0; // 8s tactical cooldown
      this.allies.forEach(ally => {
        if (ally.memberState.isAlive && ally.memberState.activeCdRemaining <= 0) {
          this.triggerActiveAbility(ally.charDef.id, ally.x, ally.y);
          ally.memberState.activeCdRemaining = ally.charDef.activeAbility.cooldown * this.getCooldownMultiplier();
        }
      });
    }

    if (orderMsg) {
      this.addFloatingText(orderMsg, this.playerPos.x, this.playerPos.y - 40, color, 16, true);
    }
    return true;
  }

  public triggerActiveAbility(charDefId: string, fromX?: number, fromY?: number): boolean {
    const charDef = CHARACTERS.find(c => c.id === charDefId);
    if (!charDef) return false;

    const member = this.squadMembers.find(m => m.defId === charDefId);
    if (!member || !member.isAlive || member.activeCdRemaining > 0) return false;

    const x = fromX !== undefined ? fromX : this.playerPos.x;
    const y = fromY !== undefined ? fromY : this.playerPos.y;

    sound.playAbilityCast(charDef.activeAbility.comboType);
    this.stats.synergiesUsed++;

    switch (charDef.id) {
      case 'scott': // EMP Grenade
        this.structures.push({
          id: `emp_${Date.now()}`,
          type: 'emp_zone',
          x,
          y,
          radius: 140,
          lifeTimer: 0,
          maxLife: 2.5,
          color: '#5ce1e6'
        });
        this.enemies.forEach(e => {
          if (Math.hypot(e.x - x, e.y - y) < 140) {
            e.hp -= 40;
            e.isRooted = true;
            e.rootTimer = 3.5;
            this.addFloatingText('¡PARÁLISIS PEM!', e.x, e.y - 20, '#5ce1e6', 15, true);
          }
        });
        this.screenShake = 0.2;
        break;

      case 'valeria': // Holo Shield
        this.structures.push({
          id: `holo_${Date.now()}`,
          type: 'holo_shield',
          x: x + 40,
          y: y,
          radius: 70,
          hp: 400,
          lifeTimer: 0,
          maxLife: 8,
          color: '#5ce1e6'
        });
        this.addFloatingText('¡ESCUDO HOLO-CINÉTICO!', x, y - 30, '#5ce1e6', 16, true);
        break;

      case 'echo7': // Piercing Shot
        // Fire a high-damage piercing projectile forward
        this.spawnProjectile(x, y, this.squadMembers[0].isAlive ? 0 : 0, 650, 90, 'player', '#e056fd', 'laser', 1.5, 8, 5);
        this.addFloatingText('¡DISPARO PERFORANTE!', x, y - 25, '#e056fd', 15, true);
        sound.playGaussSniper();
        break;

      case 'kaelen': // Bramble Root Trap
        this.enemies.forEach(e => {
          if (Math.hypot(e.x - x, e.y - y) < 180) {
            e.isRooted = true;
            e.rootTimer = 3.5;
            e.hp -= 30;
            this.addFloatingText('¡ENRAIZADO!', e.x, e.y - 20, '#2ed573', 15, true);
          }
        });
        break;

      case 'nari': // Vitality Sap Pool
        this.structures.push({
          id: `sap_${Date.now()}`,
          type: 'sap_pool',
          x,
          y,
          radius: 130,
          lifeTimer: 0,
          maxLife: 8,
          color: '#48dbfb'
        });
        this.addFloatingText('¡FUENTE CURATIVA!', x, y - 30, '#48dbfb', 16, true);
        break;

      case 'gorath': // Crystal Wall
        this.structures.push({
          id: `crystal_${Date.now()}`,
          type: 'crystal_wall',
          x: x + 40,
          y,
          radius: 65,
          hp: 450,
          lifeTimer: 0,
          maxLife: 8,
          color: '#ff4757'
        });
        this.addFloatingText('¡MURO DE ROCA!', x, y - 30, '#ff4757', 16, true);
        break;
    }

    member.activeCdRemaining = charDef.activeAbility.cooldown * this.getCooldownMultiplier();
    return true;
  }

  public triggerUltimate(charDefId: string): boolean {
    const charDef = CHARACTERS.find(c => c.id === charDefId);
    const member = this.squadMembers.find(m => m.defId === charDefId);
    if (!charDef || !member || !member.isAlive || member.ultCharge < 100) return false;

    sound.playUltimateCast();
    member.ultCharge = 0;
    this.screenShake = 0.35;
    this.stats.synergiesUsed += 2;

    const x = this.playerPos.x;
    const y = this.playerPos.y;

    this.addFloatingText(`¡DEFINITIVA: ${charDef.ultimateAbility.name.toUpperCase()}!`, x, y - 70, '#ffbe76', 22, true);

    // Frame-budgeted ultimate effects (NO blocking heavy loops)
    switch (charDef.id) {
      case 'scott': // Orbital Strike
        for (let i = 0; i < 4; i++) {
          const delay = i * 220;
          setTimeout(() => {
            const rx = x + (Math.random() - 0.5) * 260;
            const ry = y + (Math.random() - 0.5) * 260;
            this.createExplosion(rx, ry, 140, 180, '#ff9d42', 'plasma');
            sound.playSeismicImpact();
          }, delay);
        }
        break;

      case 'valeria': // Heavy Turret
        this.structures.push({
          id: `turret_${Date.now()}`,
          type: 'turret',
          x: x + 30,
          y: y + 30,
          radius: 24,
          hp: 350,
          lifeTimer: 0,
          maxLife: 18,
          color: '#5ce1e6'
        });
        break;

      case 'echo7': // Hyper Laser
        this.enemies.forEach(e => {
          e.hp -= 240;
          e.flashTimer = 0.2;
          this.createExplosion(e.x, e.y, 40, 0, '#e056fd', 'laser');
        });
        break;

      case 'kaelen': // Spore Vortex
        this.enemies.forEach(e => {
          e.isRooted = true;
          e.rootTimer = 6;
          e.isSapCovered = true;
          e.sapTimer = 6;
          e.hp -= 90;
        });
        break;

      case 'nari': // Ancestral Bloom
        this.squadMembers.forEach(m => {
          m.currentHp = Math.min(m.maxHp, m.currentHp + Math.round(m.maxHp * 0.65));
          m.isAlive = true;
        });
        this.allies.forEach(a => (a.memberState.isAlive = true));
        this.addFloatingText('¡CURACIÓN TOTAL DEL ESCUADRÓN!', x, y - 50, '#48dbfb', 20, true);
        break;

      case 'gorath': // Tectonic Rift
        for (let i = 0; i < 5; i++) {
          const delay = i * 90;
          setTimeout(() => {
            const tx = x + (i - 2) * 70;
            this.createExplosion(tx, y, 90, 140, '#ff4757', 'seismic');
          }, delay);
        }
        break;
    }

    return true;
  }

  // --- Allies AI & Coordination ---

  private updateAllies(dt: number) {
    this.allies.forEach((ally, idx) => {
      if (!ally.memberState.isAlive) return;

      if (ally.invulnTimer > 0) ally.invulnTimer -= dt;
      if (ally.memberState.activeCdRemaining > 0) {
        ally.memberState.activeCdRemaining = Math.max(0, ally.memberState.activeCdRemaining - dt);
      }
      ally.fireTimer -= dt * 1000;

      // Nari passive aura: heal nearby
      if (ally.charDef.id === 'nari') {
        const distToPlayer = Math.hypot(this.playerPos.x - ally.x, this.playerPos.y - ally.y);
        if (distToPlayer < 200 && this.squadMembers[0].currentHp < this.squadMembers[0].maxHp) {
          this.squadMembers[0].currentHp = Math.min(this.squadMembers[0].maxHp, this.squadMembers[0].currentHp + dt * 4.0);
        }
      }

      // Tactical Behavior
      let targetX = this.playerPos.x;
      let targetY = this.playerPos.y;

      const activeCore = this.cores.find(c => c.isActive && c.hp > 0);
      if (this.tacticalOrder === 'defend' && activeCore) {
        targetX = activeCore.x + (idx === 0 ? -50 : 50);
        targetY = activeCore.y + (idx === 0 ? 40 : -40);
      } else {
        const offsetAngle = (idx + 1) * 1.5;
        targetX = this.playerPos.x + Math.cos(offsetAngle) * 55;
        targetY = this.playerPos.y + Math.sin(offsetAngle) * 55;
      }

      // Find nearest enemy to shoot
      let targetEnemy: EnemyEntity | null = null;
      let minEnemyDist = Infinity;

      for (const e of this.enemies) {
        let weightDist = Math.hypot(e.x - ally.x, e.y - ally.y);
        if (this.tacticalOrder === 'focus_fire' && (e.isMarkedByDrone || e.type === 'boss_behemoth' || e.type === 'miniboss')) {
          weightDist -= 200;
        }
        if (weightDist < minEnemyDist && weightDist < 380) {
          minEnemyDist = weightDist;
          targetEnemy = e;
        }
      }

      // Move toward squad target position
      const dx = targetX - ally.x;
      const dy = targetY - ally.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 15) {
        const spd = ally.charDef.baseSpeed * (dist > 120 ? 1.4 : 0.85);
        ally.x += (dx / dist) * spd * dt;
        ally.y += (dy / dist) * spd * dt;
        ally.walkCycle += dt * 6;
        if (!targetEnemy) {
          ally.aimAngle = Math.atan2(dy, dx);
        }
      }

      // Decay ally weapon recoil
      if (ally.recoil > 0) {
        ally.recoil = Math.max(0, ally.recoil - dt * 6);
      }

      if (targetEnemy) {
        ally.aimAngle = Math.atan2(targetEnemy.y - ally.y, targetEnemy.x - ally.x);
      }

      if (targetEnemy && ally.fireTimer <= 0) {
        const shootAngle = Math.atan2(targetEnemy.y - ally.y, targetEnemy.x - ally.x);
        this.spawnProjectile(
          ally.x,
          ally.y,
          shootAngle,
          340,
          Math.round(this.getUpgradedDamage(ally.charDef.baseDamage) * 0.85),
          'ally',
          ally.charDef.avatarColor,
          ally.charDef.activeAbility.comboType === 'plasma' ? 'plasma' : ally.charDef.weaponType === 'homing_thorn' ? 'thorn' : 'bullet',
          1.1,
          4
        );
        ally.fireTimer = ally.charDef.fireRate * 1.15;
        ally.recoil = 0.85;
      }

      if (targetEnemy && minEnemyDist < 160 && ally.memberState.activeCdRemaining <= 0) {
        this.triggerActiveAbility(ally.charDef.id, ally.x, ally.y);
      }
    });
  }

  // --- Spawning & Enemy Waves ---

  private updateSpawns(dt: number) {
    if (!this.waveActive || this.enemiesToSpawnInWave <= 0) return;

    this.waveSpawnTimer -= dt * 1000;
    if (this.waveSpawnTimer <= 0) {
      this.spawnSingleEnemy();
      this.enemiesToSpawnInWave--;
      this.waveSpawnTimer = Math.max(140, 480 - this.currentWave * 45 - this.mission.difficulty * 35);
    }
  }

  private spawnSingleEnemy() {
    const W = this.mission.worldSize.width;
    const H = this.mission.worldSize.height;
    const diffScale = 1 + (this.mission.difficulty - 1) * 0.35;

    // Spawn relative to active core, escort titan, or player
    const activeCore = this.cores.find(c => c.isActive && c.hp > 0);
    let spawnOriginX = this.playerPos.x;
    let spawnOriginY = this.playerPos.y;

    if (activeCore) {
      spawnOriginX = activeCore.x;
      spawnOriginY = activeCore.y;
    } else if (this.escortTitan && this.escortTitan.hp > 0) {
      spawnOriginX = this.escortTitan.x;
      spawnOriginY = this.escortTitan.y;
    }

    const spawnAngle = Math.random() * Math.PI * 2;
    const spawnDist = 420 + Math.random() * 260;
    let x = spawnOriginX + Math.cos(spawnAngle) * spawnDist;
    let y = spawnOriginY + Math.sin(spawnAngle) * spawnDist;

    // Clamp inside world bounds
    x = Math.max(60, Math.min(W - 60, x));
    y = Math.max(60, Math.min(H - 60, y));

    const rand = Math.random();
    let type: EnemyEntity['type'] = 'drone';
    let hp = Math.round((34 + this.currentWave * 7) * diffScale);
    let speed = 140 + this.mission.difficulty * 5;
    let radius = 11;
    let color = '#ff4d4d';
    let damage = Math.round((8 + this.currentWave * 1.2) * diffScale);
    let isRanged = false;
    let range = 0;
    let fireCooldown = 1500;
    let isKamikaze = false;
    let fuseArmed = false;
    let fuseTimer = 0.35;

    if (rand < 0.38) {
      // Swarm Drone or Explosive Kamikaze Drone
      type = 'drone';
      // In defense missions, 50% of drones are kamikaze drones rushing the cores; otherwise 38%
      isKamikaze = Math.random() < (this.mission.type === 'defense' ? 0.5 : 0.38);
      speed = isKamikaze ? (165 + Math.random() * 25) : (142 + Math.random() * 18);
      radius = isKamikaze ? 12 : 11;
      hp = Math.round(((isKamikaze ? 22 : 28) + this.currentWave * 5.5) * diffScale);
      damage = Math.round(((isKamikaze ? 38 : 7) + this.currentWave * (isKamikaze ? 5.0 : 1.0)) * diffScale);
      color = isKamikaze ? '#ff3838' : '#ff6b81';
      isRanged = false;
    } else if (rand < 0.72) {
      // Shock Assault Infantry
      type = 'soldier';
      speed = 90 + Math.random() * 15;
      radius = 14;
      hp = Math.round((65 + this.currentWave * 14) * diffScale);
      damage = Math.round((11 + this.currentWave * 1.4) * diffScale);
      color = '#ff4757';
      isRanged = true;
      range = 280;
      fireCooldown = 1300;
    } else if (rand < 0.88) {
      // Heavy Armored Battle Tank (Tanque Blindado de Asedio Marciano)
      type = 'tank';
      speed = 46 + Math.random() * 8;
      radius = 24;
      hp = Math.round((240 + this.currentWave * 42) * diffScale);
      damage = Math.round((20 + this.currentWave * 2.8) * diffScale);
      color = '#7d1830';
      isRanged = true;
      range = 390;
      fireCooldown = 3200; // fires heavy siege shells with cannon recoil
    } else {
      // Long-Range Laser Sniper (Well-telegraphed, calibrated damage)
      type = 'sniper';
      speed = 65;
      radius = 13;
      hp = Math.round((50 + this.currentWave * 10) * diffScale);
      damage = Math.round((22 + this.currentWave * 3.0) * diffScale);
      color = '#c44569';
      isRanged = true;
      range = 500;
      fireCooldown = 2200;
    }

    this.enemies.push({
      id: `enemy_${Date.now()}_${Math.random()}`,
      type,
      x,
      y,
      vx: 0,
      vy: 0,
      radius,
      hp,
      maxHp: hp,
      speed,
      color,
      damage,
      fireCooldown,
      fireTimer: 400 + Math.random() * 800,
      isRanged,
      range,
      isRooted: false,
      rootTimer: 0,
      isSapCovered: false,
      sapTimer: 0,
      isMarkedByDrone: false,
      markTimer: 0,
      rotation: 0,
      flashTimer: 0,
      isKamikaze,
      fuseArmed,
      fuseTimer
    });
  }

  // --- Enemy AI & Behavior ---

  private updateEnemies(dt: number) {
    const activeCore = this.cores.find(c => c.isActive && c.hp > 0);

    this.enemies.forEach(enemy => {
      if (enemy.flashTimer > 0) enemy.flashTimer -= dt;
      if (enemy.rootTimer > 0) {
        enemy.rootTimer -= dt;
        if (enemy.rootTimer <= 0) enemy.isRooted = false;
      }
      if (enemy.sapTimer > 0) {
        enemy.sapTimer -= dt;
        if (enemy.sapTimer <= 0) enemy.isSapCovered = false;
      }
      if (enemy.markTimer > 0) {
        enemy.markTimer -= dt;
        if (enemy.markTimer <= 0) enemy.isMarkedByDrone = false;
      }

      enemy.fireTimer -= dt * 1000;

      // Special Behavior: Martian Cannons (Generators) in Sabotage missions
      if (enemy.type === 'generator') {
        // Find closest target (player or alive allies)
        let targetX = this.playerPos.x;
        let targetY = this.playerPos.y;
        let targetDist = Math.hypot(this.playerPos.x - enemy.x, this.playerPos.y - enemy.y);

        for (const ally of this.allies) {
          if (!ally.memberState.isAlive) continue;
          const ad = Math.hypot(ally.x - enemy.x, ally.y - enemy.y);
          if (ad < targetDist) {
            targetDist = ad;
            targetX = ally.x;
            targetY = ally.y;
          }
        }

        const cannonAngle = Math.atan2(targetY - enemy.y, targetX - enemy.x);
        enemy.rotation = cannonAngle;

        // Long-range dual artillery shelling
        if (targetDist <= 750 && enemy.fireTimer <= 0) {
          this.spawnProjectile(enemy.x, enemy.y, cannonAngle - 0.08, 320, enemy.damage, 'enemy', '#ffd700', 'plasma', 1.8, 6);
          this.spawnProjectile(enemy.x, enemy.y, cannonAngle + 0.08, 320, enemy.damage, 'enemy', '#ffd700', 'plasma', 1.8, 6);
          enemy.fireTimer = enemy.fireCooldown;
          sound.playLaserShot();
          this.screenShake = 0.08;
        }
        return;
      }

      // Determine Target (Active Core > Escort Titan > Player / Nearby Allies)
      let targetPos = { x: this.playerPos.x, y: this.playerPos.y };
      let minDistance = Math.hypot(this.playerPos.x - enemy.x, this.playerPos.y - enemy.y);

      // Kamikaze Drones ALWAYS prioritize the core or escort objective, or the player
      if (enemy.isKamikaze) {
        if (this.mission.type === 'defense' && activeCore) {
          targetPos = { x: activeCore.x, y: activeCore.y };
        } else if (this.mission.type === 'escort' && this.escortTitan && this.escortTitan.hp > 0) {
          targetPos = { x: this.escortTitan.x, y: this.escortTitan.y };
        } else {
          targetPos = { x: this.playerPos.x, y: this.playerPos.y };
        }
      } else {
        if (this.mission.type === 'defense' && activeCore) {
          const d = Math.hypot(activeCore.x - enemy.x, activeCore.y - enemy.y);
          if (d < minDistance + 160) {
            minDistance = d;
            targetPos = { x: activeCore.x, y: activeCore.y };
          }
        } else if (this.mission.type === 'escort' && this.escortTitan && this.escortTitan.hp > 0) {
          const d = Math.hypot(this.escortTitan.x - enemy.x, this.escortTitan.y - enemy.y);
          if (d < minDistance) {
            minDistance = d;
            targetPos = { x: this.escortTitan.x, y: this.escortTitan.y };
          }
        }
      }

      const dx = targetPos.x - enemy.x;
      const dy = targetPos.y - enemy.y;
      const dist = Math.hypot(dx, dy);
      enemy.rotation = Math.atan2(dy, dx);

      // Kamikaze Drone Arming & Detonation Check
      if (enemy.isKamikaze) {
        const targetRadius = (this.mission.type === 'defense' && activeCore)
          ? activeCore.radius
          : (this.mission.type === 'escort' && this.escortTitan ? this.escortTitan.radius : 14);
        const distToTarget = Math.hypot(targetPos.x - enemy.x, targetPos.y - enemy.y);
        const distToPlayer = Math.hypot(this.playerPos.x - enemy.x, this.playerPos.y - enemy.y);

        if (distToTarget <= targetRadius + enemy.radius + 18 || distToPlayer < enemy.radius + 22) {
          enemy.fuseArmed = true;
        }

        if (enemy.fuseArmed) {
          enemy.fuseTimer = (enemy.fuseTimer ?? 0.35) - dt;
          if (enemy.fuseTimer <= 0) {
            this.detonateKamikazeDrone(enemy, false);
            return;
          }
        }
      }

      // Movement if not rooted
      if (!enemy.isRooted && dist > (enemy.isRanged ? enemy.range * 0.75 : 15)) {
        const moveVx = (dx / dist) * enemy.speed;
        const moveVy = (dy / dist) * enemy.speed;
        enemy.vx = moveVx;
        enemy.vy = moveVy;
        enemy.x += moveVx * dt;
        enemy.y += moveVy * dt;

        // Tank Tread Dust Particles
        if (enemy.type === 'tank' && Math.random() < 0.25) {
          this.particles.push({
            x: enemy.x - Math.cos(enemy.rotation) * 18 + (Math.random() - 0.5) * 10,
            y: enemy.y - Math.sin(enemy.rotation) * 18 + (Math.random() - 0.5) * 10,
            vx: -Math.cos(enemy.rotation) * 20 + (Math.random() - 0.5) * 10,
            vy: -Math.sin(enemy.rotation) * 20 + (Math.random() - 0.5) * 10,
            color: 'rgba(160, 115, 80, 0.4)',
            radius: 3 + Math.random() * 2.5,
            life: 0.35,
            maxLife: 0.35
          });
        }
      } else {
        enemy.vx = 0;
        enemy.vy = 0;
      }

      // Shooting behavior
      if (enemy.isRanged && dist <= enemy.range && enemy.fireTimer <= 0) {
        const shootAngle = Math.atan2(dy, dx);
        const isSniper = enemy.type === 'sniper';
        const isTank = enemy.type === 'tank';
        const projSpeed = isSniper ? 480 : (isTank ? 250 : 310);
        const projRadius = isSniper ? 6 : (isTank ? 8 : 5);
        const projColor = isSniper ? '#c44569' : (isTank ? '#ff9f43' : '#ff4757');
        const projType = isSniper ? 'laser' : (isTank ? 'seismic' : 'plasma');

        this.spawnProjectile(
          enemy.x,
          enemy.y,
          shootAngle,
          projSpeed,
          isTank ? Math.round(enemy.damage * 1.4) : enemy.damage,
          'enemy',
          projColor,
          projType,
          isSniper ? 1.8 : (isTank ? 2.2 : 1.4),
          projRadius
        );
        enemy.fireTimer = enemy.fireCooldown;
        if (isTank) {
          sound.playShotgun();
          this.screenShake = 0.14;
        } else {
          sound.playLaserShot();
        }
      }

      // Melee Collision with Player
      if (this.playerInvulnTimer <= 0 && dist < enemy.radius + 14 && Math.hypot(this.playerPos.x - enemy.x, this.playerPos.y - enemy.y) < enemy.radius + 14) {
        const effectiveDamage = this.getEffectiveIncomingDamage(enemy.damage);
        this.squadMembers[0].currentHp -= effectiveDamage;
        this.timeSinceLastDamageTaken = 0;
        this.playerInvulnTimer = 0.7;
        this.stats.damageTaken += effectiveDamage;
        this.screenShake = 0.18;
        sound.playHit();
        this.addFloatingText(`-${effectiveDamage}`, this.playerPos.x, this.playerPos.y - 20, '#ff4757', 16);
      }

      // Melee Collision with Allies
      this.allies.forEach(ally => {
        if (!ally.memberState.isAlive) return;
        const allyDist = Math.hypot(ally.x - enemy.x, ally.y - enemy.y);
        if (ally.invulnTimer <= 0 && allyDist < enemy.radius + 13) {
          ally.memberState.currentHp -= enemy.damage;
          ally.invulnTimer = 0.55;
          this.addFloatingText(`-${enemy.damage}`, ally.x, ally.y - 20, '#ff4757', 14);
          if (ally.memberState.currentHp <= 0) {
            ally.memberState.currentHp = 0;
            ally.memberState.isAlive = false;
            this.addFloatingText(`¡${ally.charDef.name.toUpperCase()} CAÍDO!`, ally.x, ally.y - 30, '#ff4757', 16, true);
          }
        }
      });

      // Melee Collision with Active Core
      if (activeCore && Math.hypot(activeCore.x - enemy.x, activeCore.y - enemy.y) < activeCore.radius + enemy.radius) {
        activeCore.hp -= enemy.damage * dt * 2.2;
        if (Math.random() < dt * 2) {
          sound.playCoreWarning();
          this.addFloatingText(`¡NÚCLEO BAJO ATAQUE!`, activeCore.x, activeCore.y - 30, '#ff4757', 15);
        }
      }

      // Melee Collision with Escort Titan
      if (this.escortTitan && this.escortTitan.hp > 0 && Math.hypot(this.escortTitan.x - enemy.x, this.escortTitan.y - enemy.y) < this.escortTitan.radius + enemy.radius) {
        this.escortTitan.hp -= enemy.damage * dt * 2.0;
      }
    });
  }

  // --- Boss AI & Phases ---

  private updateBoss(dt: number) {
    const boss = this.enemies.find(e => e.type === 'boss_behemoth');
    if (!boss || !this.bossState) return;

    this.bossState.attackPatternTimer += dt;

    // Rotate shield drones
    this.bossState.shieldDrones.forEach((d) => {
      d.angle += dt * 1.8;
      d.x = boss.x + Math.cos(d.angle) * 95;
      d.y = boss.y + Math.sin(d.angle) * 95;
    });

    this.bossState.shieldDrones = this.bossState.shieldDrones.filter(d => d.hp > 0);

    // Faster & deadlier attack routines (every 2.2s)
    if (this.bossState.attackPatternTimer > 2.2) {
      this.bossState.attackPatternTimer = 0;
      const attackType = Math.floor(Math.random() * 4);

      if (attackType === 0) {
        // 12-way radial bullet hell
        for (let i = 0; i < 12; i++) {
          const ang = (i * Math.PI * 2) / 12;
          this.spawnProjectile(boss.x, boss.y, ang, 280, 26, 'enemy', '#ff2d55', 'plasma', 2.2, 7);
        }
        sound.playShotgun();
      } else if (attackType === 1) {
        // Concentrated rapid sniper beam salvo
        const targetAngle = Math.atan2(this.playerPos.y - boss.y, this.playerPos.x - boss.x);
        for (let j = -2; j <= 2; j++) {
          setTimeout(() => {
            this.spawnProjectile(boss.x, boss.y, targetAngle + (j * Math.PI) / 16, 420, 36, 'enemy', '#ff2d55', 'laser', 2.0, 7);
          }, (j + 2) * 80);
        }
      } else if (attackType === 2) {
        // Spiral shotgun blasts
        const targetAngle = Math.atan2(this.playerPos.y - boss.y, this.playerPos.x - boss.x);
        for (let s = -3; s <= 3; s++) {
          this.spawnProjectile(boss.x, boss.y, targetAngle + s * 0.15, 330, 28, 'enemy', '#ff7728', 'bullet', 1.8, 6);
        }
        sound.playShotgun();
      } else {
        // Summon escort combat drones
        for (let k = 0; k < 3; k++) {
          this.enemies.push({
            id: `drone_minion_${Date.now()}_${k}`,
            type: 'drone',
            x: boss.x + (k - 1) * 45,
            y: boss.y + 45,
            vx: 0,
            vy: 0,
            radius: 11,
            hp: 45,
            maxHp: 45,
            speed: 155,
            color: '#ff6b81',
            damage: 14,
            fireCooldown: 1500,
            fireTimer: 400,
            isRanged: false,
            range: 0,
            isRooted: false,
            rootTimer: 0,
            isSapCovered: false,
            sapTimer: 0,
            isMarkedByDrone: false,
            markTimer: 0,
            rotation: 0,
            flashTimer: 0
          });
        }
      }
    }
  }

  // --- Escort Titan Logic ---

  private updateEscortTitan(dt: number) {
    if (!this.escortTitan || this.escortTitan.hp <= 0) return;

    const titan = this.escortTitan;
    const currentWaypoint = titan.waypoints[titan.currentWaypointIdx];
    const dx = currentWaypoint.x - titan.x;
    const dy = currentWaypoint.y - titan.y;
    const dist = Math.hypot(dx, dy);

    if (dist < 25) {
      if (titan.currentWaypointIdx < titan.waypoints.length - 1) {
        titan.currentWaypointIdx++;
        this.addFloatingText('¡PUNTO DE RUTA DEL TITÁN ALCANZADO!', titan.x, titan.y - 45, '#5ce1e6', 16, true);
      }
    } else {
      titan.x += (dx / dist) * titan.speed * dt;
      titan.y += (dy / dist) * titan.speed * dt;
    }

    // Periodic Ancestral Bio-Healing Wave Logic
    titan.healTimer -= dt;
    if (titan.healPulseAnim > 0) {
      titan.healPulseAnim = Math.max(0, titan.healPulseAnim - dt);
    }

    if (titan.healTimer <= 0) {
      titan.healTimer = titan.healCooldown;
      titan.healPulseAnim = 1.2;

      const healAmount = 55;

      // 1. Heal Player
      const leaderState = this.squadMembers[0];
      if (leaderState && leaderState.currentHp > 0) {
        const oldHp = leaderState.currentHp;
        leaderState.currentHp = Math.min(leaderState.maxHp, leaderState.currentHp + healAmount);
        const diff = Math.round(leaderState.currentHp - oldHp);
        this.addFloatingText(`+${diff > 0 ? diff : healAmount} HP 💚`, this.playerPos.x, this.playerPos.y - 25, '#2ed573', 18, true);
      }

      // 2. Heal Squad Allies (and revive any fallen member)
      this.allies.forEach(ally => {
        const m = ally.memberState;
        const oldHp = m.currentHp;
        m.currentHp = Math.min(m.maxHp, m.currentHp + healAmount);
        if (!m.isAlive) {
          m.isAlive = true;
          this.addFloatingText(`¡${ally.charDef.name.toUpperCase()} REVIVIDO!`, ally.x, ally.y - 45, '#55efc4', 16, true);
        } else {
          const diff = Math.round(m.currentHp - oldHp);
          this.addFloatingText(`+${diff > 0 ? diff : healAmount} HP 💚`, ally.x, ally.y - 25, '#2ed573', 15);
        }
      });

      // 3. Self-Regeneration for Titan
      if (titan.hp < titan.maxHp) {
        titan.hp = Math.min(titan.maxHp, titan.hp + 90);
        this.addFloatingText('+90 HP 🛡️', titan.x, titan.y - titan.radius - 30, '#55efc4', 16);
      }

      // 4. Play healing chime and display notification
      sound.playHealChime();
      this.addFloatingText('✨ ¡SANACIÓN DEL TITÁN! (+55 HP AL ESCUADRÓN) ✨', titan.x, titan.y - titan.radius - 50, '#2ed573', 20, true);

      // 5. Emit circular bio-energy particle ring
      for (let i = 0; i < 30; i++) {
        const ang = (i * Math.PI * 2) / 30;
        const spd = 75 + Math.random() * 85;
        this.particles.push({
          x: titan.x,
          y: titan.y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          color: i % 2 === 0 ? '#2ed573' : '#55efc4',
          radius: 3 + Math.random() * 3,
          life: 0.85,
          maxLife: 0.85
        });
      }
    }
  }

  // --- Placed Structures Update ---

  private updateStructures(dt: number) {
    this.structures.forEach(str => {
      str.lifeTimer += dt;

      if (str.type === 'turret') {
        const nearestEnemy = this.enemies.find(e => Math.hypot(e.x - str.x, e.y - str.y) < 280);
        if (nearestEnemy && Math.random() < dt * 4) {
          const ang = Math.atan2(nearestEnemy.y - str.y, nearestEnemy.x - str.x);
          this.spawnProjectile(str.x, str.y, ang, 380, 20, 'ally', '#5ce1e6', 'bullet', 0.9, 4);
          sound.playLaserShot();
        }
      }

      // --- Tactical Sentry Turret (Tower Defense) ---
      if (str.type === 'sentry_turret') {
        str.fireTimer = (str.fireTimer || 0) + dt;
        const cooldown = str.fireCooldown || 0.22;
        const nearestEnemy = this.enemies.find(e => Math.hypot(e.x - str.x, e.y - str.y) < 360);
        if (nearestEnemy) {
          str.rotation = Math.atan2(nearestEnemy.y - str.y, nearestEnemy.x - str.x);
          if (str.fireTimer >= cooldown) {
            str.fireTimer = 0;
            // Dual plasma fire burst
            const spread = (Math.random() - 0.5) * 0.12;
            this.spawnProjectile(str.x, str.y, str.rotation + spread, 460, 24, 'ally', '#ff9d42', 'plasma', 0.85, 5);
            sound.playPlasmaShot();
          }
        }
      }

      // --- Tactical Plasma Proximity Mine ---
      if (str.type === 'plasma_mine' && !str.isTriggered) {
        const triggeringEnemy = this.enemies.find(e => Math.hypot(e.x - str.x, e.y - str.y) < str.radius);
        if (triggeringEnemy) {
          str.isTriggered = true;
          str.lifeTimer = str.maxLife; // Consume mine
          sound.playExplosion();
          this.screenShake = 0.25;
          this.createExplosion(str.x, str.y, 85, 120, '#ff4757', 'plasma');
          this.addFloatingText('¡BOOM! MINA DE PLASMA 💥', str.x, str.y - 25, '#ff4757', 16, true);

          // Damage all enemies in blast radius
          this.enemies.forEach(e => {
            const dist = Math.hypot(e.x - str.x, e.y - str.y);
            if (dist < 85) {
              const dmg = Math.round(110 * (1 - dist / 95));
              e.hp -= dmg;
              this.addFloatingText(`-${dmg}`, e.x, e.y - 15, '#ff4757', 15);
            }
          });
        }
      }

      // --- Tactical Repair Drone ---
      if (str.type === 'repair_drone') {
        str.healTimer = (str.healTimer || 0) + dt;
        if (str.healTimer >= 1.0) {
          str.healTimer = 0;
          // Heal active core if within range
          const activeCore = this.cores.find(c => c.isActive && c.hp > 0);
          if (activeCore && Math.hypot(activeCore.x - str.x, activeCore.y - str.y) < str.radius + activeCore.radius) {
            if (activeCore.hp < activeCore.maxHp) {
              const heal = Math.min(activeCore.maxHp - activeCore.hp, 20);
              activeCore.hp += heal;
              this.addFloatingText(`+${heal} NÚCLEO 💚`, activeCore.x, activeCore.y - 45, '#2ed573', 15, true);
              sound.playUpgradeSuccess();
            }
          }
          // Also heals nearby players and allies
          if (Math.hypot(this.playerPos.x - str.x, this.playerPos.y - str.y) < str.radius) {
            const leader = this.squadMembers[0];
            if (leader.isAlive && leader.currentHp < leader.maxHp) {
              leader.currentHp = Math.min(leader.maxHp, leader.currentHp + 15);
              this.addFloatingText('+15 HP 💚', this.playerPos.x, this.playerPos.y - 20, '#2ed573', 14);
            }
          }
          this.allies.forEach(a => {
            if (a.memberState.isAlive && a.memberState.currentHp < a.memberState.maxHp && Math.hypot(a.x - str.x, a.y - str.y) < str.radius) {
              a.memberState.currentHp = Math.min(a.memberState.maxHp, a.memberState.currentHp + 15);
            }
          });
          // Pulse green particle aura
          for (let p = 0; p < 6; p++) {
            const ang = Math.random() * Math.PI * 2;
            const dist = Math.random() * str.radius;
            this.particles.push({
              x: str.x + Math.cos(ang) * dist,
              y: str.y + Math.sin(ang) * dist,
              vx: 0,
              vy: -25,
              color: '#2ed573',
              radius: 2,
              life: 0.5,
              maxLife: 0.5
            });
          }
        }
      }

      if (str.type === 'sap_pool') {
        if (Math.hypot(this.playerPos.x - str.x, this.playerPos.y - str.y) < str.radius) {
          this.squadMembers[0].currentHp = Math.min(this.squadMembers[0].maxHp, this.squadMembers[0].currentHp + dt * 16);
        }
        this.allies.forEach(a => {
          if (Math.hypot(a.x - str.x, a.y - str.y) < str.radius) {
            a.memberState.currentHp = Math.min(a.memberState.maxHp, a.memberState.currentHp + dt * 16);
          }
        });
      }
    });

    this.structures = this.structures.filter(s => s.lifeTimer < s.maxLife && (s.hp === undefined || s.hp > 0));
  }

  // --- Projectiles, Collisions & Bio-Tech Synergy Detection ---

  private updateProjectiles(dt: number) {
    const activeCore = this.cores.find(c => c.isActive && c.hp > 0);

    this.projectiles.forEach(p => {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;

      if (p.type === 'thorn' && p.owner !== 'enemy') {
        const target = this.enemies.find(e => Math.hypot(e.x - p.x, e.y - p.y) < 200);
        if (target) {
          const ang = Math.atan2(target.y - p.y, target.x - p.x);
          p.vx += Math.cos(ang) * 450 * dt;
          p.vy += Math.sin(ang) * 450 * dt;
        }
      }

      // Check Crystal / Shield refraction synergy
      if (!p.isRefracted && (p.owner === 'player' || p.owner === 'ally')) {
        for (const str of this.structures) {
          if ((str.type === 'crystal_wall' || str.type === 'holo_shield') && Math.hypot(str.x - p.x, str.y - p.y) < str.radius) {
            p.isRefracted = true;
            p.damage = Math.round(p.damage * 1.5 * this.getSynergyMultiplier());
            p.color = '#5ce1e6';

            const currentAng = Math.atan2(p.vy, p.vx);
            // Pass isRefracted = true to prevent infinite geometric self-replication
            this.spawnProjectile(p.x, p.y, currentAng + 0.25, 380, p.damage, p.owner, '#5ce1e6', 'laser', 0.6, 4, 1, true);
            this.spawnProjectile(p.x, p.y, currentAng - 0.25, 380, p.damage, p.owner, '#5ce1e6', 'laser', 0.6, 4, 1, true);

            this.addFloatingText('¡REFRACCIÓN PRISMÁTICA!', p.x, p.y - 25, '#5ce1e6', 15, true);
            sound.playSynergyCombo();
            this.stats.combosTriggered++;
            break;
          }
        }
      }

      // Friendly Projectiles vs Enemies
      if (p.owner === 'player' || p.owner === 'ally') {
        for (const enemy of this.enemies) {
          if (Math.hypot(enemy.x - p.x, enemy.y - p.y) < enemy.radius + p.radius) {
            const combo = checkSynergyInteraction(p.type, {
              isRooted: enemy.isRooted,
              isCoveredInSap: enemy.isSapCovered,
              isMarkedByDrone: enemy.isMarkedByDrone
            });

            let finalDamage = p.damage;
            if (combo && combo.triggered) {
              finalDamage = Math.round(finalDamage * combo.bonusDamageMultiplier * this.getSynergyMultiplier());
              this.addFloatingText(combo.name, enemy.x, enemy.y - 30, combo.color, 17, true);
              sound.playSynergyCombo();
              this.stats.combosTriggered++;
              this.createExplosion(enemy.x, enemy.y, 60, finalDamage * 0.4, combo.color, p.type);
            }

            if (enemy.isMarkedByDrone) {
              finalDamage = Math.round(finalDamage * 1.4);
            }

            enemy.hp -= finalDamage;
            enemy.flashTimer = 0.08;
            this.stats.damageDealt += finalDamage;

            this.addFloatingText(`${finalDamage}`, enemy.x + (Math.random() - 0.5) * 20, enemy.y - 15, combo ? combo.color : '#ffd166', combo ? 18 : 13);
            sound.playHit();

            for (let k = 0; k < 3; k++) {
              this.particles.push({
                x: p.x,
                y: p.y,
                vx: (Math.random() - 0.5) * 100,
                vy: (Math.random() - 0.5) * 100,
                color: p.color,
                radius: 2.5,
                life: 0.2,
                maxLife: 0.2
              });
            }

            if (p.piercesLeft && p.piercesLeft > 1) {
              p.piercesLeft--;
            } else {
              p.life = 0;
            }
            break;
          }
        }
      } else {
        // Enemy Projectiles vs Player
        if (this.playerInvulnTimer <= 0 && Math.hypot(this.playerPos.x - p.x, this.playerPos.y - p.y) < 14 + p.radius) {
          const effectiveDamage = this.getEffectiveIncomingDamage(p.damage);
          this.squadMembers[0].currentHp -= effectiveDamage;
          this.timeSinceLastDamageTaken = 0;
          this.playerInvulnTimer = 0.5;
          this.stats.damageTaken += effectiveDamage;
          this.screenShake = 0.18;
          sound.playHit();
          this.addFloatingText(`-${effectiveDamage}`, this.playerPos.x, this.playerPos.y - 20, '#ff4757', 16);
          p.life = 0;
        }

        // Enemy Projectiles vs Allies
        if (p.life > 0) {
          for (const ally of this.allies) {
            if (!ally.memberState.isAlive) continue;
            if (ally.invulnTimer <= 0 && Math.hypot(ally.x - p.x, ally.y - p.y) < 13 + p.radius) {
              ally.memberState.currentHp -= p.damage;
              ally.invulnTimer = 0.45;
              this.addFloatingText(`-${p.damage}`, ally.x, ally.y - 20, '#ff4757', 14);
              if (ally.memberState.currentHp <= 0) {
                ally.memberState.currentHp = 0;
                ally.memberState.isAlive = false;
                this.addFloatingText(`¡${ally.charDef.name.toUpperCase()} CAÍDO!`, ally.x, ally.y - 30, '#ff4757', 16, true);
              }
              p.life = 0;
              break;
            }
          }
        }

        // Enemy Projectiles vs Active Core
        if (p.life > 0 && activeCore && Math.hypot(activeCore.x - p.x, activeCore.y - p.y) < activeCore.radius + p.radius) {
          activeCore.hp -= p.damage * 0.85;
          this.addFloatingText(`-${Math.round(p.damage * 0.85)}`, activeCore.x, activeCore.y - 20, '#ff4757', 14);
          p.life = 0;
        }

        // Enemy Projectiles vs Escort Titan
        if (p.life > 0 && this.escortTitan && this.escortTitan.hp > 0 && Math.hypot(this.escortTitan.x - p.x, this.escortTitan.y - p.y) < this.escortTitan.radius + p.radius) {
          this.escortTitan.hp -= p.damage;
          this.addFloatingText(`-${p.damage}`, this.escortTitan.x, this.escortTitan.y - 25, '#ff4757', 14);
          p.life = 0;
        }

        // Enemy Projectiles vs Structures
        if (p.life > 0) {
          this.structures.forEach(str => {
            if (str.hp && Math.hypot(str.x - p.x, str.y - p.y) < str.radius) {
              str.hp -= p.damage;
              p.life = 0;
            }
          });
        }
      }
    });

    // Remove dead enemies & grant rewards
    this.enemies = this.enemies.filter(e => {
      if (e.hp <= 0) {
        if (e.isKamikaze && !e.hasDetonated) {
          this.detonateKamikazeDrone(e, true);
        }
        this.stats.enemiesKilled++;
        this.squadMembers[0].ultCharge = Math.min(100, this.squadMembers[0].ultCharge + 6);
        this.createExplosion(e.x, e.y, e.radius * 2, 0, e.color, 'plasma');

        // Tactical Scrap Reward on kill
        const scrapReward = e.type === 'boss_behemoth' ? 80 : e.type === 'tank' ? 25 : e.type === 'sniper' ? 15 : 8;
        if (this.scrap < this.maxScrap) {
          this.scrap = Math.min(this.maxScrap, this.scrap + scrapReward);
          if (Math.random() < 0.35) {
            this.addFloatingText(`+${scrapReward} ⚙️`, e.x, e.y - 30, '#ff9d42', 12);
          }
        }

        // Health Nanite & Shield Cell drop mechanics - STRICT EXACT LIMIT
        // Caps active drops and per-wave/interval drops to avoid overwhelming player advantage
        const maxActivePickups = this.combatSettings.healthDrops === 'abundant' ? 3 : this.combatSettings.healthDrops === 'scarce' ? 1 : 2;
        const maxDropsPerWave = this.combatSettings.healthDrops === 'abundant' ? 3 : this.combatSettings.healthDrops === 'scarce' ? 1 : 2;

        const isUnderActiveCap = this.healthPickups.length < maxActivePickups;
        const canDropInMode = this.mission.type === 'survival'
          ? this.survivalPickupCooldown <= 0
          : this.wavePickupsDropped < maxDropsPerWave;

        let dropChance = 0.08;
        if (this.combatSettings.healthDrops === 'abundant') dropChance = 0.14;
        else if (this.combatSettings.healthDrops === 'scarce') dropChance = 0.04;

        if (e.type === 'boss_behemoth' || e.type === 'generator') {
          dropChance = 1.0;
        } else if (e.type === 'tank') {
          dropChance = 0.35;
        }

        if (isUnderActiveCap && canDropInMode && Math.random() < dropChance) {
          this.wavePickupsDropped++;
          if (this.mission.type === 'survival') {
            this.survivalPickupCooldown = 38.0; // In survival: exactly 1 drop every 38s maximum
          }
          this.healthPickups.push({
            id: `pickup_${Date.now()}_${Math.random()}`,
            x: e.x,
            y: e.y,
            healAmount: e.type === 'tank' || e.type === 'boss_behemoth' ? 35 : 20,
            life: 22.0,
            maxLife: 22.0,
            type: Math.random() < 0.25 ? 'shield_cell' : 'health_nanite'
          });
        }

        if (e.type === 'boss_behemoth') {
          sound.playBossExplosion();
          this.screenShake = 0.4;
        } else if (e.type === 'generator') {
          sound.playBossExplosion();
          this.screenShake = 0.3;
          const remaining = this.enemies.filter(other => other.type === 'generator' && other.id !== e.id).length;
          this.addFloatingText(
            remaining > 0
              ? `¡CAÑÓN MARCIANO DESTRUIDO! (QUEDAN ${remaining})`
              : '¡TODOS LOS CAÑONES DESTRUIDOS!',
            e.x,
            e.y - 50,
            '#ffd700',
            20,
            true
          );
        } else {
          sound.playEnemyExplode();
        }
        return false;
      }
      return true;
    });

    this.projectiles = this.projectiles.filter(p => p.life > 0);
  }

  private createExplosion(x: number, y: number, radius: number, damage: number, color: string, type: string) {
    for (let i = 0; i < 14; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 40 + Math.random() * 100;
      this.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        color,
        radius: 2.5 + Math.random() * 3,
        life: 0.3,
        maxLife: 0.3
      });
    }

    if (damage > 0) {
      this.enemies.forEach(e => {
        if (Math.hypot(e.x - x, e.y - y) < radius) {
          e.hp -= damage;
          e.flashTimer = 0.1;
        }
      });
    }
  }

  private detonateKamikazeDrone(enemy: EnemyEntity, killedByPlayer: boolean) {
    if (enemy.hasDetonated) return;
    enemy.hasDetonated = true;
    enemy.hp = 0;
    const blastRadius = 90;
    const blastDamage = enemy.damage;

    sound.playBossExplosion();
    this.screenShake = 0.32;

    // Fiery shockwave explosion particles
    for (let i = 0; i < 28; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 60 + Math.random() * 180;
      this.particles.push({
        x: enemy.x,
        y: enemy.y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        color: i % 3 === 0 ? '#ffffff' : (i % 2 === 0 ? '#ffd700' : '#ff4757'),
        radius: 3 + Math.random() * 3.5,
        life: 0.45,
        maxLife: 0.45
      });
    }

    if (killedByPlayer) {
      this.addFloatingText('💥 ¡KAMIKAZE INTERCEPTADO!', enemy.x, enemy.y - 35, '#2ed573', 18, true);
      // Splash damage to nearby enemies as reward for shooting it down in advance!
      this.enemies.forEach(other => {
        if (other.id !== enemy.id && other.hp > 0) {
          const d = Math.hypot(other.x - enemy.x, other.y - enemy.y);
          if (d < blastRadius) {
            other.hp -= Math.round(blastDamage * 0.75);
            other.flashTimer = 0.12;
            this.addFloatingText(`-${Math.round(blastDamage * 0.75)}`, other.x, other.y - 20, '#ffd166', 15);
          }
        }
      });
    } else {
      this.addFloatingText('💥 ¡DETONACIÓN KAMIKAZE!', enemy.x, enemy.y - 35, '#ff4757', 20, true);

      // Damage Active Core if in blast radius
      const activeCore = this.cores.find(c => c.isActive && c.hp > 0);
      if (activeCore && Math.hypot(activeCore.x - enemy.x, activeCore.y - enemy.y) < activeCore.radius + blastRadius) {
        activeCore.hp -= blastDamage;
        this.addFloatingText(`-${blastDamage}`, activeCore.x, activeCore.y - 25, '#ff4757', 18, true);
        sound.playCoreWarning();
      }

      // Damage Escort Titan if in blast radius
      if (this.escortTitan && this.escortTitan.hp > 0 && Math.hypot(this.escortTitan.x - enemy.x, this.escortTitan.y - enemy.y) < this.escortTitan.radius + blastRadius) {
        this.escortTitan.hp -= blastDamage;
        this.addFloatingText(`-${blastDamage}`, this.escortTitan.x, this.escortTitan.y - 25, '#ff4757', 18, true);
      }

      // Damage Player if in blast radius
      if (this.playerInvulnTimer <= 0 && Math.hypot(this.playerPos.x - enemy.x, this.playerPos.y - enemy.y) < 14 + blastRadius) {
        const effDmg = this.getEffectiveIncomingDamage(blastDamage);
        this.squadMembers[0].currentHp -= effDmg;
        this.playerInvulnTimer = 0.8;
        this.stats.damageTaken += effDmg;
        this.addFloatingText(`-${effDmg}`, this.playerPos.x, this.playerPos.y - 20, '#ff4757', 18, true);
      }

      // Damage Allies in blast radius
      this.allies.forEach(ally => {
        if (!ally.memberState.isAlive) return;
        if (ally.invulnTimer <= 0 && Math.hypot(ally.x - enemy.x, ally.y - enemy.y) < 14 + blastRadius) {
          ally.memberState.currentHp -= blastDamage;
          ally.invulnTimer = 0.6;
          this.addFloatingText(`-${blastDamage}`, ally.x, ally.y - 20, '#ff4757', 16);
          if (ally.memberState.currentHp <= 0) {
            ally.memberState.currentHp = 0;
            ally.memberState.isAlive = false;
            this.addFloatingText(`¡${ally.charDef.name.toUpperCase()} CAÍDO!`, ally.x, ally.y - 30, '#ff4757', 16, true);
          }
        }
      });

      // Damage Player Structures in blast radius
      this.structures.forEach(str => {
        if (str.hp && Math.hypot(str.x - enemy.x, str.y - enemy.y) < str.radius + blastRadius) {
          str.hp -= blastDamage;
        }
      });
    }
  }

  private updateParticlesAndText(dt: number) {
    this.particles.forEach(p => {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
    });
    this.particles = this.particles.filter(p => p.life > 0);

    this.floatingTexts.forEach(ft => {
      ft.y -= 30 * dt;
      ft.life -= dt;
    });
    this.floatingTexts = this.floatingTexts.filter(ft => ft.life > 0);
  }

  public addFloatingText(text: string, x: number, y: number, color: string, fontSize: number = 14, isCombo: boolean = false) {
    this.floatingTexts.push({
      id: `ft_${Date.now()}_${Math.random()}`,
      text,
      x,
      y,
      color,
      fontSize,
      life: isCombo ? 2.0 : 1.0,
      maxLife: isCombo ? 2.0 : 1.0,
      isCombo
    });
  }

  private updatePickups(dt: number) {
    this.healthPickups.forEach(p => {
      p.life -= dt;

      // Magnetic attraction to player if nearby
      const distToPlayer = Math.hypot(this.playerPos.x - p.x, this.playerPos.y - p.y);
      if (distToPlayer < 95) {
        const ang = Math.atan2(this.playerPos.y - p.y, this.playerPos.x - p.x);
        const magnetSpeed = 260 * (1 - distToPlayer / 95) + 110;
        p.x += Math.cos(ang) * magnetSpeed * dt;
        p.y += Math.sin(ang) * magnetSpeed * dt;
      }

      // Collect pickup
      if (distToPlayer < 30) {
        p.life = 0;
        sound.playNanitePickup();

        const leader = this.squadMembers[0];
        const oldHp = leader.currentHp;
        leader.currentHp = Math.min(leader.maxHp, leader.currentHp + p.healAmount);
        const diff = Math.round(leader.currentHp - oldHp);

        // Also heal squad members a bit
        this.allies.forEach(a => {
          if (a.memberState.isAlive) {
            a.memberState.currentHp = Math.min(a.memberState.maxHp, a.memberState.currentHp + Math.round(p.healAmount * 0.5));
          }
        });

        this.addFloatingText(
          p.type === 'shield_cell'
            ? `+${p.healAmount} ESCUDO / VIDA 🛡️`
            : `+${diff > 0 ? diff : p.healAmount} HP 💚 (NANOBOTS)`,
          this.playerPos.x,
          this.playerPos.y - 30,
          '#2ed573',
          16,
          true
        );

        // Sparkle collection particles
        for (let i = 0; i < 10; i++) {
          const ang = Math.random() * Math.PI * 2;
          const spd = 50 + Math.random() * 60;
          this.particles.push({
            x: this.playerPos.x,
            y: this.playerPos.y,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd,
            color: '#2ed573',
            radius: 2.5,
            life: 0.35,
            maxLife: 0.35
          });
        }
      }
    });

    this.healthPickups = this.healthPickups.filter(p => p.life > 0);
  }

  // --- Victory / Defeat & Progression Conditions ---

  private promoteNextLeader(): boolean {
    // Find surviving squad ally
    const survivorSquadIdx = this.squadMembers.findIndex((m, idx) => idx > 0 && m.isAlive && m.currentHp > 0);
    if (survivorSquadIdx === -1) {
      return false; // No survivors available
    }

    // Find the corresponding ally entity before modifying arrays
    const survivorAllyIdx = this.allies.findIndex(a => a.memberState.defId === this.squadMembers[survivorSquadIdx].defId);
    let newPos = { x: this.playerPos.x, y: this.playerPos.y };
    if (survivorAllyIdx !== -1) {
      newPos = { x: this.allies[survivorAllyIdx].x, y: this.allies[survivorAllyIdx].y };
      // Remove the promoted ally from the autonomous allies list
      this.allies.splice(survivorAllyIdx, 1);
    }

    // Remove the fallen leader from index 0
    const [fallenLeader] = this.squadMembers.splice(0, 1);
    fallenLeader.isAlive = false;
    fallenLeader.currentHp = 0;

    // Find the survivor in the remaining squad members (index shifted by -1)
    const adjustedSurvivorIdx = survivorSquadIdx - 1;
    const [promotedMember] = this.squadMembers.splice(adjustedSurvivorIdx, 1);

    // Insert promoted member at the front as the new leader
    this.squadMembers.unshift(promotedMember);
    // Put fallen leader at the end of the squad list as a fallen support
    this.squadMembers.push(fallenLeader);

    // Place the player at the promoted ally's position
    this.playerPos.x = newPos.x;
    this.playerPos.y = newPos.y;
    this.playerPos.vx = 0;
    this.playerPos.vy = 0;
    this.playerInvulnTimer = 3.0; // 3 seconds invulnerability on succession
    this.screenShake = 0.35;

    // Add fallen leader as a fallen ally entity so squad structure stays consistent
    const fallenDef = CHARACTERS.find(c => c.id === fallenLeader.defId);
    if (fallenDef) {
      this.allies.push({
        charDef: fallenDef,
        memberState: fallenLeader,
        x: newPos.x + 35,
        y: newPos.y + 35,
        vx: 0,
        vy: 0,
        targetX: newPos.x + 35,
        targetY: newPos.y + 35,
        fireTimer: 0,
        invulnTimer: 0,
        walkCycle: 0,
        recoil: 0,
        aimAngle: 0
      });
    }

    // Sound and visual effects
    sound.playEmergencyRevive();
    const promotedChar = CHARACTERS.find(c => c.id === promotedMember.defId);
    const newLeaderName = promotedChar ? promotedChar.name.toUpperCase() : 'NUEVO LÍDER';

    this.addFloatingText(`⭐ ¡${newLeaderName} ASUME EL LIDERAZGO! ⭐`, this.playerPos.x, this.playerPos.y - 70, '#5ce1e6', 22, true);
    this.addFloatingText('⚡ ¡ESCUDO DE SUCESIÓN ACTIVO! ⚡', this.playerPos.x, this.playerPos.y - 45, '#ffd700', 16, true);

    // Push away nearby enemies
    this.enemies.forEach(e => {
      const d = Math.hypot(e.x - this.playerPos.x, e.y - this.playerPos.y);
      if (d < 220) {
        const ang = Math.atan2(e.y - this.playerPos.y, e.x - this.playerPos.x);
        e.x += Math.cos(ang) * 110;
        e.y += Math.sin(ang) * 110;
        e.isRooted = true;
        e.rootTimer = 2.0;
      }
    });

    // Golden & Cyan energy shockwave
    for (let i = 0; i < 28; i++) {
      const ang = (i * Math.PI * 2) / 28;
      this.particles.push({
        x: this.playerPos.x,
        y: this.playerPos.y,
        vx: Math.cos(ang) * 180,
        vy: Math.sin(ang) * 180,
        color: i % 2 === 0 ? '#5ce1e6' : '#ffd700',
        radius: 3.5,
        life: 0.7,
        maxLife: 0.7
      });
    }

    return true;
  }

  private checkEndConditions() {
    // Player Defeat & Emergency Shield check
    if (this.squadMembers[0].currentHp <= 0) {
      if (this.combatSettings.emergencyShield && this.emergencyShieldAvailable) {
        this.emergencyShieldAvailable = false;
        const leader = this.squadMembers[0];
        leader.currentHp = Math.round(leader.maxHp * 0.5);
        this.playerInvulnTimer = 2.5;

        sound.playEmergencyRevive();
        this.screenShake = 0.3;

        // Clear or push back nearby swarm enemies
        this.enemies.forEach(e => {
          const d = Math.hypot(e.x - this.playerPos.x, e.y - this.playerPos.y);
          if (d < 190) {
            e.hp -= 40;
            const ang = Math.atan2(e.y - this.playerPos.y, e.x - this.playerPos.x);
            e.x += Math.cos(ang) * 95;
            e.y += Math.sin(ang) * 95;
            e.isRooted = true;
            e.rootTimer = 2.0;
          }
        });

        // Golden shockwave
        for (let i = 0; i < 24; i++) {
          const ang = (i * Math.PI * 2) / 24;
          this.particles.push({
            x: this.playerPos.x,
            y: this.playerPos.y,
            vx: Math.cos(ang) * 160,
            vy: Math.sin(ang) * 160,
            color: '#ffd700',
            radius: 3.5,
            life: 0.6,
            maxLife: 0.6
          });
        }

        this.addFloatingText('✨ ¡DESFIBRILADOR DE EMERGENCIA ACTIVADO! ✨', this.playerPos.x, this.playerPos.y - 65, '#ffd700', 22, true);
        return;
      }

      // Check if any squad member survives to take the lead
      if (this.promoteNextLeader()) {
        return;
      }

      this.triggerGameOver();
      return;
    }

    // Defense Mode: Progression per selected Core
    if (this.mission.type === 'defense') {
      const activeCore = this.cores.find(c => c.isActive);

      if (activeCore && activeCore.hp <= 0) {
        this.triggerGameOver();
        return;
      }

      // Check if current wave is cleared
      if (this.waveActive && this.enemiesToSpawnInWave <= 0 && this.enemies.length === 0 && activeCore) {
        if (this.currentWave < this.maxWaves) {
          this.currentWave++;
          this.startNextWave();
        } else {
          // Core defended successfully!
          activeCore.isDefended = true;
          activeCore.isActive = false;
          this.waveActive = false;
          this.selectedCoreId = null;

          sound.playVictoryFanfare();
          this.addFloatingText(`¡${activeCore.name.toUpperCase()} ASEGURADO!`, activeCore.x, activeCore.y - 60, '#2ed573', 22, true);

          // Check if all cores are defended
          const allDefended = this.cores.every(c => c.isDefended);
          if (allDefended) {
            // Open extraction portal in the center
            if (this.extractionPortal) {
              this.extractionPortal.isOpen = true;
              this.addFloatingText('¡TODOS LOS NÚCLEOS ASEGURADOS! ¡VÓRTICE CENTRAL ABIERTO!', this.mission.worldSize.width / 2, this.mission.worldSize.height / 2 - 80, '#00f5ff', 24, true);
              sound.playUpgradeSuccess();

              // Grand burst of cosmic electric blue particles
              for (let i = 0; i < 50; i++) {
                const ang = (i * Math.PI * 2) / 50;
                const spd = 100 + Math.random() * 150;
                this.particles.push({
                  x: this.extractionPortal.x,
                  y: this.extractionPortal.y,
                  vx: Math.cos(ang) * spd,
                  vy: Math.sin(ang) * (spd * 0.75),
                  color: i % 3 === 0 ? '#ffffff' : i % 3 === 1 ? '#00f5ff' : '#0090ff',
                  radius: 2 + Math.random() * 2.5,
                  life: 1.4,
                  maxLife: 1.4
                });
              }
            }
          } else {
            this.waitingForCoreSelection = true;
            this.moveInput = { x: 0, y: 0 };
            this.aimInput = { active: false, x: 0, y: 0 };
            this.isAttacking = false;
            this.isMouseDown = false;
            this.addFloatingText('¡ELIGE EL SIGUIENTE NÚCLEO A DEFENDER!', this.playerPos.x, this.playerPos.y - 60, '#ff9d42', 20, true);
          }
        }
      }
      return;
    }

    // Sabotage Victory
    if (this.mission.type === 'sabotage') {
      const generatorsLeft = this.enemies.filter(e => e.type === 'generator');
      if (generatorsLeft.length === 0) {
        this.triggerVictory();
        return;
      }
    }

    // Boss Hunt Victory
    if (this.mission.type === 'boss_hunt') {
      const boss = this.enemies.find(e => e.type === 'boss_behemoth');
      if (!boss) {
        this.triggerVictory();
        return;
      }
    }

    // Escort Victory
    if (this.mission.type === 'escort' && this.escortTitan) {
      if (this.escortTitan.currentWaypointIdx === this.escortTitan.waypoints.length - 1) {
        this.triggerVictory();
        return;
      }
    }

    // Survival Mode Victory (When timer reaches 0)
    if (this.mission.type === 'survival') {
      if (this.survivalTimeRemaining <= 0) {
        this.triggerVictory();
        return;
      }
    }

    // General Wave progression
    if (this.waveActive && this.enemiesToSpawnInWave <= 0 && this.enemies.length === 0) {
      if (this.currentWave < this.maxWaves) {
        this.currentWave++;
        this.startNextWave();
      } else if (this.mission.type === 'survival') {
        this.currentWave++;
        this.startNextWave();
      }
    }
  }

  // --- Rendering Engine ---

  public render() {
    if (this.is3DMode) {
      this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
      return;
    }
    this.combatSettings = getSavedCombatSettings();
    const ctx = this.ctx;
    const W = this.canvas.width;
    const H = this.canvas.height;
    const is3D = this.combatSettings.perspective3D !== false;

    ctx.clearRect(0, 0, W, H);
    ctx.save();

    // Screen Shake
    if (this.screenShake > 0) {
      const shakeAmt = this.screenShake * 12;
      ctx.translate((Math.random() - 0.5) * shakeAmt, (Math.random() - 0.5) * shakeAmt);
    }

    // Camera Translation
    ctx.translate(W / 2 - this.camera.x, H / 2 - this.camera.y);

    // 1. Draw Terrain & Mountains (Mars Martian Look)
    this.drawTerrain();

    // 2. Draw Health / Nanite Pickups on Ground (Floating with 3D shadow)
    this.drawPickups();

    // 3. Draw Extraction Portal
    this.drawExtractionPortal();

    // 4. Draw Floor Decals (Sap pools, EMP zones, titan trajectory path)
    this.drawGroundDecals();

    // 5. Draw Tactical Aiming Warning Lines (Snipers & Generators on the floor)
    this.drawEnemyAimGuides();

    // 6. Draw Brawl Stars Style Ground Aim Reticle (Under characters)
    this.drawGroundAimReticle();

    // 7. STANDING ENTITIES LAYER
    if (is3D) {
      // Collect all standing entities for Y-Sorting (Painter's Depth Algorithm)
      const renderList: { y: number; draw: () => void }[] = [];

      // Structures (crystal walls, holo shields, turrets)
      for (const str of this.structures) {
        if (str.type !== 'sap_pool' && str.type !== 'emp_zone') {
          renderList.push({
            y: str.y + str.radius * 0.45,
            draw: () => this.drawSingleStructure(str)
          });
        }
      }

      // Objectives (Cores & Escort Titan)
      for (const core of this.cores) {
        renderList.push({
          y: core.y + core.radius * 0.5,
          draw: () => this.drawSingleCore(core)
        });
      }
      if (this.escortTitan && this.escortTitan.hp > 0) {
        renderList.push({
          y: this.escortTitan.y + this.escortTitan.radius * 0.45,
          draw: () => this.drawSingleTitan(this.escortTitan!)
        });
      }

      // Enemies
      for (const e of this.enemies) {
        renderList.push({
          y: e.y + e.radius * 0.5,
          draw: () => {
            drawProceduralEnemy(ctx, e, this.globalTime, true);
          }
        });
      }

      // Boss shield drones
      if (this.bossState && this.bossState.shieldDrones) {
        for (const d of this.bossState.shieldDrones) {
          if (d.hp > 0) {
            renderList.push({
              y: d.y + 8,
              draw: () => this.drawSingleDrone(d)
            });
          }
        }
      }

      // Allies
      for (const ally of this.allies) {
        if (ally.memberState.isAlive) {
          renderList.push({
            y: ally.y + 12,
            draw: () => this.drawSingleAlly(ally)
          });
        }
      }

      // Player
      if (this.squadMembers[0].isAlive) {
        renderList.push({
          y: this.playerPos.y + 12,
          draw: () => this.drawSinglePlayer()
        });
      }

      // Depth sort: back-to-front by Y
      renderList.sort((a, b) => a.y - b.y);

      for (const item of renderList) {
        item.draw();
      }
    } else {
      // Classic flat 2D layers
      this.drawStructures();
      this.drawObjectives();
      this.drawEnemies();
      this.drawAllies();
      this.drawPlayer();
    }

    // 8. Overhead Flying Objects Layer (Projectiles, Particles, Floating Text)
    this.drawProjectiles();
    this.drawParticles();
    this.drawFloatingTexts();

    ctx.restore();
  }

  private drawPickups() {
    const ctx = this.ctx;
    const is3D = this.combatSettings.perspective3D !== false;

    this.healthPickups.forEach(p => {
      const pulse = 1 + Math.sin(this.globalTime * 6) * 0.16;
      const isBlinking = p.life < 5 && Math.floor(this.globalTime * 8) % 2 === 0;
      if (isBlinking) return;

      const bobbing = is3D ? Math.sin(this.globalTime * 4 + p.x) * 4 : 0;
      const yOffset = is3D ? -8 - bobbing : 0;

      ctx.save();
      ctx.translate(p.x, p.y);

      // In 3D: Soft Drop Shadow on the floor
      if (is3D) {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
        ctx.beginPath();
        ctx.ellipse(0, 10, 11, 5, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.translate(0, yOffset);

      // Glow halo
      ctx.fillStyle = p.type === 'shield_cell' ? 'rgba(92, 225, 230, 0.25)' : 'rgba(46, 213, 115, 0.25)';
      ctx.beginPath();
      ctx.arc(0, 0, 16 * pulse, 0, Math.PI * 2);
      ctx.fill();

      // Outer ring
      ctx.strokeStyle = p.type === 'shield_cell' ? '#5ce1e6' : '#2ed573';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(0, 0, 11 * pulse, 0, Math.PI * 2);
      ctx.stroke();

      // Core box / cross icon (with 3D bevel)
      ctx.fillStyle = p.type === 'shield_cell' ? '#0984e3' : '#1b4332';
      ctx.fillRect(-6, -6, 12, 12);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.2;
      ctx.strokeRect(-6, -6, 12, 12);

      // Cross symbol
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-1.5, -4.5, 3, 9);
      ctx.fillRect(-4.5, -1.5, 9, 3);

      ctx.restore();
    });
  }

  private drawTerrain() {
    const ctx = this.ctx;
    const worldW = this.mission.worldSize.width;
    const worldH = this.mission.worldSize.height;

    // Crisp pixel rendering without antialiasing blur
    ctx.imageSmoothingEnabled = false;

    // 1. Martian Tiled Floor (The Escapists style 64x64 pixel grid tiles)
    const tileSize = 64;
    const minTileX = Math.max(0, Math.floor((this.camera.x - this.canvas.width) / tileSize) * tileSize);
    const maxTileX = Math.min(worldW, Math.ceil((this.camera.x + this.canvas.width) / tileSize) * tileSize);
    const minTileY = Math.max(0, Math.floor((this.camera.y - this.canvas.height) / tileSize) * tileSize);
    const maxTileY = Math.min(worldH, Math.ceil((this.camera.y + this.canvas.height) / tileSize) * tileSize);

    // Deep Martian base floor
    ctx.fillStyle = '#26110a';
    ctx.fillRect(0, 0, worldW, worldH);

    // Draw textured floor tiles
    for (let tx = minTileX; tx < maxTileX; tx += tileSize) {
      for (let ty = minTileY; ty < maxTileY; ty += tileSize) {
        const tileHash = Math.abs(Math.sin(tx * 12.9898 + ty * 78.233) * 43758.5453);
        const tileVar = Math.floor(tileHash * 10) % 4;

        // Base tile tone
        if (tileVar === 0) {
          ctx.fillStyle = '#2c140c';
        } else if (tileVar === 1) {
          ctx.fillStyle = '#31170e';
        } else if (tileVar === 2) {
          ctx.fillStyle = '#28120b';
        } else {
          ctx.fillStyle = '#35190f';
        }
        ctx.fillRect(tx, ty, tileSize, tileSize);

        // Tile inner border / bevel (The Escapists compound paving)
        ctx.fillStyle = '#1c0c07'; // Bottom/Right shadow seam
        ctx.fillRect(tx, ty + tileSize - 2, tileSize, 2);
        ctx.fillRect(tx + tileSize - 2, ty, 2, tileSize);

        ctx.fillStyle = 'rgba(255, 140, 70, 0.08)'; // Top/Left highlight seam
        ctx.fillRect(tx, ty, tileSize - 2, 2);
        ctx.fillRect(tx, ty, 2, tileSize - 2);

        // Subtle Martian grit / screw rivets on tiles
        if (tileVar === 1) {
          ctx.fillStyle = '#170a06';
          ctx.fillRect(tx + 8, ty + 8, 3, 3);
          ctx.fillRect(tx + tileSize - 11, ty + 8, 3, 3);
          ctx.fillRect(tx + 8, ty + tileSize - 11, 3, 3);
          ctx.fillRect(tx + tileSize - 11, ty + tileSize - 11, 3, 3);
        } else if (tileVar === 3) {
          // Cracked tile detail
          ctx.fillStyle = '#150804';
          ctx.fillRect(tx + 20, ty + 24, 8, 2);
          ctx.fillRect(tx + 26, ty + 26, 4, 8);
          ctx.fillRect(tx + 28, ty + 34, 10, 2);
        }
      }
    }

    // 2. Blocky Pixelated Rock Formations (The Escapists 2.5D Crystalline Boulders)
    this.mountains.forEach(m => {
      ctx.save();
      const bw = Math.round(m.radiusX * 1.5);
      const bh = Math.round(m.radiusY * 1.3);
      const bx = Math.round(m.x - bw / 2);
      const by = Math.round(m.y - bh / 2);
      const depth = Math.round(m.height * 0.55); // Vertical 2.5D depth extrusion

      // Ground Drop Shadow (pixelated stepped shadow under rock)
      ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
      ctx.fillRect(bx - 6, by + bh - 4, bw + 12, depth + 10);
      ctx.fillRect(bx - 2, by + bh + depth + 4, bw + 4, 4);

      // 2.5D Extruded Front Wall / Rock Facade (Darker shadow face)
      ctx.fillStyle = '#1e0a05'; // Outline
      ctx.fillRect(bx - 2, by + depth - 2, bw + 4, bh + 4);

      ctx.fillStyle = '#3e160a'; // Dark face
      ctx.fillRect(bx, by + depth, bw, bh);

      // Vertical brick / stratified rock lines on the front face
      ctx.fillStyle = '#260c05';
      for (let s = 14; s < bw; s += 20) {
        ctx.fillRect(bx + s, by + depth, 3, bh);
      }
      ctx.fillRect(bx, by + depth + Math.floor(bh / 2), bw, 2);

      // Top Surface of the Rock / Platform (The Escapists walkable/solid top)
      ctx.fillStyle = '#180703'; // Outline
      ctx.fillRect(bx - 2, by - 2, bw + 4, bh + 4);

      ctx.fillStyle = '#7a2e16'; // Base top tone
      ctx.fillRect(bx, by, bw, bh);

      // Top surface bevels and facets
      ctx.fillStyle = '#a64220'; // Top highlight
      ctx.fillRect(bx, by, bw, 4);
      ctx.fillRect(bx, by, 4, bh);

      ctx.fillStyle = '#551f0e'; // Bottom facet shadow on top plate
      ctx.fillRect(bx + 4, by + bh - 5, bw - 4, 5);
      ctx.fillRect(bx + bw - 5, by + 4, 5, bh - 4);

      // Martian crystal / mineral veins in rock (pixel blocks)
      ctx.fillStyle = '#ff7728';
      ctx.fillRect(bx + Math.floor(bw * 0.3), by + Math.floor(bh * 0.3), 8, 4);
      ctx.fillRect(bx + Math.floor(bw * 0.3) + 4, by + Math.floor(bh * 0.3) + 4, 6, 6);

      ctx.fillStyle = '#ffd700';
      ctx.fillRect(bx + Math.floor(bw * 0.65), by + Math.floor(bh * 0.5), 6, 6);
      ctx.fillRect(bx + Math.floor(bw * 0.65) + 3, by + Math.floor(bh * 0.5) - 3, 4, 4);

      ctx.restore();
    });

    // 3. Perimeter Security Wall (The Escapists perimeter compound fences & hazard border)
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 10;
    ctx.strokeRect(0, 0, worldW, worldH);

    ctx.strokeStyle = '#ff7728';
    ctx.lineWidth = 4;
    ctx.strokeRect(4, 4, worldW - 8, worldH - 8);

    // Hazard Stripes on World Border
    ctx.fillStyle = '#ffd700';
    for (let bx = 16; bx < worldW; bx += 32) {
      ctx.fillRect(bx, 2, 12, 6);
      ctx.fillRect(bx, worldH - 8, 12, 6);
    }
    for (let by = 16; by < worldH; by += 32) {
      ctx.fillRect(2, by, 6, 12);
      ctx.fillRect(worldW - 8, by, 12, 6);
    }
  }

  private drawExtractionPortal() {
    if (!this.extractionPortal) return;
    const ctx = this.ctx;
    const p = this.extractionPortal;

    ctx.save();
    ctx.translate(p.x, p.y);

    if (p.isOpen) {
      const time = this.globalTime;
      const pulse = 1 + Math.sin(p.pulseAngle * 1.8) * 0.06;

      // 1. Outer Deep Cosmic Aura / Blue Glow
      const glowGrad = ctx.createRadialGradient(0, 0, 5, 0, 0, p.radius * 2.6 * pulse);
      glowGrad.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
      glowGrad.addColorStop(0.12, 'rgba(0, 225, 255, 0.85)');
      glowGrad.addColorStop(0.35, 'rgba(0, 140, 255, 0.6)');
      glowGrad.addColorStop(0.7, 'rgba(0, 40, 160, 0.25)');
      glowGrad.addColorStop(1, 'rgba(0, 20, 80, 0)');

      ctx.fillStyle = glowGrad;
      ctx.beginPath();
      ctx.arc(0, 0, p.radius * 2.6 * pulse, 0, Math.PI * 2);
      ctx.fill();

      // 2. Diamond / Almond-shaped crackling energy rift boundary (matching user's uploaded reference)
      const diamondW = p.radius * 2.9 * pulse;
      const diamondH = p.radius * 1.9 * pulse;

      // Outer crackling electric arcs along the diamond rift
      ctx.save();
      for (let arc = 0; arc < 4; arc++) {
        const jitter = Math.sin(time * 18 + arc * 1.6) * 3.5;
        ctx.strokeStyle = arc % 2 === 0 ? 'rgba(0, 245, 255, 0.85)' : 'rgba(255, 255, 255, 0.9)';
        ctx.lineWidth = arc % 2 === 0 ? 2.5 : 1.5;
        ctx.beginPath();
        ctx.moveTo(-diamondW / 2 - jitter, 0);
        ctx.quadraticCurveTo(0, -diamondH / 2 - jitter, diamondW / 2 + jitter, 0);
        ctx.quadraticCurveTo(0, diamondH / 2 + jitter, -diamondW / 2 - jitter, 0);
        ctx.stroke();
      }

      // Crackling lightning tendrils branching out from diamond vertices
      const corners = [
        { x: -diamondW / 2, y: 0, dx: -1, dy: 0 },
        { x: diamondW / 2, y: 0, dx: 1, dy: 0 },
        { x: 0, y: -diamondH / 2, dx: 0, dy: -1 },
        { x: 0, y: diamondH / 2, dx: 0, dy: 1 }
      ];
      ctx.strokeStyle = '#00f5ff';
      ctx.lineWidth = 1.8;
      corners.forEach((c, idx) => {
        ctx.beginPath();
        ctx.moveTo(c.x, c.y);
        const l1x = c.x + c.dx * 18 + Math.sin(time * 24 + idx) * 8;
        const l1y = c.y + c.dy * 18 + Math.cos(time * 24 + idx) * 8;
        ctx.lineTo(l1x, l1y);
        const l2x = l1x + c.dx * 16 + Math.sin(time * 32 + idx * 2) * 6;
        const l2y = l1y + c.dy * 16 + Math.cos(time * 32 + idx * 2) * 6;
        ctx.lineTo(l2x, l2y);
        ctx.stroke();
      });
      ctx.restore();

      // 3. Draw the swirling cosmic vortex sprite image
      const spriteLoaded = this.portalImg && this.portalImg.complete && this.portalImg.naturalWidth > 0;
      if (spriteLoaded && this.portalImg) {
        ctx.save();
        // Dynamic continuous rotation matching the cyclone swirl in the user's reference
        ctx.rotate(p.pulseAngle * 1.1);
        const spriteSize = p.radius * 3.4 * pulse;
        ctx.drawImage(this.portalImg, -spriteSize / 2, -spriteSize / 2, spriteSize, spriteSize);

        // Secondary counter-spinning ethereal layer for visual depth
        ctx.globalAlpha = 0.35 + Math.sin(p.pulseAngle * 2.5) * 0.15;
        ctx.rotate(-p.pulseAngle * 2.2);
        const innerSize = spriteSize * 0.76;
        ctx.drawImage(this.portalImg, -innerSize / 2, -innerSize / 2, innerSize, innerSize);
        ctx.restore();
      }

      // 4. Procedural Spiral Energy Strands (reinforcing the spiral arms)
      ctx.save();
      const numArms = 5;
      for (let a = 0; a < numArms; a++) {
        const baseAngle = (a * Math.PI * 2) / numArms + p.pulseAngle * 1.5;
        ctx.strokeStyle = a % 2 === 0 ? 'rgba(0, 240, 255, 0.75)' : 'rgba(120, 210, 255, 0.55)';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        for (let step = 0; step < 24; step++) {
          const t = step / 24;
          const r = p.radius * (1 - t * 0.9) * pulse;
          const theta = baseAngle + t * Math.PI * 2.2;
          const sx = Math.cos(theta) * r;
          const sy = Math.sin(theta) * r * 0.75; // slightly elliptical to match diamond rift aspect
          if (step === 0) ctx.moveTo(sx, sy);
          else ctx.lineTo(sx, sy);
        }
        ctx.stroke();
      }
      ctx.restore();

      // 5. Blinding White-Cyan Singularity Core
      ctx.save();
      const coreR = 10 + Math.sin(p.pulseAngle * 4) * 3;
      const coreGrad = ctx.createRadialGradient(0, 0, 1, 0, 0, coreR * 2.4);
      coreGrad.addColorStop(0, '#ffffff');
      coreGrad.addColorStop(0.35, '#a5f3fc');
      coreGrad.addColorStop(0.7, '#00d2ff');
      coreGrad.addColorStop(1, 'rgba(0, 210, 255, 0)');
      ctx.fillStyle = coreGrad;
      ctx.beginPath();
      ctx.arc(0, 0, coreR * 2.4, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(0, 0, coreR * 0.65, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // 6. Tactical Portal Tag
      ctx.font = "bold 13px 'Space Grotesk', sans-serif";
      ctx.fillStyle = '#38bdf8';
      ctx.textAlign = 'center';
      ctx.shadowColor = '#0284c7';
      ctx.shadowBlur = 8;
      ctx.fillText('¡VÓRTICE DE EXTRACCIÓN ABIERTO!', 0, -p.radius * 1.6 - 16);
      ctx.font = "bold 11px 'JetBrains Mono', monospace";
      ctx.fillStyle = '#e0f2fe';
      ctx.shadowBlur = 0;
      ctx.fillText('CRUZA EL RIFT PARA EVACUAR', 0, -p.radius * 1.6 - 3);
    } else {
      // Inactive / Dormant portal pad
      ctx.fillStyle = '#0c1524';
      ctx.beginPath();
      ctx.arc(0, 0, p.radius, 0, Math.PI * 2);
      ctx.fill();

      // Martian dormant border with blue runic markings
      ctx.strokeStyle = '#1e3a5f';
      ctx.lineWidth = 3;
      ctx.stroke();

      // Subtle rune ring
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(0, 0, p.radius * 0.65, 0, Math.PI * 2);
      ctx.stroke();

      ctx.font = "11px 'JetBrains Mono', monospace";
      ctx.fillStyle = '#64748b';
      ctx.textAlign = 'center';
      ctx.fillText('VÓRTICE INACTIVO', 0, -p.radius - 12);
      ctx.fillText('(Defiende todos los núcleos)', 0, -p.radius - 2);
    }

    ctx.restore();
  }

  private drawGroundDecals() {
    const ctx = this.ctx;

    // Ground pools (Sap pools, EMP zones)
    this.structures.forEach(str => {
      if (str.type === 'sap_pool') {
        ctx.save();
        const pulse = 1 + Math.sin(this.globalTime * 3) * 0.08;
        // Outer glowing seep
        ctx.fillStyle = 'rgba(72, 219, 251, 0.16)';
        ctx.beginPath();
        ctx.ellipse(str.x, str.y, str.radius * 1.08 * pulse, str.radius * 0.58 * pulse, 0, 0, Math.PI * 2);
        ctx.fill();

        // Inner concentrated sap
        ctx.fillStyle = 'rgba(0, 184, 212, 0.28)';
        ctx.beginPath();
        ctx.ellipse(str.x, str.y, str.radius * 0.85, str.radius * 0.44, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = '#48dbfb';
        ctx.lineWidth = 1.8;
        ctx.stroke();
        ctx.restore();
      } else if (str.type === 'emp_zone') {
        ctx.save();
        ctx.fillStyle = 'rgba(156, 136, 255, 0.2)';
        ctx.beginPath();
        ctx.ellipse(str.x, str.y, str.radius, str.radius * 0.55, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#9c88ff';
        ctx.lineWidth = 2;
        ctx.setLineDash([8, 6]);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      }
    });

    // Escort Titan Waypoints Path & Healing Ring
    if (this.escortTitan && this.escortTitan.hp > 0) {
      const titan = this.escortTitan;
      const pulse = Math.sin(this.globalTime * 3) * 0.15 + 1;

      if (titan.waypoints && titan.waypoints.length > 0) {
        ctx.save();
        ctx.strokeStyle = 'rgba(46, 213, 115, 0.45)';
        ctx.lineWidth = 2.5;
        ctx.setLineDash([8, 6]);
        ctx.beginPath();
        ctx.moveTo(titan.x, titan.y);
        for (let i = titan.currentWaypointIdx; i < titan.waypoints.length; i++) {
          ctx.lineTo(titan.waypoints[i].x, titan.waypoints[i].y);
        }
        ctx.stroke();
        ctx.setLineDash([]);

        // Extraction beacon marker
        const finalWp = titan.waypoints[titan.waypoints.length - 1];
        ctx.fillStyle = 'rgba(46, 213, 115, 0.25)';
        ctx.beginPath();
        ctx.ellipse(finalWp.x, finalWp.y, 24 * pulse, 12 * pulse, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#2ed573';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.restore();
      }

      if (titan.healPulseAnim > 0) {
        const waveProgress = 1 - titan.healPulseAnim / 1.2;
        const waveRadius = titan.radius + waveProgress * 280;
        const waveAlpha = Math.max(0, 1 - waveProgress);

        ctx.save();
        ctx.strokeStyle = `rgba(85, 239, 196, ${waveAlpha * 0.9})`;
        ctx.lineWidth = 4 * waveAlpha + 1;
        ctx.beginPath();
        ctx.ellipse(titan.x, titan.y, waveRadius, waveRadius * 0.65, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }
  }

  private drawEnemyAimGuides() {
    const ctx = this.ctx;
    this.enemies.forEach(e => {
      if (e.type === 'sniper' && e.fireTimer < 700) {
        ctx.save();
        const laserPulse = (700 - e.fireTimer) / 700;
        ctx.strokeStyle = `rgba(255, 45, 85, ${0.25 + laserPulse * 0.65})`;
        ctx.lineWidth = 1.2 + laserPulse * 1.8;
        ctx.setLineDash([6, 4]);
        ctx.beginPath();
        ctx.moveTo(e.x, e.y);
        ctx.lineTo(e.x + Math.cos(e.rotation) * (e.range || 520), e.y + Math.sin(e.rotation) * (e.range || 520));
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      } else if (e.type === 'generator' && e.fireTimer < 600) {
        ctx.save();
        const artPulse = (600 - e.fireTimer) / 600;
        ctx.strokeStyle = `rgba(255, 215, 0, ${0.25 + artPulse * 0.65})`;
        ctx.lineWidth = 2.2;
        ctx.setLineDash([8, 6]);
        ctx.beginPath();
        ctx.moveTo(e.x, e.y);
        ctx.lineTo(e.x + Math.cos(e.rotation) * 750, e.y + Math.sin(e.rotation) * 750);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      }
    });
  }

  // Authentic Brawl Stars Ground Aiming Projector Decal
  private drawGroundAimReticle() {
    if (!this.aimInput.active && !this.isMouseDown) return;

    let aimAngle = 0;
    if (this.aimInput.active) {
      aimAngle = Math.atan2(this.aimInput.y, this.aimInput.x);
    } else {
      const screenX = this.playerPos.x - this.camera.x + this.canvas.width / 2;
      const screenY = this.playerPos.y - this.camera.y + this.canvas.height / 2;
      aimAngle = Math.atan2(this.mousePos.y - screenY, this.mousePos.x - screenX);
    }

    const ctx = this.ctx;
    const is3D = this.combatSettings.perspective3D !== false;
    const startX = this.playerPos.x;
    const startY = this.playerPos.y + (is3D ? 10 : 0);
    const range = 160;

    ctx.save();
    ctx.translate(startX, startY);
    ctx.rotate(aimAngle);

    // Brawl Stars style aim corridor
    const corridorLength = range;
    const startWidth = 14;
    const endWidth = 24;

    // Glowing ground projector fill
    const grad = ctx.createLinearGradient(0, 0, corridorLength, 0);
    grad.addColorStop(0, 'rgba(255, 170, 70, 0.42)');
    grad.addColorStop(0.7, 'rgba(255, 120, 50, 0.22)');
    grad.addColorStop(1, 'rgba(255, 60, 60, 0.05)');

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(10, -startWidth / 2);
    ctx.lineTo(corridorLength, -endWidth / 2);
    ctx.arc(corridorLength, 0, endWidth / 2, -Math.PI / 2, Math.PI / 2);
    ctx.lineTo(10, startWidth / 2);
    ctx.closePath();
    ctx.fill();

    // Projected boundary outline
    ctx.strokeStyle = 'rgba(255, 215, 0, 0.7)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Animated forward traveling chevrons along aim path (Iconic Brawl Stars visual!)
    const chevronCycle = (this.globalTime * 140) % 36;
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    for (let dist = 28 + chevronCycle; dist < corridorLength - 15; dist += 36) {
      const alpha = Math.max(0, 1 - dist / corridorLength);
      ctx.strokeStyle = `rgba(255, 245, 185, ${alpha * 0.95})`;
      const w = 4 + (dist / corridorLength) * 5;
      ctx.beginPath();
      ctx.moveTo(dist - 5, -w);
      ctx.lineTo(dist + 2, 0);
      ctx.lineTo(dist - 5, w);
      ctx.stroke();
    }

    // End crosshair / impact reticle
    ctx.strokeStyle = '#ffd700';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(corridorLength, 0, 9, 0, Math.PI * 2);
    ctx.stroke();

    ctx.restore();
  }

  private drawStructures() {
    this.structures.forEach(str => this.drawSingleStructure(str));
  }

  private drawSingleStructure(str: PlacedStructure) {
    const ctx = this.ctx;
    const is3D = this.combatSettings.perspective3D !== false;

    ctx.save();
    if (str.type === 'crystal_wall') {
      if (is3D) {
        // Ground drop shadow
        ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
        ctx.beginPath();
        ctx.ellipse(str.x + 3, str.y + str.radius * 0.45, str.radius * 1.15, str.radius * 0.45, 0, 0, Math.PI * 2);
        ctx.fill();

        // 3D Faceted Crystal Spire Cluster (Brawl Stars Style)
        // Central Tall Spire
        this.drawCrystalSpire(ctx, str.x, str.y + 4, str.radius * 0.8, str.radius * 1.6, '#ff4757', '#8b0e22');
        // Left Spire
        this.drawCrystalSpire(ctx, str.x - str.radius * 0.45, str.y + 2, str.radius * 0.55, str.radius * 1.15, '#ff6b81', '#740a1b');
        // Right Spire
        this.drawCrystalSpire(ctx, str.x + str.radius * 0.45, str.y + 3, str.radius * 0.6, str.radius * 1.3, '#ff4757', '#5f0816');
      } else {
        ctx.fillStyle = 'rgba(255, 71, 87, 0.6)';
        ctx.beginPath();
        ctx.arc(str.x, str.y, str.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 3;
        ctx.stroke();
      }
    } else if (str.type === 'holo_shield') {
      if (is3D) {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
        ctx.beginPath();
        ctx.ellipse(str.x, str.y + str.radius * 0.4, str.radius * 1.05, str.radius * 0.4, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      const shieldGrad = ctx.createRadialGradient(str.x, str.y - 6, 2, str.x, str.y, str.radius);
      shieldGrad.addColorStop(0, 'rgba(92, 225, 230, 0.2)');
      shieldGrad.addColorStop(0.8, 'rgba(92, 225, 230, 0.45)');
      shieldGrad.addColorStop(1, 'rgba(255, 255, 255, 0.85)');
      ctx.fillStyle = shieldGrad;
      ctx.beginPath();
      ctx.arc(str.x, str.y - 4, str.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#5ce1e6';
      ctx.lineWidth = 2.5;
      ctx.stroke();
    } else if (str.type === 'turret') {
      if (is3D) {
        // Base plate shadow
        ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
        ctx.beginPath();
        ctx.ellipse(str.x, str.y + str.radius * 0.4, str.radius * 1.1, str.radius * 0.45, 0, 0, Math.PI * 2);
        ctx.fill();

        // 3D Metallic Base Bevel
        ctx.fillStyle = '#1c1f26';
        ctx.beginPath();
        ctx.ellipse(str.x, str.y + 4, str.radius, str.radius * 0.65, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#5ce1e6';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Elevated Gun Turret Pod
        const podY = str.y - 8;
        ctx.fillStyle = '#2f3542';
        ctx.beginPath();
        ctx.arc(str.x, podY, str.radius * 0.65, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        // Cyan central core light
        ctx.fillStyle = '#5ce1e6';
        ctx.beginPath();
        ctx.arc(str.x, podY, str.radius * 0.28, 0, Math.PI * 2);
        ctx.fill();

        // Dual barrels
        ctx.fillStyle = '#1e272e';
        ctx.fillRect(str.x - 3, podY - str.radius * 0.9, 6, str.radius * 0.75);
      } else {
        ctx.fillStyle = '#5ce1e6';
        ctx.beginPath();
        ctx.arc(str.x, str.y, str.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    } else if (str.type === 'sentry_turret') {
      // 3D Mars Sentry Turret
      if (is3D) {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
        ctx.beginPath();
        ctx.ellipse(str.x, str.y + 7, str.radius * 1.1, str.radius * 0.5, 0, 0, Math.PI * 2);
        ctx.fill();

        // Armored base
        ctx.fillStyle = '#261710';
        ctx.beginPath();
        ctx.ellipse(str.x, str.y + 4, str.radius, str.radius * 0.65, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ff7728';
        ctx.lineWidth = 2.5;
        ctx.stroke();

        // Swiveling Gun Pod
        const podY = str.y - 7;
        const rot = str.rotation || 0;
        ctx.save();
        ctx.translate(str.x, podY);
        ctx.rotate(rot);

        // Heavy twin barrels
        ctx.fillStyle = '#140c08';
        ctx.fillRect(4, -5, 15, 3.5);
        ctx.fillRect(4, 1.5, 15, 3.5);

        // Pod Body
        ctx.fillStyle = '#ff7728';
        ctx.beginPath();
        ctx.arc(0, 0, str.radius * 0.7, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ffd700';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Core Glowing Eye
        ctx.fillStyle = '#ffd700';
        ctx.beginPath();
        ctx.arc(2, 0, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // Health bar
        if (str.hp !== undefined && str.maxHp) {
          const hpPct = Math.max(0, str.hp / str.maxHp);
          ctx.fillStyle = 'rgba(0,0,0,0.6)';
          ctx.fillRect(str.x - 16, str.y - 24, 32, 4);
          ctx.fillStyle = '#ff9d42';
          ctx.fillRect(str.x - 16, str.y - 24, 32 * hpPct, 4);
        }
      } else {
        ctx.fillStyle = '#ff7728';
        ctx.beginPath();
        ctx.arc(str.x, str.y, str.radius, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (str.type === 'plasma_mine') {
      // Flashing Pulsing Proximity Mine
      const pulse = 0.5 + Math.sin(this.globalTime * 8) * 0.5;
      if (is3D) {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
        ctx.beginPath();
        ctx.ellipse(str.x, str.y + 3, str.radius * 0.4, str.radius * 0.2, 0, 0, Math.PI * 2);
        ctx.fill();

        // Detection ring (subtle)
        ctx.strokeStyle = `rgba(255, 71, 87, ${0.15 + pulse * 0.2})`;
        ctx.lineWidth = 1.5;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.arc(str.x, str.y, str.radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);

        // Mine Metal Base
        ctx.fillStyle = '#261114';
        ctx.beginPath();
        ctx.ellipse(str.x, str.y + 1, 10, 6, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ff4757';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Red flashing core beacon
        ctx.fillStyle = pulse > 0.4 ? '#ff4757' : '#ffa502';
        ctx.beginPath();
        ctx.arc(str.x, str.y - 2, 4, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = '#ff4757';
        ctx.beginPath();
        ctx.arc(str.x, str.y, 8, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (str.type === 'repair_drone') {
      // Hovering Field Drone & Healing Radius Aura
      const hoverY = str.y - 14 + Math.sin(this.globalTime * 4) * 3;
      if (is3D) {
        // Drop shadow on ground
        ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
        ctx.beginPath();
        ctx.ellipse(str.x, str.y + 6, 12, 6, 0, 0, Math.PI * 2);
        ctx.fill();

        // Pulsing emerald repair zone field
        ctx.fillStyle = 'rgba(46, 213, 115, 0.08)';
        ctx.beginPath();
        ctx.arc(str.x, str.y, str.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(46, 213, 115, 0.35)';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        // Drone Chassis
        ctx.fillStyle = '#1e382b';
        ctx.beginPath();
        ctx.arc(str.x, hoverY, 11, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#2ed573';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Cross icon
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(str.x - 4, hoverY - 1.5, 8, 3);
        ctx.fillRect(str.x - 1.5, hoverY - 4, 3, 8);

        // 4 Drone Rotor Wings
        for (let r = 0; r < 4; r++) {
          const rAng = this.globalTime * 14 + (r * Math.PI) / 2;
          ctx.strokeStyle = 'rgba(168, 255, 209, 0.7)';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(str.x, hoverY);
          ctx.lineTo(str.x + Math.cos(rAng) * 14, hoverY + Math.sin(rAng) * 8);
          ctx.stroke();
        }

        // Drone Health
        if (str.hp !== undefined && str.maxHp) {
          const hpPct = Math.max(0, str.hp / str.maxHp);
          ctx.fillStyle = 'rgba(0,0,0,0.6)';
          ctx.fillRect(str.x - 14, hoverY - 16, 28, 3.5);
          ctx.fillStyle = '#2ed573';
          ctx.fillRect(str.x - 14, hoverY - 16, 28 * hpPct, 3.5);
        }
      }
    }
    ctx.restore();
  }

  private drawCrystalSpire(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    w: number,
    h: number,
    litColor: string,
    shadowColor: string
  ) {
    ctx.save();
    // Shadow Facet (Right side)
    ctx.fillStyle = shadowColor;
    ctx.beginPath();
    ctx.moveTo(cx, cy - h);
    ctx.lineTo(cx + w, cy);
    ctx.lineTo(cx, cy + 3);
    ctx.closePath();
    ctx.fill();

    // Lit Facet (Left side facing sunlight)
    ctx.fillStyle = litColor;
    ctx.beginPath();
    ctx.moveTo(cx, cy - h);
    ctx.lineTo(cx - w, cy);
    ctx.lineTo(cx, cy + 3);
    ctx.closePath();
    ctx.fill();

    // Specular Razor Rim along top peak
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(cx - w * 0.45, cy - h * 0.45);
    ctx.lineTo(cx, cy - h);
    ctx.stroke();
    ctx.restore();
  }

  private drawObjectives() {
    this.cores.forEach(core => this.drawSingleCore(core));
    if (this.escortTitan && this.escortTitan.hp > 0) {
      this.drawSingleTitan(this.escortTitan);
    }
  }

  private drawSingleCore(core: { id: string; name: string; x: number; y: number; radius: number; hp: number; maxHp: number; isDefended: boolean; isActive: boolean }) {
    const ctx = this.ctx;
    const is3D = this.combatSettings.perspective3D !== false;

    ctx.save();
    ctx.translate(core.x, core.y);

    if (core.isDefended) {
      // Completed protected core
      if (is3D) {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
        ctx.beginPath();
        ctx.ellipse(0, core.radius * 0.45, core.radius * 1.1, core.radius * 0.45, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#2ed573';
      ctx.beginPath();
      ctx.arc(0, is3D ? -8 : 0, core.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3;
      ctx.stroke();

      ctx.font = "bold 12px 'Space Grotesk', sans-serif";
      ctx.fillStyle = '#2ed573';
      ctx.textAlign = 'center';
      ctx.fillText('✓ PROTEGIDO', 0, -core.radius - (is3D ? 18 : 10));
    } else if (core.isActive) {
      const pulse = 1 + Math.sin(this.globalTime * 4) * 0.08;
      const bobbing = is3D ? Math.sin(this.globalTime * 3) * 4 : 0;
      const coreY = is3D ? -16 - bobbing : 0;

      // 3D Metallic Base Pedestal on the ground
      if (is3D) {
        // Ground drop shadow
        ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
        ctx.beginPath();
        ctx.ellipse(0, core.radius * 0.45, core.radius * 1.25, core.radius * 0.55, 0, 0, Math.PI * 2);
        ctx.fill();

        // Pedestal Ring
        ctx.fillStyle = '#24130a';
        ctx.beginPath();
        ctx.ellipse(0, 4, core.radius * 1.15, core.radius * 0.55, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ffd700';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Shadow of floating core on pedestal
        ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
        ctx.beginPath();
        ctx.ellipse(0, 4, core.radius * 0.65, core.radius * 0.35, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // Golden outer protective aura
      const goldAura = ctx.createRadialGradient(0, coreY, core.radius * 0.5, 0, coreY, core.radius * 1.6);
      goldAura.addColorStop(0, 'rgba(255, 215, 0, 0.45)');
      goldAura.addColorStop(0.7, 'rgba(255, 174, 25, 0.2)');
      goldAura.addColorStop(1, 'rgba(255, 215, 0, 0)');
      ctx.fillStyle = goldAura;
      ctx.beginPath();
      ctx.arc(0, coreY, core.radius * 1.6 * pulse, 0, Math.PI * 2);
      ctx.fill();

      // 3D Spherical Golden Core Body
      const goldBody = ctx.createRadialGradient(-core.radius * 0.25, coreY - core.radius * 0.3, 2, 0, coreY, core.radius);
      goldBody.addColorStop(0, '#fffdf0');
      goldBody.addColorStop(0.3, '#ffd700');
      goldBody.addColorStop(0.8, '#d48806');
      goldBody.addColorStop(1, '#5c3800');
      ctx.fillStyle = goldBody;
      ctx.beginPath();
      ctx.arc(0, coreY, core.radius * pulse, 0, Math.PI * 2);
      ctx.fill();

      // Shiny Borders & Orbiting Ring
      ctx.strokeStyle = '#fffdf0';
      ctx.lineWidth = 3;
      ctx.stroke();

      ctx.strokeStyle = '#ffd700';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, coreY, core.radius * 1.25, 0, Math.PI * 2);
      ctx.stroke();

      // Health bar
      const barW = 74;
      const barY = coreY - core.radius - 20;
      ctx.fillStyle = 'rgba(10, 6, 4, 0.85)';
      ctx.fillRect(-barW / 2, barY, barW, 6);
      ctx.fillStyle = core.hp / core.maxHp > 0.4 ? '#ffd700' : '#ff4757';
      ctx.fillRect(-barW / 2, barY, barW * (core.hp / core.maxHp), 6);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1;
      ctx.strokeRect(-barW / 2, barY, barW, 6);

      // Core status labels
      ctx.font = "bold 13px 'Space Grotesk', sans-serif";
      ctx.fillStyle = '#ffd700';
      ctx.textAlign = 'center';
      
      if (this.corePrepTimer > 0) {
        ctx.fillText(`★ NÚCLEO DORADO: ${core.name} ★`, 0, barY - 18);
        ctx.font = "bold 12px 'Space Grotesk', sans-serif";
        ctx.fillStyle = '#ffbe76';
        ctx.fillText(`⏳ ¡ASALTO EN ${Math.ceil(this.corePrepTimer)}s! (PREPÁRATE)`, 0, barY - 6);
      } else {
        ctx.fillText(`★ NÚCLEO DORADO: OLEADA ${this.currentWave}/${this.maxWaves} ★`, 0, barY - 8);
      }
    } else {
      // Inactive selectable core
      const isPreviewed = this.previewedCoreId === core.id;

      if (isPreviewed) {
        // --- MASSIVE HOLOGRAPHIC TARGETING RADAR BEACON (VISIBLE FROM ANYWHERE) ---
        const pulse = 1 + Math.sin(this.globalTime * 6) * 0.18;
        const scanRing = ((this.globalTime * 80) % 180);

        // Ground radar rings
        ctx.save();
        ctx.strokeStyle = '#ffd700';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, (core.radius + 35) * pulse, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = 'rgba(255, 215, 0, 0.45)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, core.radius + 20 + scanRing * 0.5, 0, Math.PI * 2);
        ctx.stroke();

        // 4 Golden Corner Crosshair Brackets
        const bracketDist = core.radius + 45;
        const bLen = 18;
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 3;
        for (let i = 0; i < 4; i++) {
          const ang = (i * Math.PI) / 2 + Math.PI / 4;
          const bx = Math.cos(ang) * bracketDist;
          const by = Math.sin(ang) * bracketDist;
          ctx.beginPath();
          ctx.arc(bx, by, 5, 0, Math.PI * 2);
          ctx.fillStyle = '#ffd700';
          ctx.fill();
          ctx.stroke();
        }

        // Downward animated pointer arrow
        const bounce = Math.sin(this.globalTime * 8) * 8;
        const arrowY = -core.radius - 40 + bounce;
        ctx.fillStyle = '#ffd700';
        ctx.beginPath();
        ctx.moveTo(0, arrowY + 14);
        ctx.lineTo(-12, arrowY);
        ctx.lineTo(12, arrowY);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.restore();
      }

      if (is3D) {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
        ctx.beginPath();
        ctx.ellipse(0, core.radius * 0.45, core.radius * 1.1, core.radius * 0.45, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = isPreviewed ? '#a3501f' : '#7a3e1d';
      ctx.beginPath();
      ctx.arc(0, is3D ? -6 : 0, core.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = isPreviewed ? '#ffd700' : '#ff9d42';
      ctx.lineWidth = isPreviewed ? 3.5 : 2;
      ctx.setLineDash(isPreviewed ? [] : [4, 4]);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.font = "bold 13px 'Space Grotesk', sans-serif";
      ctx.fillStyle = isPreviewed ? '#ffd700' : '#ffb454';
      ctx.textAlign = 'center';
      ctx.fillText(core.name, 0, -core.radius - (is3D ? (isPreviewed ? 48 : 20) : (isPreviewed ? 46 : 18)));
      ctx.font = "bold 11px 'JetBrains Mono', monospace";
      ctx.fillStyle = isPreviewed ? '#ffffff' : '#e0a17a';
      ctx.fillText(isPreviewed ? '★ SECTOR ENFOCADO EN MAPA ★' : '[DISPONIBLE PARA DEFENDER]', 0, -core.radius - (is3D ? (isPreviewed ? 34 : 8) : (isPreviewed ? 32 : 5)));
    }

    ctx.restore();
  }

  private drawSingleTitan(titan: any) {
    const ctx = this.ctx;
    const time = this.globalTime;
    const pulse = Math.sin(time * 3) * 0.15 + 1;
    const is3D = this.combatSettings.perspective3D !== false;

    ctx.save();
    ctx.translate(titan.x, titan.y);

    // 1. Soft Dynamic Ground Shadow
    if (is3D) {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
      ctx.beginPath();
      ctx.ellipse(0, titan.radius * 0.5, titan.radius * 1.3, titan.radius * 0.55, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // 2. Pulsing Emerald Green Ground Radar Halo
    ctx.fillStyle = 'rgba(46, 213, 115, 0.18)';
    ctx.beginPath();
    ctx.arc(0, 0, (titan.radius + 16) * pulse, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(46, 213, 115, 0.6)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, (titan.radius + 8) * pulse, 0, Math.PI * 2);
    ctx.stroke();

    // Healing Charge Energy Ring Indicator
    const chargeRatio = 1 - (titan.healTimer / titan.healCooldown);
    ctx.strokeStyle = '#55efc4';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, titan.radius + 12, -Math.PI / 2, -Math.PI / 2 + chargeRatio * Math.PI * 2);
    ctx.stroke();

    // 3. Four Heavy Grounded Stabilizer Legs
    for (let leg = 0; leg < 4; leg++) {
      const legAngle = (leg * Math.PI) / 2 + Math.PI / 4;
      const legBob = Math.sin(time * 6 + leg) * 3;
      const lx = Math.cos(legAngle) * (titan.radius * 0.95);
      const ly = Math.sin(legAngle) * (titan.radius * 0.95) + legBob;

      ctx.fillStyle = '#142b1f';
      ctx.beginPath();
      ctx.arc(lx, ly, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#2ed573';
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    // 4. Volumetric Armored Hull
    const zLift = is3D ? -8 : 0;
    ctx.translate(0, zLift);

    ctx.fillStyle = '#1b4332';
    ctx.beginPath();
    ctx.arc(0, 0, titan.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#2ed573';
    ctx.lineWidth = 3.5;
    ctx.stroke();

    // Inner Armor Plates
    ctx.fillStyle = '#2d6a4f';
    ctx.beginPath();
    ctx.arc(0, 0, titan.radius * 0.75, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#55efc4';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // 5. Central Glowing Ancestral Relic Energy Core
    const relicGrad = ctx.createRadialGradient(0, 0, 2, 0, 0, titan.radius * 0.45);
    relicGrad.addColorStop(0, '#ffffff');
    relicGrad.addColorStop(0.3, '#55efc4');
    relicGrad.addColorStop(0.7, '#2ed573');
    relicGrad.addColorStop(1, '#081c15');
    ctx.fillStyle = relicGrad;
    ctx.beginPath();
    ctx.arc(0, 0, titan.radius * 0.45 * pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.stroke();

    // 6. Overhead Emerald Objective Badge & Health Bar
    const barW = 90;
    const barY = -titan.radius - 22;
    const hpRatio = Math.max(0, Math.min(1, titan.hp / titan.maxHp));

    ctx.fillStyle = 'rgba(10, 6, 4, 0.85)';
    ctx.fillRect(-barW / 2, barY, barW, 7);
    ctx.fillStyle = hpRatio > 0.35 ? '#2ed573' : '#ff4757';
    ctx.fillRect(-barW / 2, barY, barW * hpRatio, 7);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(-barW / 2, barY, barW, 7);

    ctx.font = "bold 11px 'Space Grotesk', sans-serif";
    ctx.fillStyle = '#2ed573';
    ctx.textAlign = 'center';
    ctx.shadowColor = '#000000';
    ctx.shadowBlur = 4;
    const healSec = Math.ceil(titan.healTimer);
    ctx.fillText(`🛡️ TITÁN ANCESTRAL (💚 REGEN EN ${healSec}s)`, 0, barY - 8);
    ctx.shadowBlur = 0;

    ctx.restore();
  }

  private drawSingleDrone(d: { x: number; y: number; angle: number; hp: number }) {
    const ctx = this.ctx;
    const is3D = this.combatSettings.perspective3D !== false;

    ctx.save();
    // Drop shadow
    if (is3D) {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
      ctx.beginPath();
      ctx.ellipse(d.x, d.y + 12, 10, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    const droneY = is3D ? d.y - 10 : d.y;
    ctx.fillStyle = '#5ce1e6';
    ctx.beginPath();
    ctx.arc(d.x, droneY, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();
  }

  private drawEnemies() {
    const ctx = this.ctx;
    this.enemies.forEach(e => {
      drawProceduralEnemy(ctx, e, this.globalTime, this.combatSettings.perspective3D !== false);
    });

    if (this.bossState) {
      this.bossState.shieldDrones.forEach(d => {
        if (d.hp > 0) this.drawSingleDrone(d);
      });
    }
  }

  private drawAllies() {
    this.allies.forEach(ally => {
      if (ally.memberState.isAlive) this.drawSingleAlly(ally);
    });
  }

  private drawSingleAlly(ally: any) {
    const ctx = this.ctx;
    const speed = Math.hypot(ally.vx, ally.vy);
    const isMoving = speed > 5 || Math.hypot(ally.targetX - ally.x, ally.targetY - ally.y) > 15;

    drawProceduralCharacter({
      ctx,
      x: ally.x,
      y: ally.y,
      charDef: ally.charDef,
      walkCycle: ally.walkCycle,
      isMoving,
      aimAngle: ally.aimAngle || 0,
      recoil: ally.recoil || 0,
      isInvulnerable: ally.invulnTimer > 0,
      isLeader: false,
      currentHp: ally.memberState.currentHp,
      maxHp: ally.memberState.maxHp,
      globalTime: this.globalTime,
      showHealthBar: true,
      perspective3D: this.combatSettings.perspective3D !== false
    });
  }

  private drawPlayer() {
    if (this.squadMembers[0].isAlive) {
      this.drawSinglePlayer();
    }
  }

  private drawSinglePlayer() {
    const ctx = this.ctx;
    const leaderDef = CHARACTERS.find(c => c.id === this.squadMembers[0].defId)!;
    const member = this.squadMembers[0];
    const isMoving = Math.hypot(this.moveInput.x, this.moveInput.y) > 0.05;

    drawProceduralCharacter({
      ctx,
      x: this.playerPos.x,
      y: this.playerPos.y,
      charDef: leaderDef,
      walkCycle: this.playerWalkCycle,
      isMoving,
      aimAngle: this.playerFacingAngle,
      recoil: this.playerRecoil,
      isInvulnerable: this.playerInvulnTimer > 0,
      isLeader: true,
      currentHp: member.currentHp,
      maxHp: member.maxHp,
      globalTime: this.globalTime,
      showHealthBar: true,
      perspective3D: this.combatSettings.perspective3D !== false
    });
  }

  private drawProjectiles() {
    const ctx = this.ctx;
    const is3D = this.combatSettings.perspective3D !== false;

    this.projectiles.forEach(p => {
      ctx.save();

      // In 3D: Cast drop shadow on ground plane
      if (is3D) {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
        ctx.beginPath();
        ctx.ellipse(p.x, p.y + 10, p.radius * 1.15, p.radius * 0.45, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // Elevated projectile flying in the air
      const renderY = is3D ? p.y - 8 : p.y;

      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, renderY, p.radius, 0, Math.PI * 2);
      ctx.fill();

      // Energy tracer tail
      ctx.strokeStyle = p.color;
      ctx.lineWidth = p.radius * 1.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(p.x, renderY);
      ctx.lineTo(p.x - p.vx * 0.045, renderY - p.vy * 0.045);
      ctx.stroke();

      // Glowing bright core
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(p.x, renderY, p.radius * 0.45, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    });
  }

  private drawParticles() {
    const ctx = this.ctx;
    this.particles.forEach(p => {
      ctx.save();
      ctx.fillStyle = p.color;
      ctx.globalAlpha = p.life / p.maxLife;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });
  }

  private drawFloatingTexts() {
    const ctx = this.ctx;
    this.floatingTexts.forEach(ft => {
      ctx.save();
      ctx.font = `${ft.isCombo ? 'bold' : 'normal'} ${ft.fontSize}px 'Space Grotesk', sans-serif`;
      ctx.fillStyle = ft.color;
      ctx.textAlign = 'center';
      ctx.globalAlpha = Math.min(1, ft.life / (ft.maxLife * 0.3));
      ctx.fillText(ft.text, ft.x, ft.y);
      ctx.restore();
    });
  }
}
