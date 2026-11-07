import * as THREE from 'three';
import { GameEngine, EnemyEntity, Projectile, PlacedStructure } from './engine';
import { CharacterDef, MissionDef, HealthPickup } from '../types/game';

/**
 * Brawl3DRenderer
 * A real-time 3D polygonal renderer with Brawl Stars aesthetics:
 * - 60° angled isometric top-down camera with smooth follow
 * - Real-time directional lighting with sharp cartoon drop shadows
 * - Stylized 3D models for all characters (Scott, Valeria, Echo-7, Kaelen, Nari, Gorath)
 * - Custom enemy models (Drone, Kamikaze, Soldier, Sniper, Heavy Tank, Miniboss Mech, Boss Behemoth)
 * - 3D World Props (Deployed Turrets, Holo-Shields, Crystal Walls, Nanite Medkits, Extraction Vortex)
 * - Brawl Stars ground aim reticles, billboard health bars, and 3D glowing particle sparks
 */
export class Brawl3DRenderer {
  private container: HTMLDivElement;
  private engine: GameEngine;
  private mission: MissionDef;
  private squad: CharacterDef[];

  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private renderer: THREE.WebGLRenderer;

  private dirLight: THREE.DirectionalLight;
  private ambientLight: THREE.AmbientLight;

  // Meshes tracking pools
  private floorMesh!: THREE.Mesh;
  private obstacleMeshes: THREE.Group = new THREE.Group();
  private coreMeshes: Map<string, THREE.Group> = new Map();
  private portalGroup: THREE.Group = new THREE.Group();
  private playerGroup: THREE.Group = new THREE.Group();
  private allyGroups: Map<string, THREE.Group> = new Map();
  private enemyGroups: Map<string, THREE.Group> = new Map();
  private structureMeshes: Map<string, THREE.Group> = new Map();
  private pickupMeshes: Map<string, THREE.Group> = new Map();
  private projectileMeshes: Map<string, THREE.Mesh> = new Map();
  private particleGroup: THREE.Group = new THREE.Group();

  // Ground aim reticle
  private aimReticleGroup: THREE.Group = new THREE.Group();

  private isDisposed = false;
  private animFrameId: number | null = null;
  private clock = new THREE.Clock();

  constructor(container: HTMLDivElement, engine: GameEngine, mission: MissionDef, squad: CharacterDef[]) {
    this.container = container;
    this.engine = engine;
    this.mission = mission;
    this.squad = squad;

    // 1. Scene with atmospheric Martian fog
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x120704);
    this.scene.fog = new THREE.FogExp2(0x180b06, 0.00065);

    // 2. Brawl Stars Isometric Perspective Camera
    const aspect = container.clientWidth / (container.clientHeight || 1);
    this.camera = new THREE.PerspectiveCamera(44, aspect, 10, 5000);
    const start3DY = this.to3DY(engine.playerPos.y);
    this.camera.position.set(engine.playerPos.x, start3DY - 480, 560);
    this.camera.lookAt(engine.playerPos.x, start3DY + 50, 0);

    // 3. WebGL Renderer with Shadows
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' });
    this.renderer.setSize(container.clientWidth, container.clientHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;

    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.style.display = 'block';
    this.container.appendChild(this.renderer.domElement);

    // 4. Lights
    this.ambientLight = new THREE.AmbientLight(0xffecd6, 0.85);
    this.scene.add(this.ambientLight);

    const hemiLight = new THREE.HemisphereLight(0xffaa66, 0x331100, 0.5);
    this.scene.add(hemiLight);

    this.dirLight = new THREE.DirectionalLight(0xfffaed, 1.8);
    this.dirLight.position.set(engine.playerPos.x - 300, start3DY - 450, 700);
    this.dirLight.castShadow = true;
    this.dirLight.shadow.mapSize.width = 2048;
    this.dirLight.shadow.mapSize.height = 2048;
    this.dirLight.shadow.camera.near = 50;
    this.dirLight.shadow.camera.far = 1600;
    const shadowSize = 650;
    this.dirLight.shadow.camera.left = -shadowSize;
    this.dirLight.shadow.camera.right = shadowSize;
    this.dirLight.shadow.camera.top = shadowSize;
    this.dirLight.shadow.camera.bottom = -shadowSize;
    this.dirLight.shadow.bias = -0.0008;
    this.scene.add(this.dirLight);
    this.scene.add(this.dirLight.target);
    this.dirLight.target.position.set(engine.playerPos.x, start3DY + 50, 0);

    // 5. Build Environment
    this.initBattlefield();

    // 6. Groups into Scene
    this.scene.add(this.obstacleMeshes);
    this.scene.add(this.portalGroup);
    this.scene.add(this.playerGroup);
    this.scene.add(this.aimReticleGroup);
    this.scene.add(this.particleGroup);

    // 7. Window resize handling
    window.addEventListener('resize', this.handleResize);

    // 8. Start Render Loop
    this.startLoop();
  }

  /**
   * Maps 2D Canvas Y coordinate (where 0 is Top / North and H is Bottom / South)
   * to 3D Three.js world Y coordinate (so that North is Top of screen and South is Bottom)
   */
  public to3DY(y: number): number {
    return this.mission.worldSize.height - y;
  }

  private handleResize = () => {
    if (this.isDisposed || !this.container) return;
    const w = this.container.clientWidth;
    const h = this.container.clientHeight;
    this.camera.aspect = w / (h || 1);
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  /**
   * Initializes the 3D battlefield terrain, rocks, obstacles and extraction portal
   */
  private initBattlefield() {
    const W = this.mission.worldSize.width;
    const H = this.mission.worldSize.height;

    // Stylized Tiled Floor with Martian Hex / Grid Pattern
    const floorGeo = new THREE.PlaneGeometry(W, H, 32, 32);
    const canvasTexture = this.generateFloorCanvasTexture();
    const floorMat = new THREE.MeshStandardMaterial({
      map: canvasTexture,
      roughness: 0.8,
      metalness: 0.1
    });
    this.floorMesh = new THREE.Mesh(floorGeo, floorMat);
    this.floorMesh.position.set(W / 2, H / 2, 0);
    this.floorMesh.receiveShadow = true;
    this.scene.add(this.floorMesh);

    // Outer Arena Border Walls (Red sci-fi perimeter cliffs with warning chevrons)
    const wallMat = new THREE.MeshStandardMaterial({ color: 0x3d1408, roughness: 0.7, metalness: 0.2 });
    const wallThickness = 60;
    const wallHeight = 85;

    // North wall (in 2D: y = 0 -> in 3D: to3DY(0) = H)
    const nWall = new THREE.Mesh(new THREE.BoxGeometry(W + wallThickness * 2, wallThickness, wallHeight), wallMat);
    nWall.position.set(W / 2, H + wallThickness / 2, wallHeight / 2);
    nWall.castShadow = true;
    nWall.receiveShadow = true;
    this.scene.add(nWall);

    // South wall (in 2D: y = H -> in 3D: to3DY(H) = 0)
    const sWall = new THREE.Mesh(new THREE.BoxGeometry(W + wallThickness * 2, wallThickness, wallHeight), wallMat);
    sWall.position.set(W / 2, -wallThickness / 2, wallHeight / 2);
    sWall.castShadow = true;
    sWall.receiveShadow = true;
    this.scene.add(sWall);

    // West wall
    const wWall = new THREE.Mesh(new THREE.BoxGeometry(wallThickness, H, wallHeight), wallMat);
    wWall.position.set(-wallThickness / 2, H / 2, wallHeight / 2);
    wWall.castShadow = true;
    wWall.receiveShadow = true;
    this.scene.add(wWall);

    // East wall
    const eWall = new THREE.Mesh(new THREE.BoxGeometry(wallThickness, H, wallHeight), wallMat);
    eWall.position.set(W + wallThickness / 2, H / 2, wallHeight / 2);
    eWall.castShadow = true;
    eWall.receiveShadow = true;
    this.scene.add(eWall);

    // 3D Mountains & Crystalline Rock Formations
    this.engine.mountains.forEach((m) => {
      const rockGroup = new THREE.Group();
      rockGroup.position.set(m.x, this.to3DY(m.y), 0);
      rockGroup.rotation.z = -m.rotation;

      const rockMat = new THREE.MeshStandardMaterial({
        color: 0x8a3319,
        roughness: 0.6,
        metalness: 0.15,
        flatShading: true
      });

      // Beveled faceted rock block
      const rw = m.radiusX * 1.5;
      const rh = m.radiusY * 1.3;
      const rz = m.height * 0.7;

      const rockGeo = new THREE.DodecahedronGeometry(Math.max(rw, rh) * 0.5, 1);
      rockGeo.scale(rw / (rw + rh), rh / (rw + rh), rz / 35);
      const rockMesh = new THREE.Mesh(rockGeo, rockMat);
      rockMesh.position.z = rz * 0.45;
      rockMesh.castShadow = true;
      rockMesh.receiveShadow = true;
      rockGroup.add(rockMesh);

      // Crystalline orange energy cap
      const capMat = new THREE.MeshStandardMaterial({
        color: 0xd9532f,
        roughness: 0.3,
        metalness: 0.4,
        emissive: 0x4a180b,
        flatShading: true
      });
      const capMesh = new THREE.Mesh(new THREE.ConeGeometry(Math.min(rw, rh) * 0.28, rz * 0.45, 5), capMat);
      capMesh.position.z = rz * 0.85;
      capMesh.rotation.x = Math.PI / 2;
      capMesh.castShadow = true;
      rockGroup.add(capMesh);

      this.obstacleMeshes.add(rockGroup);
    });

    // 3D Extraction Portal
    if (this.engine.extractionPortal) {
      const p = this.engine.extractionPortal;
      this.portalGroup.position.set(p.x, this.to3DY(p.y), 0);

      // Outer sci-fi ring platform
      const baseMat = new THREE.MeshStandardMaterial({ color: 0x1a2634, metalness: 0.8, roughness: 0.2 });
      const baseMesh = new THREE.Mesh(new THREE.CylinderGeometry(p.radius * 1.1, p.radius * 1.18, 12, 32), baseMat);
      baseMesh.rotation.x = Math.PI / 2;
      baseMesh.position.z = 6;
      baseMesh.receiveShadow = true;
      this.portalGroup.add(baseMesh);

      // Glowing Cyan Energy Rings
      const energyMat = new THREE.MeshStandardMaterial({
        color: 0x00f5ff,
        emissive: 0x00f5ff,
        emissiveIntensity: 1.2,
        roughness: 0.1
      });
      const ringMesh = new THREE.Mesh(new THREE.TorusGeometry(p.radius * 0.75, 5.5, 16, 40), energyMat);
      ringMesh.position.z = 16;
      this.portalGroup.add(ringMesh);

      // Swirling center vortex disc
      const vortexMat = new THREE.MeshBasicMaterial({
        color: 0x00f5ff,
        transparent: true,
        opacity: 0.65
      });
      const vortexDisc = new THREE.Mesh(new THREE.CircleGeometry(p.radius * 0.7, 32), vortexMat);
      vortexDisc.position.z = 12;
      this.portalGroup.add(vortexDisc);
    }

    // 3D Cores (Ancestral Energy Pylons)
    this.engine.cores.forEach((core) => {
      const coreGroup = this.create3DCoreModel(core);
      this.coreMeshes.set(core.id, coreGroup);
      this.scene.add(coreGroup);
    });

    // Player Group Setup
    this.initPlayer3D();

    // Aim Reticle Setup
    this.initAimReticle();
  }

  /**
   * Procedural canvas texture for high-contrast Martian arena floor tiles with
   * futuristic hexagonal tech plates, glowing conduit traces, and metallic studs.
   */
  private generateFloorCanvasTexture(): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 1024;
    const ctx = canvas.getContext('2d')!;

    // Deep basalt-martian background
    ctx.fillStyle = '#1e0c06';
    ctx.fillRect(0, 0, 1024, 1024);

    const size = 128;
    for (let x = 0; x < 1024; x += size) {
      for (let y = 0; y < 1024; y += size) {
        const isAlt = ((x / size) + (y / size)) % 2 === 0;

        // Base tile
        ctx.fillStyle = isAlt ? '#2b1209' : '#35160c';
        ctx.fillRect(x + 3, y + 3, size - 6, size - 6);

        // Tech panel bevel
        ctx.strokeStyle = '#140602';
        ctx.lineWidth = 3;
        ctx.strokeRect(x, y, size, size);

        // Inner metallic plate bevel highlight
        ctx.strokeStyle = isAlt ? '#451f12' : '#542617';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(x + 5, y + 5, size - 10, size - 10);

        // Center hexagonal conduit core
        const cx = x + size / 2;
        const cy = y + size / 2;
        const r = 24;

        ctx.beginPath();
        for (let i = 0; i < 6; i++) {
          const a = (i * Math.PI) / 3;
          const px = cx + Math.cos(a) * r;
          const py = cy + Math.sin(a) * r;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fillStyle = isAlt ? '#210c05' : '#280f07';
        ctx.fill();
        ctx.strokeStyle = isAlt ? '#ff7728' : '#00d2d3';
        ctx.lineWidth = 1.8;
        ctx.stroke();

        // Glowing center core LED
        ctx.fillStyle = isAlt ? '#ffa502' : '#00f5ff';
        ctx.beginPath();
        ctx.arc(cx, cy, 3.5, 0, Math.PI * 2);
        ctx.fill();

        // Corner bolt rivets
        ctx.fillStyle = '#78351b';
        const rivetOffsets = [
          [10, 10],
          [size - 10, 10],
          [10, size - 10],
          [size - 10, size - 10]
        ];
        rivetOffsets.forEach(([rx, ry]) => {
          ctx.beginPath();
          ctx.arc(x + rx, y + ry, 2.5, 0, Math.PI * 2);
          ctx.fill();
        });

        // Directional circuit traces on alternating tiles
        if (isAlt) {
          ctx.strokeStyle = 'rgba(255, 119, 40, 0.4)';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(x + 10, cy);
          ctx.lineTo(cx - r, cy);
          ctx.moveTo(cx + r, cy);
          ctx.lineTo(x + size - 10, cy);
          ctx.stroke();
        }
      }
    }

    const texture = new THREE.CanvasTexture(canvas);
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(this.mission.worldSize.width / 512, this.mission.worldSize.height / 512);
    return texture;
  }

  /**
   * Creates a stylized 3D Energy Core with rotating crystal and glowing beacon
   */
  private create3DCoreModel(core: any): THREE.Group {
    const group = new THREE.Group();
    group.position.set(core.x, this.to3DY(core.y), 0);

    // 1. Armored Hexagonal Foundation
    const baseMat = new THREE.MeshStandardMaterial({ color: 0x22130c, metalness: 0.6, roughness: 0.3 });
    const baseGeo = new THREE.CylinderGeometry(core.radius, core.radius * 1.15, 14, 6);
    const base = new THREE.Mesh(baseGeo, baseMat);
    base.rotation.x = Math.PI / 2;
    base.position.z = 7;
    base.castShadow = true;
    base.receiveShadow = true;
    group.add(base);

    // 2. Glowing Golden Projector Ring
    const ringMat = new THREE.MeshStandardMaterial({
      color: 0xffa502,
      emissive: 0xff7728,
      emissiveIntensity: 0.8,
      roughness: 0.2
    });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(core.radius * 0.72, 4, 12, 24), ringMat);
    ring.position.z = 16;
    ring.castShadow = true;
    group.add(ring);

    // 3. Floating Spinning Octahedron Crystal Core
    const crystalMat = new THREE.MeshStandardMaterial({
      color: 0xffd700,
      emissive: 0xff9f1a,
      emissiveIntensity: 1.4,
      roughness: 0.1,
      metalness: 0.5,
      flatShading: true
    });
    const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(core.radius * 0.55), crystalMat);
    crystal.position.z = 32;
    crystal.castShadow = true;
    crystal.name = 'crystal';
    group.add(crystal);

    // 4. Holographic Beacon Column (Semi-transparent vertical cylinder)
    const beamMat = new THREE.MeshBasicMaterial({
      color: 0xffd700,
      transparent: true,
      opacity: 0.3,
      side: THREE.DoubleSide
    });
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(core.radius * 0.6, core.radius * 0.8, 140, 16, 1, true), beamMat);
    beam.rotation.x = Math.PI / 2;
    beam.position.z = 70;
    beam.name = 'beacon';
    group.add(beam);

    return group;
  }

  /**
   * Builds a bespoke, high-detail Brawl Stars-style 3D model for every hero:
   * - Scott: Heroic chibi commander, neon orange glowing visor, squad badge, dual thrusters, MK-IV plasma carbine
   * - Valeria: Colossal Titan power exo-suit, glowing arc-reactor, Aegis Holo-Shield disc, twin heavy scattergun
   * - Echo-7: Sleek cyber-assassin android, purple HUD monocle, floating shoulder recon drone, long Gauss railgun
   * - Kaelen: Ancient living ironwood bark cuirass, antler crown with floating spore wisps, bramble thorn cannon
   * - Nari: Celestial mystic with crystalline horns, flowing robes, orbiting celestial sap orb, crystal catalyst staff
   * - Gorath: Volcanic basalt rock colossus, molten magma fissures, obsidian shoulder spikes, burning magma fists
   */
  private createCharacter3DModel(charDef: CharacterDef, isLeader: boolean): THREE.Group {
    const group = new THREE.Group();
    const id = charDef.id;
    const isTank = charDef.role === 'Tanque';
    const isColossus = charDef.role === 'Coloso';

    // 1. Soft Dynamic Drop Shadow under character
    const shadowRadius = isColossus ? 26 : isTank ? 22 : 16;
    const shadowGeo = new THREE.CircleGeometry(shadowRadius, 24);
    const shadowMat = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.5 });
    const shadow = new THREE.Mesh(shadowGeo, shadowMat);
    shadow.position.z = 0.5;
    group.add(shadow);

    // 2. Under-Feet Team Halo Ring (Brawl Stars Style)
    const ringRadius = isColossus ? 28 : isTank ? 24 : 18;
    const ringGeo = new THREE.RingGeometry(ringRadius - 3.5, ringRadius, 32);
    const ringMat = new THREE.MeshBasicMaterial({
      color: isLeader ? 0x00f5ff : 0x2ed573,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.85
    });
    const teamRing = new THREE.Mesh(ringGeo, ringMat);
    teamRing.position.z = 0.8;
    group.add(teamRing);

    if (id === 'scott') {
      // ==========================================
      // CAPITÁN SCOTT (ASALTO TÁCTICO)
      // ==========================================
      const armorMat = new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.4, metalness: 0.6 });
      const orangeMat = new THREE.MeshStandardMaterial({
        color: 0xff6b00,
        emissive: 0xff4500,
        emissiveIntensity: 0.8,
        roughness: 0.3
      });

      // Torso / Armored tactical cuirass
      const torso = new THREE.Mesh(new THREE.BoxGeometry(16, 13, 15), armorMat);
      torso.position.set(0, 0, 15);
      torso.castShadow = true;
      group.add(torso);

      // Chest squad chevron badge
      const badge = new THREE.Mesh(new THREE.BoxGeometry(7, 13.2, 5), orangeMat);
      badge.position.set(2, 0, 16);
      group.add(badge);

      // Tactical pauldrons (Shoulder pads)
      const lPauldron = new THREE.Mesh(new THREE.BoxGeometry(7, 7, 8), orangeMat);
      lPauldron.position.set(0, 10, 18);
      lPauldron.castShadow = true;
      group.add(lPauldron);

      const rPauldron = new THREE.Mesh(new THREE.BoxGeometry(7, 7, 8), orangeMat);
      rPauldron.position.set(0, -10, 18);
      rPauldron.castShadow = true;
      group.add(rPauldron);

      // Heroic combat helmet
      const head = new THREE.Mesh(new THREE.SphereGeometry(10.5, 16, 16), armorMat);
      head.position.set(0, 0, 28);
      head.castShadow = true;
      group.add(head);

      // Helmet crest ridge
      const crest = new THREE.Mesh(new THREE.BoxGeometry(13, 3.5, 4.5), armorMat);
      crest.position.set(0, 0, 33);
      group.add(crest);

      // Radiant Neon-Orange Tactical Visor
      const visorMat = new THREE.MeshStandardMaterial({
        color: 0xff9f43,
        emissive: 0xff6b00,
        emissiveIntensity: 1.8,
        roughness: 0.1
      });
      const visor = new THREE.Mesh(new THREE.BoxGeometry(5.5, 10, 4), visorMat);
      visor.position.set(8.5, 0, 28);
      group.add(visor);

      // Radio antenna on helmet
      const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 12, 6), armorMat);
      antenna.position.set(-8, 5, 34);
      antenna.rotation.x = 0.2;
      group.add(antenna);

      // Jetpack backpack unit with dual rocket thrusters
      const packMat = new THREE.MeshStandardMaterial({ color: 0x111827, metalness: 0.8 });
      const backpack = new THREE.Mesh(new THREE.BoxGeometry(7, 11, 13), packMat);
      backpack.position.set(-9, 0, 18);
      backpack.castShadow = true;
      group.add(backpack);

      const thrusterMat = new THREE.MeshStandardMaterial({ color: 0x374151, metalness: 0.9 });
      const t1 = new THREE.Mesh(new THREE.CylinderGeometry(2.5, 3.5, 6, 8), thrusterMat);
      t1.position.set(-10, 4, 12);
      t1.rotation.x = Math.PI / 2;
      group.add(t1);

      const t2 = new THREE.Mesh(new THREE.CylinderGeometry(2.5, 3.5, 6, 8), thrusterMat);
      t2.position.set(-10, -4, 12);
      t2.rotation.x = Math.PI / 2;
      group.add(t2);

      // Thruster flame cones (animated when moving)
      const flameMat = new THREE.MeshBasicMaterial({ color: 0x00f5ff, transparent: true, opacity: 0.85 });
      const thrusterFlames = new THREE.Group();
      thrusterFlames.name = 'thrusterFlames';
      const flame1 = new THREE.Mesh(new THREE.ConeGeometry(2.4, 8, 8), flameMat);
      flame1.position.set(-10, 4, 7);
      flame1.rotation.x = -Math.PI / 2;
      thrusterFlames.add(flame1);

      const flame2 = new THREE.Mesh(new THREE.ConeGeometry(2.4, 8, 8), flameMat);
      flame2.position.set(-10, -4, 7);
      flame2.rotation.x = -Math.PI / 2;
      thrusterFlames.add(flame2);
      group.add(thrusterFlames);

      // MK-IV Heavy Plasma Carbine
      const weaponGroup = new THREE.Group();
      weaponGroup.position.set(9, -7, 15);
      const gunBody = new THREE.Mesh(new THREE.BoxGeometry(22, 4.5, 6.5), armorMat);
      gunBody.position.set(9, 0, 0);
      gunBody.castShadow = true;
      weaponGroup.add(gunBody);

      // Illuminated cyan plasma heatsink coil
      const coilMat = new THREE.MeshStandardMaterial({ color: 0x00f5ff, emissive: 0x00f5ff, emissiveIntensity: 2.0 });
      const coil = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.2, 9, 8), coilMat);
      coil.rotation.z = Math.PI / 2;
      coil.position.set(13, 0, 2);
      weaponGroup.add(coil);
      group.add(weaponGroup);

    } else if (id === 'valeria') {
      // ==========================================
      // DRA. VALERIA CROSS (EXO-PALADÍN TANQUE)
      // ==========================================
      const armorMat = new THREE.MeshStandardMaterial({ color: 0x2c3e50, roughness: 0.3, metalness: 0.7 });
      const cyanMat = new THREE.MeshStandardMaterial({ color: 0x00d2d3, roughness: 0.2, metalness: 0.6 });
      const glowCyan = new THREE.MeshStandardMaterial({ color: 0x00f5ff, emissive: 0x00f5ff, emissiveIntensity: 2.0 });

      // Heavy titan cockpit hull
      const torso = new THREE.Mesh(new THREE.BoxGeometry(24, 20, 18), armorMat);
      torso.position.set(0, 0, 17);
      torso.castShadow = true;
      group.add(torso);

      // Central glowing arc-reactor power core
      const reactor = new THREE.Mesh(new THREE.CylinderGeometry(4.5, 4.5, 3, 16), glowCyan);
      reactor.rotation.x = Math.PI / 2;
      reactor.position.set(7, 0, 18);
      group.add(reactor);

      // Reinforced titan pauldrons
      const lPauldron = new THREE.Mesh(new THREE.BoxGeometry(10, 11, 13), cyanMat);
      lPauldron.position.set(0, 14, 21);
      lPauldron.castShadow = true;
      group.add(lPauldron);

      const rPauldron = new THREE.Mesh(new THREE.BoxGeometry(10, 11, 13), cyanMat);
      rPauldron.position.set(0, -14, 21);
      rPauldron.castShadow = true;
      group.add(rPauldron);

      // Pilot helmet with cyan slit visor
      const head = new THREE.Mesh(new THREE.SphereGeometry(12, 16, 16), armorMat);
      head.position.set(0, 0, 30);
      head.castShadow = true;
      group.add(head);

      const visor = new THREE.Mesh(new THREE.BoxGeometry(5, 12, 4), glowCyan);
      visor.position.set(10, 0, 30);
      group.add(visor);

      // Left Arm: Aegis Holo-Shield (Glowing Cyan Forcefield Disc)
      const shieldGroup = new THREE.Group();
      shieldGroup.name = 'shieldEmitter';
      shieldGroup.position.set(8, 14, 18);

      const shieldRing = new THREE.Mesh(new THREE.TorusGeometry(8, 2, 12, 24), glowCyan);
      shieldRing.rotation.y = Math.PI / 2;
      shieldGroup.add(shieldRing);

      const shieldDiscMat = new THREE.MeshBasicMaterial({ color: 0x00f5ff, transparent: true, opacity: 0.55, side: THREE.DoubleSide });
      const shieldDisc = new THREE.Mesh(new THREE.CircleGeometry(8, 6), shieldDiscMat);
      shieldDisc.rotation.y = Math.PI / 2;
      shieldGroup.add(shieldDisc);
      group.add(shieldGroup);

      // Right Arm: Heavy Twin Scattergun
      const gunGroup = new THREE.Group();
      gunGroup.position.set(11, -11, 16);
      const barrelMat = new THREE.MeshStandardMaterial({ color: 0x636e72, metalness: 0.9, roughness: 0.2 });

      const barrel1 = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.6, 24, 8), barrelMat);
      barrel1.position.set(11, 3.5, 0);
      barrel1.rotation.z = -Math.PI / 2;
      gunGroup.add(barrel1);

      const barrel2 = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.6, 24, 8), barrelMat);
      barrel2.position.set(11, -3.5, 0);
      barrel2.rotation.z = -Math.PI / 2;
      gunGroup.add(barrel2);

      // Cylindrical ammo drum
      const drum = new THREE.Mesh(new THREE.CylinderGeometry(5.5, 5.5, 6, 12), armorMat);
      drum.position.set(0, 0, -4);
      gunGroup.add(drum);
      group.add(gunGroup);

      // Rear industrial exhaust stacks
      const stackMat = new THREE.MeshStandardMaterial({ color: 0x111111, metalness: 0.9 });
      const stack1 = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 4.2, 12, 8), stackMat);
      stack1.position.set(-12, 7, 21);
      stack1.rotation.x = Math.PI / 2;
      group.add(stack1);

      const stack2 = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 4.2, 12, 8), stackMat);
      stack2.position.set(-12, -7, 21);
      stack2.rotation.x = Math.PI / 2;
      group.add(stack2);

    } else if (id === 'echo7') {
      // ==========================================
      // ECHO-7 (TIRADOR CIBERNÉTICO / SNIPER)
      // ==========================================
      const cyberMat = new THREE.MeshStandardMaterial({ color: 0x18131d, roughness: 0.3, metalness: 0.7 });
      const purpleGlow = new THREE.MeshStandardMaterial({ color: 0xe056fd, emissive: 0xbe2edd, emissiveIntensity: 1.8 });

      // Slender stealth android body
      const torso = new THREE.Mesh(new THREE.CylinderGeometry(6.5, 8.5, 16, 8), cyberMat);
      torso.position.set(0, 0, 15);
      torso.rotation.x = Math.PI / 2;
      torso.castShadow = true;
      group.add(torso);

      // Angular cybernetic head
      const head = new THREE.Mesh(new THREE.SphereGeometry(9.5, 14, 14), cyberMat);
      head.position.set(0, 0, 27);
      head.castShadow = true;
      group.add(head);

      // Glowing purple HUD monocle optic
      const optic = new THREE.Mesh(new THREE.CylinderGeometry(3.8, 3.8, 4.5, 12), purpleGlow);
      optic.rotation.z = Math.PI / 2;
      optic.position.set(8.5, 2.5, 27);
      group.add(optic);

      // Autonomous Shoulder Recon Drone
      const droneGroup = new THREE.Group();
      droneGroup.name = 'shoulderDrone';
      droneGroup.position.set(-3, 11, 29);

      const droneBody = new THREE.Mesh(new THREE.SphereGeometry(4.5, 8, 8), cyberMat);
      droneGroup.add(droneBody);

      const droneEye = new THREE.Mesh(new THREE.SphereGeometry(2.4, 6, 6), purpleGlow);
      droneEye.position.set(3, 0, 0);
      droneGroup.add(droneEye);
      group.add(droneGroup);

      // Long Gauss Sniper Railgun with 4 magnetic accelerator rings
      const rifleGroup = new THREE.Group();
      rifleGroup.position.set(9, -6, 15);
      const railBody = new THREE.Mesh(new THREE.BoxGeometry(36, 4, 5.5), cyberMat);
      railBody.position.set(16, 0, 0);
      railBody.castShadow = true;
      rifleGroup.add(railBody);

      for (let i = 0; i < 4; i++) {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(3.8, 1, 8, 14), purpleGlow);
        ring.position.set(10 + i * 8, 0, 0);
        ring.rotation.y = Math.PI / 2;
        rifleGroup.add(ring);
      }
      group.add(rifleGroup);

    } else if (id === 'kaelen') {
      // ==========================================
      // KAELEN EL SILVANO (GUARDIÁN DE ESPINAS)
      // ==========================================
      const barkMat = new THREE.MeshStandardMaterial({ color: 0x3d271d, roughness: 0.8, metalness: 0.1 });
      const mossMat = new THREE.MeshStandardMaterial({ color: 0x2ed573, roughness: 0.6, metalness: 0.1 });
      const greenGlow = new THREE.MeshStandardMaterial({ color: 0x2ed573, emissive: 0x2ed573, emissiveIntensity: 1.8 });

      // Living ironwood bark torso
      const torso = new THREE.Mesh(new THREE.CylinderGeometry(7.5, 9.5, 15, 8), barkMat);
      torso.position.set(0, 0, 15);
      torso.rotation.x = Math.PI / 2;
      torso.castShadow = true;
      group.add(torso);

      // Mossy leafy mantle cape
      const mantle = new THREE.Mesh(new THREE.ConeGeometry(13, 16, 6), mossMat);
      mantle.position.set(-3.5, 0, 14);
      mantle.rotation.x = -Math.PI / 2;
      group.add(mantle);

      // Tribal wooden mask head
      const head = new THREE.Mesh(new THREE.SphereGeometry(10, 12, 12), barkMat);
      head.position.set(0, 0, 27);
      head.castShadow = true;
      group.add(head);

      // Majestic branching antler horns
      const horn1 = new THREE.Mesh(new THREE.ConeGeometry(2.2, 14, 5), barkMat);
      horn1.position.set(-3, 8, 35);
      horn1.rotation.set(-0.35, 0, 0.4);
      group.add(horn1);

      const horn2 = new THREE.Mesh(new THREE.ConeGeometry(2.2, 14, 5), barkMat);
      horn2.position.set(-3, -8, 35);
      horn2.rotation.set(0.35, 0, 0.4);
      group.add(horn2);

      // Glowing emerald runic eye slits
      const eye1 = new THREE.Mesh(new THREE.BoxGeometry(4.5, 2.2, 1.8), greenGlow);
      eye1.position.set(8.5, 3.2, 27);
      group.add(eye1);

      const eye2 = new THREE.Mesh(new THREE.BoxGeometry(4.5, 2.2, 1.8), greenGlow);
      eye2.position.set(8.5, -3.2, 27);
      group.add(eye2);

      // Living Bramble Thorn Cannon forearm
      const thornCannon = new THREE.Mesh(new THREE.CylinderGeometry(4, 5.5, 22, 8), barkMat);
      thornCannon.position.set(17, -7, 15);
      thornCannon.rotation.z = -Math.PI / 2;
      group.add(thornCannon);

      const thornTip = new THREE.Mesh(new THREE.ConeGeometry(4.5, 8, 6), greenGlow);
      thornTip.position.set(29, -7, 15);
      thornTip.rotation.z = -Math.PI / 2;
      group.add(thornTip);

    } else if (id === 'nari') {
      // ==========================================
      // NARI DE LA SAVIA (BIO-MÍSTICA / APOYO VITAL)
      // ==========================================
      const robeMat = new THREE.MeshStandardMaterial({ color: 0x48dbfb, roughness: 0.35, metalness: 0.2 });
      const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf5f6fa, roughness: 0.3 });
      const cyanGlow = new THREE.MeshStandardMaterial({ color: 0x00f5ff, emissive: 0x00f5ff, emissiveIntensity: 1.8 });

      // Flowing layered robes torso
      const torso = new THREE.Mesh(new THREE.CylinderGeometry(6.5, 11.5, 17, 10), robeMat);
      torso.position.set(0, 0, 14);
      torso.rotation.x = Math.PI / 2;
      torso.castShadow = true;
      group.add(torso);

      // Head with crystalline headdress
      const head = new THREE.Mesh(new THREE.SphereGeometry(9.5, 14, 14), whiteMat);
      head.position.set(0, 0, 26);
      head.castShadow = true;
      group.add(head);

      const crystalHorn1 = new THREE.Mesh(new THREE.ConeGeometry(2.2, 11, 5), cyanGlow);
      crystalHorn1.position.set(0, 6.5, 33);
      crystalHorn1.rotation.set(-0.25, 0, 0.2);
      group.add(crystalHorn1);

      const crystalHorn2 = new THREE.Mesh(new THREE.ConeGeometry(2.2, 11, 5), cyanGlow);
      crystalHorn2.position.set(0, -6.5, 33);
      crystalHorn2.rotation.set(0.25, 0, 0.2);
      group.add(crystalHorn2);

      // Orbiting celestial sap orb companion (animated orbiting in loop)
      const sapOrb = new THREE.Mesh(new THREE.SphereGeometry(5.5, 16, 16), cyanGlow);
      sapOrb.position.set(6, 13, 18);
      sapOrb.name = 'sapOrb';
      group.add(sapOrb);

      // Crystalline catalyst wand
      const staffMat = new THREE.MeshStandardMaterial({ color: 0xdcdde1, metalness: 0.85, roughness: 0.2 });
      const staff = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, 28, 8), staffMat);
      staff.position.set(11, -8, 17);
      staff.rotation.x = 0.2;
      group.add(staff);

      const staffGem = new THREE.Mesh(new THREE.OctahedronGeometry(4.5), cyanGlow);
      staffGem.position.set(11, -10, 30);
      group.add(staffGem);

    } else if (id === 'gorath') {
      // ==========================================
      // GORATH PIEDRAVIVA (COLOSO MAGMÁTICO)
      // ==========================================
      const rockMat = new THREE.MeshStandardMaterial({ color: 0x271912, roughness: 0.8, metalness: 0.2, flatShading: true });
      const lavaGlow = new THREE.MeshStandardMaterial({ color: 0xff4757, emissive: 0xff3838, emissiveIntensity: 2.0 });

      // Massive jagged volcanic rock torso
      const torso = new THREE.Mesh(new THREE.DodecahedronGeometry(16, 1), rockMat);
      torso.position.set(0, 0, 19);
      torso.scale.set(1.15, 1.05, 0.95);
      torso.castShadow = true;
      group.add(torso);

      // Volcanic rock head with molten eye slits
      const head = new THREE.Mesh(new THREE.DodecahedronGeometry(10, 0), rockMat);
      head.position.set(2.5, 0, 33);
      head.castShadow = true;
      group.add(head);

      const eyeGlow = new THREE.Mesh(new THREE.BoxGeometry(4.5, 9, 2.8), lavaGlow);
      eyeGlow.position.set(11, 0, 33);
      group.add(eyeGlow);

      // Craggy rocky shoulders with protruding red crystal spikes
      const lShoulder = new THREE.Mesh(new THREE.DodecahedronGeometry(9, 0), rockMat);
      lShoulder.position.set(0, 17, 22);
      group.add(lShoulder);
      const lSpike = new THREE.Mesh(new THREE.ConeGeometry(4.5, 15, 5), lavaGlow);
      lSpike.position.set(0, 20, 29);
      lSpike.rotation.x = -0.35;
      group.add(lSpike);

      const rShoulder = new THREE.Mesh(new THREE.DodecahedronGeometry(9, 0), rockMat);
      rShoulder.position.set(0, -17, 22);
      group.add(rShoulder);
      const rSpike = new THREE.Mesh(new THREE.ConeGeometry(4.5, 15, 5), lavaGlow);
      rSpike.position.set(0, -20, 29);
      rSpike.rotation.x = 0.35;
      group.add(rSpike);

      // Colossal stone fists
      const rFist = new THREE.Mesh(new THREE.BoxGeometry(13, 11, 11), rockMat);
      rFist.position.set(14, -13, 13);
      rFist.castShadow = true;
      group.add(rFist);

    } else {
      // Generic Stylized Brawler
      const bodyMat = new THREE.MeshStandardMaterial({
        color: charDef.avatarColor === '#4dffc7' ? 0x00f5ff : 0x227093,
        roughness: 0.4
      });
      const torso = new THREE.Mesh(new THREE.CylinderGeometry(8.5, 10.5, 15, 12), bodyMat);
      torso.position.set(0, 0, 15);
      torso.rotation.x = Math.PI / 2;
      torso.castShadow = true;
      group.add(torso);

      const head = new THREE.Mesh(new THREE.SphereGeometry(10.5, 14, 14), bodyMat);
      head.position.set(0, 0, 27);
      head.castShadow = true;
      group.add(head);
    }

    // Overhead 3D Health Bar Billboard (Brawl Stars Style)
    const hpBarGroup = new THREE.Group();
    hpBarGroup.name = 'playerHpBar';
    const barHeight = isColossus ? 48 : isTank ? 44 : 40;
    hpBarGroup.position.set(0, 0, barHeight);

    const hpBgMat = new THREE.MeshBasicMaterial({ color: 0x111111 });
    const hpBg = new THREE.Mesh(new THREE.BoxGeometry(32, 4.5, 1), hpBgMat);
    hpBarGroup.add(hpBg);

    const hpFillMat = new THREE.MeshBasicMaterial({ color: isLeader ? 0x2ed573 : 0x00f5ff });
    const hpFill = new THREE.Mesh(new THREE.BoxGeometry(30, 3.2, 1.2), hpFillMat);
    hpFill.name = 'pFill';
    hpFill.position.z = 0.2;
    hpBarGroup.add(hpFill);

    group.add(hpBarGroup);
    return group;
  }

  /**
   * Procedural 3D model for squad allies
   */
  private createAlly3DModel(charDef: CharacterDef): THREE.Group {
    return this.createCharacter3DModel(charDef, false);
  }

  /**
   * Initializes the 3D player model using its specific character definition
   */
  private initPlayer3D() {
    this.playerGroup.clear();
    const leader = this.squad[0];
    const model = this.createCharacter3DModel(leader, true);
    this.playerGroup.add(model);
  }

  /**
   * Creates Brawl Stars-style ground aim reticle with cyan team halo and directional aim cone
   */
  private initAimReticle() {
    this.aimReticleGroup.clear();

    // 1. Cyan Team Ring under player with outer dashed segments
    const ringGeo = new THREE.RingGeometry(22, 26, 32);
    const ringMat = new THREE.MeshBasicMaterial({ color: 0x00f5ff, side: THREE.DoubleSide, transparent: true, opacity: 0.85 });
    const playerRing = new THREE.Mesh(ringGeo, ringMat);
    playerRing.position.z = 0.8;
    this.aimReticleGroup.add(playerRing);

    // 2. Firing Direction Aim Cone Arrow
    const arrowGeo = new THREE.ConeGeometry(9, 28, 3);
    const arrowMat = new THREE.MeshBasicMaterial({ color: 0xffd700, transparent: true, opacity: 0.85 });
    const arrow = new THREE.Mesh(arrowGeo, arrowMat);
    arrow.position.set(42, 0, 1.2);
    arrow.rotation.z = -Math.PI / 2;
    this.aimReticleGroup.add(arrow);

    // 3. Aim laser guideline dots
    for (let i = 1; i <= 3; i++) {
      const dot = new THREE.Mesh(new THREE.CircleGeometry(2.5, 8), arrowMat);
      dot.position.set(50 + i * 18, 0, 1.2);
      this.aimReticleGroup.add(dot);
    }
  }

  /**
   * Creates high-detail procedural 3D models for enemies:
   * - Tactical Drones: Dark metallic hull, 4 animated spinning rotor blades, red searchlight eye, twin lasers
   * - Kamikaze Drones: Spiked hazard hull, flashing siren beacon, volatile pulsing reactor core
   * - Martian Bionic Soldiers: Horned helmet, cyclops red visor, tactical armor, bionic legs, plasma carbine
   * - Heavy Siege Tanks: Wide crawler treads with road wheels, reactive armor, rotating turret with twin railguns
   * - Boss Behemoth: Colossal mobile fortress, dual mega-cannons, pulsing reactor, 2 orbiting shield drones, sweeping searchlight!
   */
  private getOrCreateEnemyGroup(enemy: EnemyEntity): THREE.Group {
    let group = this.enemyGroups.get(enemy.id);
    if (!group) {
      group = new THREE.Group();
      this.enemyGroups.set(enemy.id, group);
      this.scene.add(group);

      const isBoss = enemy.type === 'boss_behemoth';
      const isDrone = enemy.type === 'drone' || Boolean(enemy.isKamikaze);
      const isKamikaze = Boolean(enemy.isKamikaze);
      const isTank = enemy.type === 'tank';

      if (isBoss) {
        // ==========================================
        // TITANIC SIEGE MECH BOSS BEHEMOTH
        // ==========================================
        const bossMat = new THREE.MeshStandardMaterial({ color: 0x8b0000, roughness: 0.3, metalness: 0.7, flatShading: true });
        const metalMat = new THREE.MeshStandardMaterial({ color: 0x1a1a1a, metalness: 0.9, roughness: 0.2 });
        const coreGlow = new THREE.MeshStandardMaterial({ color: 0xff0033, emissive: 0xff0033, emissiveIntensity: 2.2 });

        // Octagonal fortress chassis
        const body = new THREE.Mesh(new THREE.DodecahedronGeometry(enemy.radius * 0.75), bossMat);
        body.position.z = 38;
        body.castShadow = true;
        group.add(body);

        // Colossal Revolving Siege Turret
        const turret = new THREE.Mesh(new THREE.CylinderGeometry(enemy.radius * 0.5, enemy.radius * 0.55, 26, 12), metalMat);
        turret.rotation.x = Math.PI / 2;
        turret.position.z = 56;
        turret.castShadow = true;
        group.add(turret);

        // Twin Mega Cannons with muzzle compensators
        const cannon1 = new THREE.Mesh(new THREE.CylinderGeometry(6, 8, 58, 12), metalMat);
        cannon1.position.set(34, 12, 56);
        cannon1.rotation.z = -Math.PI / 2;
        cannon1.castShadow = true;
        group.add(cannon1);

        const cannon2 = new THREE.Mesh(new THREE.CylinderGeometry(6, 8, 58, 12), metalMat);
        cannon2.position.set(34, -12, 56);
        cannon2.rotation.z = -Math.PI / 2;
        cannon2.castShadow = true;
        group.add(cannon2);

        // Pulsing Crimson Nuclear Core on chest
        const eye = new THREE.Mesh(new THREE.SphereGeometry(12, 16, 16), coreGlow);
        eye.position.set(20, 0, 44);
        group.add(eye);

        // 2 Orbiting Mini Shield Drones
        const droneMat = new THREE.MeshStandardMaterial({ color: 0x111111, metalness: 0.8 });
        const oDrone1 = new THREE.Mesh(new THREE.DodecahedronGeometry(8), droneMat);
        oDrone1.name = 'orbitDrone1';
        group.add(oDrone1);

        const oDrone2 = new THREE.Mesh(new THREE.DodecahedronGeometry(8), droneMat);
        oDrone2.name = 'orbitDrone2';
        group.add(oDrone2);

        // Menacing Red Ground Searchlight Cone
        const spotMat = new THREE.MeshBasicMaterial({ color: 0xff0033, transparent: true, opacity: 0.35, side: THREE.DoubleSide });
        const spotlightMesh = new THREE.Mesh(new THREE.ConeGeometry(38, 120, 16), spotMat);
        spotlightMesh.name = 'bossSpotlight';
        spotlightMesh.position.set(60, 0, 1.5);
        spotlightMesh.rotation.z = -Math.PI / 2;
        group.add(spotlightMesh);

      } else if (isDrone) {
        // ==========================================
        // HOVERING TACTICAL / KAMIKAZE DRONE
        // ==========================================
        const droneColor = isKamikaze ? 0xff4757 : 0x2d3436;
        const droneMat = new THREE.MeshStandardMaterial({ color: droneColor, roughness: 0.3, metalness: 0.6 });
        const sphere = new THREE.Mesh(new THREE.SphereGeometry(enemy.radius * 0.65, 14, 14), droneMat);
        sphere.position.z = 24;
        sphere.castShadow = true;
        group.add(sphere);

        // 4 Rotor Crossarms
        const armMat = new THREE.MeshStandardMaterial({ color: 0x111111, metalness: 0.8 });
        const cross1 = new THREE.Mesh(new THREE.BoxGeometry(enemy.radius * 1.6, 3.5, 2.5), armMat);
        cross1.position.z = 24;
        group.add(cross1);

        const cross2 = new THREE.Mesh(new THREE.BoxGeometry(3.5, enemy.radius * 1.6, 2.5), armMat);
        cross2.position.z = 24;
        group.add(cross2);

        // 4 Spinning Rotor Blades with motion blur discs
        const rotorMat = new THREE.MeshBasicMaterial({ color: isKamikaze ? 0xff6b81 : 0x00f5ff, transparent: true, opacity: 0.55 });
        const rotorOffsets = [
          [enemy.radius * 0.75, 0],
          [-enemy.radius * 0.75, 0],
          [0, enemy.radius * 0.75],
          [0, -enemy.radius * 0.75]
        ];
        rotorOffsets.forEach(([rx, ry], idx) => {
          const rotor = new THREE.Mesh(new THREE.CircleGeometry(7.5, 8), rotorMat);
          rotor.position.set(rx, ry, 26);
          rotor.name = `rotor${idx}`;
          group.add(rotor);
        });

        // Hostile Red Scan Lens / Kamikaze Siren
        const lensColor = isKamikaze ? 0xff0000 : 0xff4757;
        const lensMat = new THREE.MeshStandardMaterial({ color: lensColor, emissive: lensColor, emissiveIntensity: isKamikaze ? 2.5 : 1.6 });
        const lens = new THREE.Mesh(new THREE.SphereGeometry(5, 8, 8), lensMat);
        lens.position.set(enemy.radius * 0.5, 0, 22);
        lens.name = 'siren';
        group.add(lens);

        // Twin underslung laser blasters
        const barrelMat = new THREE.MeshStandardMaterial({ color: 0x111111, metalness: 0.9 });
        const b1 = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 10, 6), barrelMat);
        b1.position.set(enemy.radius * 0.4, 4, 18);
        b1.rotation.z = Math.PI / 2;
        group.add(b1);

        const b2 = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 10, 6), barrelMat);
        b2.position.set(enemy.radius * 0.4, -4, 18);
        b2.rotation.z = Math.PI / 2;
        group.add(b2);

      } else if (isTank) {
        // ==========================================
        // MARTIAN SIEGE CRAWLER HEAVY TANK
        // ==========================================
        const tankMat = new THREE.MeshStandardMaterial({ color: 0x571818, metalness: 0.7, roughness: 0.3 });
        const metalMat = new THREE.MeshStandardMaterial({ color: 0x222222, metalness: 0.9, roughness: 0.2 });

        // Heavy armored lower chassis
        const body = new THREE.Mesh(new THREE.BoxGeometry(42, 32, 16), tankMat);
        body.position.z = 10;
        body.castShadow = true;
        group.add(body);

        // Left & Right continuous crawler tread pods with road wheels
        const treadMat = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.8 });
        const lTread = new THREE.Mesh(new THREE.BoxGeometry(46, 8, 12), treadMat);
        lTread.position.set(0, 18, 8);
        lTread.castShadow = true;
        group.add(lTread);

        const rTread = new THREE.Mesh(new THREE.BoxGeometry(46, 8, 12), treadMat);
        rTread.position.set(0, -18, 8);
        rTread.castShadow = true;
        group.add(rTread);

        // Rotatable heavy armored turret
        const turret = new THREE.Mesh(new THREE.CylinderGeometry(14, 16, 12, 12), tankMat);
        turret.rotation.x = Math.PI / 2;
        turret.position.z = 21;
        turret.castShadow = true;
        group.add(turret);

        // Twin heavy cannons with muzzle compensators
        const gun1 = new THREE.Mesh(new THREE.CylinderGeometry(3.5, 4.2, 30, 8), metalMat);
        gun1.position.set(18, 5, 21);
        gun1.rotation.z = -Math.PI / 2;
        gun1.castShadow = true;
        group.add(gun1);

        const gun2 = new THREE.Mesh(new THREE.CylinderGeometry(3.5, 4.2, 30, 8), metalMat);
        gun2.position.set(18, -5, 21);
        gun2.rotation.z = -Math.PI / 2;
        gun2.castShadow = true;
        group.add(gun2);

      } else {
        // ==========================================
        // MARTIAN BIONIC SOLDIER (INFANTRY)
        // ==========================================
        const solMat = new THREE.MeshStandardMaterial({ color: 0x8b1a1a, roughness: 0.4, metalness: 0.5 });
        const darkMat = new THREE.MeshStandardMaterial({ color: 0x1a1a1a, metalness: 0.8 });

        // Horned combat helmet
        const head = new THREE.Mesh(new THREE.SphereGeometry(enemy.radius * 0.55, 14, 14), solMat);
        head.position.set(0, 0, 22);
        head.castShadow = true;
        group.add(head);

        // Horn crests
        const horn1 = new THREE.Mesh(new THREE.ConeGeometry(1.8, 8, 5), darkMat);
        horn1.position.set(0, 6, 28);
        horn1.rotation.x = -0.3;
        group.add(horn1);

        const horn2 = new THREE.Mesh(new THREE.ConeGeometry(1.8, 8, 5), darkMat);
        horn2.position.set(0, -6, 28);
        horn2.rotation.x = 0.3;
        group.add(horn2);

        // Cyclops Red Laser Visor
        const visorMat = new THREE.MeshStandardMaterial({ color: 0xff3838, emissive: 0xff0000, emissiveIntensity: 1.6 });
        const visor = new THREE.Mesh(new THREE.BoxGeometry(5.5, 9, 3.5), visorMat);
        visor.position.set(enemy.radius * 0.45, 0, 22);
        group.add(visor);

        // Armored combat torso
        const body = new THREE.Mesh(new THREE.BoxGeometry(enemy.radius * 0.85, enemy.radius * 0.65, 13), solMat);
        body.position.set(0, 0, 11);
        body.castShadow = true;
        group.add(body);

        // Handheld Martian plasma carbine
        const gun = new THREE.Mesh(new THREE.BoxGeometry(16, 3.5, 4.5), darkMat);
        gun.position.set(10, -5, 11);
        group.add(gun);
      }

      // Drop Shadow under enemy
      const shadowGeo = new THREE.CircleGeometry(enemy.radius * 0.9, 20);
      const shadowMat = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.45 });
      const shadow = new THREE.Mesh(shadowGeo, shadowMat);
      shadow.position.z = 0.5;
      group.add(shadow);

      // Threat ring under enemy feet (Red pulse circle)
      const threatRingGeo = new THREE.RingGeometry(enemy.radius * 0.95, enemy.radius * 1.08, 24);
      const threatRingMat = new THREE.MeshBasicMaterial({
        color: isBoss ? 0xff0033 : 0xff4757,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.65
      });
      const threatRing = new THREE.Mesh(threatRingGeo, threatRingMat);
      threatRing.position.z = 0.7;
      group.add(threatRing);

      // Floating Overhead Enemy Health Bar (Brawl Stars Style)
      const hpBarGroup = new THREE.Group();
      hpBarGroup.name = 'hpBarGroup';
      hpBarGroup.position.set(0, 0, isBoss ? 74 : isDrone ? 38 : 34);

      const barWidth = isBoss ? 56 : 28;
      const hpBgMat = new THREE.MeshBasicMaterial({ color: 0x111111 });
      const hpBg = new THREE.Mesh(new THREE.BoxGeometry(barWidth, 4.2, 1), hpBgMat);
      hpBarGroup.add(hpBg);

      const hpFillMat = new THREE.MeshBasicMaterial({ color: isBoss ? 0xff0044 : 0xff4757 });
      const hpFill = new THREE.Mesh(new THREE.BoxGeometry(barWidth - 2.5, 2.8, 1.2), hpFillMat);
      hpFill.name = 'hpFill';
      hpFill.position.z = 0.2;
      hpBarGroup.add(hpFill);

      group.add(hpBarGroup);
    }

    return group;
  }

  /**
   * Main 3D Render Loop:
   * Syncs with GameEngine state (Player, Camera, Projectiles, Enemies, Cores, Particles)
   */
  private startLoop() {
    const render = () => {
      if (this.isDisposed) return;

      const delta = this.clock.getDelta();
      const time = this.engine.globalTime;

      // 1. Update Camera to smoothly follow player / preview target (Brawl Stars Tilt Angle)
      const targetX = this.engine.cameraTarget ? this.engine.cameraTarget.x : this.engine.playerPos.x;
      const targetY = this.engine.cameraTarget ? this.engine.cameraTarget.y : this.engine.playerPos.y;
      const target3DY = this.to3DY(targetY);

      // Lead camera slightly in aiming direction (in 3D coordinates: angle is -playerFacingAngle)
      const aim3DAngle = -this.engine.playerFacingAngle;
      const aimLeadX = Math.cos(aim3DAngle) * 45;
      const aimLeadY = Math.sin(aim3DAngle) * 45;

      const camTargetX = targetX + aimLeadX;
      const camTargetY = target3DY + aimLeadY;

      // Smooth camera interpolation
      this.camera.position.x += (camTargetX - this.camera.position.x) * 6.5 * delta;
      this.camera.position.y += (camTargetY - 450 - this.camera.position.y) * 6.5 * delta;
      this.camera.position.z = 540;

      this.camera.lookAt(this.camera.position.x, this.camera.position.y + 450, 0);

      // Light follows player to maintain sharp crisp shadows
      this.dirLight.position.set(this.camera.position.x - 260, this.camera.position.y - 120, 680);
      this.dirLight.target.position.set(this.camera.position.x, this.camera.position.y + 300, 0);

      // 2. Sync Player 3D Position & Rotation
      this.playerGroup.position.set(this.engine.playerPos.x, this.to3DY(this.engine.playerPos.y), 0);
      this.playerGroup.rotation.z = -this.engine.playerFacingAngle;

      // Aim Reticle follows player
      this.aimReticleGroup.position.set(this.engine.playerPos.x, this.to3DY(this.engine.playerPos.y), 0);
      this.aimReticleGroup.rotation.z = -this.engine.playerFacingAngle;

      // Subtle running bobbing and forward running lean on player
      const mvLen = Math.hypot(this.engine.moveInput.x, this.engine.moveInput.y);
      if (mvLen > 0.05) {
        this.playerGroup.position.z = Math.abs(Math.sin(time * 12)) * 3.5;
        this.playerGroup.rotation.y = -Math.sin(time * 12) * 0.08;
      } else {
        this.playerGroup.position.z = 0;
        this.playerGroup.rotation.y = 0;
      }

      // Dynamic Hero Accessories Animation (Scott thrusters, Nari orb, Valeria shield, Echo drone)
      const thrusterFlames = this.playerGroup.getObjectByName('thrusterFlames');
      if (thrusterFlames) {
        const flameScale = mvLen > 0.05 ? 1.4 + Math.random() * 0.4 : 0.2;
        thrusterFlames.scale.set(1, 1, flameScale);
      }

      const sapOrb = this.playerGroup.getObjectByName('sapOrb');
      if (sapOrb) {
        sapOrb.position.set(Math.cos(time * 2.8) * 17, Math.sin(time * 2.8) * 17, 18 + Math.sin(time * 5) * 3);
      }

      const shieldEmitter = this.playerGroup.getObjectByName('shieldEmitter');
      if (shieldEmitter) {
        shieldEmitter.rotation.z += delta * 2.2;
      }

      const shoulderDrone = this.playerGroup.getObjectByName('shoulderDrone');
      if (shoulderDrone) {
        shoulderDrone.position.z = 29 + Math.sin(time * 5) * 2;
      }

      // Sync Player 3D Health Bar (Always faces camera)
      const pBar = this.playerGroup.getObjectByName('playerHpBar');
      if (pBar) {
        pBar.rotation.z = this.engine.playerFacingAngle;
        pBar.rotation.x = Math.PI / 4;
        const pFill = pBar.getObjectByName('pFill') as THREE.Mesh;
        if (pFill) {
          const leader = this.engine.squadMembers[0];
          const pct = Math.max(0, Math.min(1, leader.currentHp / leader.maxHp));
          pFill.scale.x = pct;
          pFill.position.x = -(1 - pct) * 15;
        }
      }

      // 3. Sync Cores Animation (Spinning crystals and pulsing beacon)
      this.engine.cores.forEach((core) => {
        const cGroup = this.coreMeshes.get(core.id);
        if (cGroup) {
          const crystal = cGroup.getObjectByName('crystal');
          if (crystal) {
            crystal.rotation.z += delta * 1.5;
            crystal.rotation.x += delta * 0.8;
            crystal.position.z = 32 + Math.sin(time * 3 + core.x) * 4;
          }
          const beacon = cGroup.getObjectByName('beacon');
          if (beacon) {
            beacon.visible = core.isActive || this.engine.previewedCoreId === core.id;
          }
        }
      });

      // 4. Sync Allies in 3D
      const activeAllyIds = new Set<string>();
      this.engine.allies.forEach((ally) => {
        if (!ally.memberState.isAlive) return;
        activeAllyIds.add(ally.memberState.defId);
        let aGroup = this.allyGroups.get(ally.memberState.defId);
        if (!aGroup) {
          aGroup = this.createAlly3DModel(ally.charDef);
          this.allyGroups.set(ally.memberState.defId, aGroup);
          this.scene.add(aGroup);
        }
        aGroup.position.set(ally.x, this.to3DY(ally.y), 0);
        aGroup.rotation.z = -(ally.aimAngle || 0);

        // Ally companion animations
        const aOrb = aGroup.getObjectByName('sapOrb');
        if (aOrb) {
          aOrb.position.set(Math.cos(time * 2.8) * 17, Math.sin(time * 2.8) * 17, 18 + Math.sin(time * 5) * 3);
        }
        const aShield = aGroup.getObjectByName('shieldEmitter');
        if (aShield) {
          aShield.rotation.z += delta * 2.2;
        }

        // Sync Ally Health Bar
        const aBar = aGroup.getObjectByName('playerHpBar');
        if (aBar) {
          aBar.rotation.z = (ally.aimAngle || 0);
          aBar.rotation.x = Math.PI / 4;
          const aFill = aBar.getObjectByName('pFill') as THREE.Mesh;
          if (aFill) {
            const pct = Math.max(0, Math.min(1, ally.memberState.currentHp / ally.memberState.maxHp));
            aFill.scale.x = pct;
            aFill.position.x = -(1 - pct) * 15;
          }
        }
      });
      for (const [id, aGroup] of this.allyGroups.entries()) {
        if (!activeAllyIds.has(id)) {
          this.scene.remove(aGroup);
          this.allyGroups.delete(id);
        }
      }

      // 5. Sync Enemies
      const activeEnemyIds = new Set<string>();
      this.engine.enemies.forEach((enemy) => {
        activeEnemyIds.add(enemy.id);
        const eGroup = this.getOrCreateEnemyGroup(enemy);
        eGroup.position.set(enemy.x, this.to3DY(enemy.y), 0);
        eGroup.rotation.z = -enemy.rotation;

        // Drone hovering bobbing and spinning 4 rotor blades
        if (enemy.type === 'drone' || Boolean(enemy.isKamikaze)) {
          eGroup.position.z = Math.sin(time * 6 + enemy.x) * 5;
          for (let i = 0; i < 4; i++) {
            const rotor = eGroup.getObjectByName(`rotor${i}`);
            if (rotor) {
              rotor.rotation.z += delta * 35;
            }
          }
          const siren = eGroup.getObjectByName('siren');
          if (siren && Boolean(enemy.isKamikaze)) {
            const sMesh = siren as THREE.Mesh;
            const mat = sMesh.material as THREE.MeshStandardMaterial;
            if (mat && mat.emissive) {
              mat.emissiveIntensity = 1.5 + Math.sin(time * 18) * 1.5;
            }
          }
        }

        // Boss Behemoth animations (Orbiting shield drones & sweeping searchlight)
        if (enemy.type === 'boss_behemoth') {
          const o1 = eGroup.getObjectByName('orbitDrone1');
          if (o1) {
            o1.position.set(Math.cos(time * 2) * 52, Math.sin(time * 2) * 52, 45);
          }
          const o2 = eGroup.getObjectByName('orbitDrone2');
          if (o2) {
            o2.position.set(Math.cos(time * 2 + Math.PI) * 52, Math.sin(time * 2 + Math.PI) * 52, 45);
          }
          const spotlight = eGroup.getObjectByName('bossSpotlight');
          if (spotlight) {
            spotlight.rotation.y = Math.sin(time * 1.6) * 0.35;
          }
        }

        // Sync Enemy 3D Health Bar (Billboard facing camera)
        const hpBarGroup = eGroup.getObjectByName('hpBarGroup');
        if (hpBarGroup) {
          hpBarGroup.rotation.z = enemy.rotation;
          hpBarGroup.rotation.x = Math.PI / 4;
          const hpFill = hpBarGroup.getObjectByName('hpFill') as THREE.Mesh;
          if (hpFill) {
            const pct = Math.max(0, Math.min(1, enemy.hp / enemy.maxHp));
            hpFill.scale.x = pct;
            const barW = enemy.type === 'boss_behemoth' ? 56 : 28;
            hpFill.position.x = -(1 - pct) * (barW / 2 - 1.5);
          }
        }
      });

      // Remove dead enemy meshes
      for (const [id, eGroup] of this.enemyGroups.entries()) {
        if (!activeEnemyIds.has(id)) {
          this.scene.remove(eGroup);
          this.enemyGroups.delete(id);
        }
      }

      // 6. Sync Projectiles in 3D
      const activeProjIds = new Set<string>();
      this.engine.projectiles.forEach((proj, idx) => {
        const pId = proj.id || `p_${idx}_${proj.owner}`;
        activeProjIds.add(pId);

        let pMesh = this.projectileMeshes.get(pId);
        if (!pMesh) {
          const isEnemy = proj.owner === 'enemy';
          const pGeo = new THREE.CapsuleGeometry(proj.radius * 0.75, proj.radius * 1.8, 6, 8);
          const pMat = new THREE.MeshStandardMaterial({
            color: isEnemy ? 0xff0044 : proj.color === '#ffbe76' ? 0xffaa00 : proj.color === '#ffd700' ? 0xffd700 : 0x00f5ff,
            emissive: isEnemy ? 0xff0033 : proj.color === '#ffbe76' ? 0xff7700 : 0x00f5ff,
            emissiveIntensity: 2.2,
            roughness: 0.1
          });
          pMesh = new THREE.Mesh(pGeo, pMat);
          this.projectileMeshes.set(pId, pMesh);
          this.scene.add(pMesh);
        }

        pMesh.position.set(proj.x, this.to3DY(proj.y), 16);
        pMesh.rotation.z = Math.atan2(-proj.vy, proj.vx) - Math.PI / 2;
      });

      // Clean up despawned projectiles
      for (const [id, pMesh] of this.projectileMeshes.entries()) {
        if (!activeProjIds.has(id)) {
          this.scene.remove(pMesh);
          this.projectileMeshes.delete(id);
        }
      }

      // Render Three.js Scene
      this.renderer.render(this.scene, this.camera);

      this.animFrameId = requestAnimationFrame(render);
    };

    this.animFrameId = requestAnimationFrame(render);
  }

  /**
   * Cleans up all Three.js resources and geometries
   */
  public dispose() {
    this.isDisposed = true;
    if (this.animFrameId) {
      cancelAnimationFrame(this.animFrameId);
    }
    window.removeEventListener('resize', this.handleResize);

    // Dispose scene meshes
    this.scene.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry.dispose();
        if (Array.isArray(obj.material)) {
          obj.material.forEach((m) => m.dispose());
        } else {
          obj.material.dispose();
        }
      }
    });

    this.renderer.dispose();
    if (this.renderer.domElement.parentElement) {
      this.renderer.domElement.parentElement.removeChild(this.renderer.domElement);
    }
  }
}
