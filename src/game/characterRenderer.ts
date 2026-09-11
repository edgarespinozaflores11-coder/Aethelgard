import { CharacterDef } from '../types/game';

interface DrawCharacterOptions {
  ctx: CanvasRenderingContext2D;
  x: number;
  y: number;
  charDef: CharacterDef;
  walkCycle: number;
  isMoving: boolean;
  aimAngle: number;
  moveAngle?: number;
  recoil?: number;
  isInvulnerable?: boolean;
  isLeader?: boolean;
  currentHp: number;
  maxHp: number;
  globalTime: number;
  showHealthBar?: boolean;
  perspective3D?: boolean;
}

export function drawProceduralCharacter({
  ctx,
  x,
  y,
  charDef,
  walkCycle,
  isMoving,
  aimAngle,
  moveAngle,
  recoil = 0,
  isInvulnerable = false,
  isLeader = false,
  currentHp,
  maxHp,
  globalTime,
  showHealthBar = true,
  perspective3D = true
}: DrawCharacterOptions) {
  ctx.save();

  // Invulnerability flicker
  if (isInvulnerable && Math.floor(globalTime * 20) % 2 === 0) {
    ctx.globalAlpha = 0.45;
  }

  // --- Step Calculations (Procedural walk cycle) ---
  const movingCycle = isMoving ? walkCycle : 0;
  const idleBreathing = isMoving ? 0 : Math.sin(globalTime * 3.5) * 1.2;
  const bobbing = isMoving ? Math.abs(Math.sin(movingCycle)) * 3.5 : idleBreathing;
  const tiltAngle = isMoving ? Math.sin(movingCycle) * 0.12 : Math.sin(globalTime * 2) * 0.03;
  const squashX = isMoving ? 1 - Math.sin(movingCycle * 2) * 0.06 : 1 + Math.sin(globalTime * 3.5) * 0.02;
  const squashY = isMoving ? 1 + Math.sin(movingCycle * 2) * 0.06 : 1 - Math.sin(globalTime * 3.5) * 0.02;

  // Determine facing direction (flip character horizontally if aiming left)
  const isFacingLeft = Math.cos(aimAngle) < 0;
  const flipFactor = isFacingLeft ? -1 : 1;

  // Height lift for 2.5D Brawl Stars perspective (upright vertical stance)
  const zLift = perspective3D ? 5 : 0;

  // 1. Soft Dynamic Ground Shadow (Brawl Stars Style)
  ctx.save();
  const shadowScale = isMoving ? 1 - (bobbing / 16) : 1;
  if (perspective3D) {
    const shadowGrad = ctx.createRadialGradient(x, y + 14, 2, x, y + 14, 16 * shadowScale);
    shadowGrad.addColorStop(0, 'rgba(0, 0, 0, 0.65)');
    shadowGrad.addColorStop(0.55, 'rgba(0, 0, 0, 0.35)');
    shadowGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = shadowGrad;
    ctx.beginPath();
    ctx.ellipse(x, y + 14, 16 * shadowScale, 7.5 * shadowScale, 0, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
    ctx.beginPath();
    ctx.ellipse(x, y + 14, 14 * shadowScale, 6 * shadowScale, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // 2. Animated Feet / Boots (Grounded)
  ctx.save();
  ctx.translate(x, y + 10);
  
  const stepDirection = moveAngle !== undefined ? moveAngle : aimAngle;
  const stepCos = Math.cos(stepDirection);
  const stepSin = Math.sin(stepDirection);

  // Left Foot
  const leftStepOffset = isMoving ? Math.sin(movingCycle) * 6 : -3;
  const leftFootLift = isMoving ? Math.max(0, -Math.cos(movingCycle)) * 4.5 : 0;
  ctx.fillStyle = '#1c1511';
  ctx.beginPath();
  ctx.ellipse(
    -5 * flipFactor + (isMoving ? stepCos * leftStepOffset * 0.7 : 0),
    -leftFootLift + (isMoving ? stepSin * leftStepOffset * 0.4 : 0),
    4,
    2.5,
    tiltAngle,
    0,
    Math.PI * 2
  );
  ctx.fill();
  ctx.strokeStyle = charDef.accentColor;
  ctx.lineWidth = 1;
  ctx.stroke();

  // Right Foot
  const rightStepOffset = isMoving ? Math.sin(movingCycle + Math.PI) * 6 : 3;
  const rightFootLift = isMoving ? Math.max(0, -Math.cos(movingCycle + Math.PI)) * 4.5 : 0;
  ctx.fillStyle = '#1c1511';
  ctx.beginPath();
  ctx.ellipse(
    5 * flipFactor + (isMoving ? stepCos * rightStepOffset * 0.7 : 0),
    -rightFootLift + (isMoving ? stepSin * rightStepOffset * 0.4 : 0),
    4,
    2.5,
    -tiltAngle,
    0,
    Math.PI * 2
  );
  ctx.fill();
  ctx.strokeStyle = charDef.accentColor;
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.restore();

  // 3. Body Container (Applies 3D Z-Lift, Bobbing, Squash/Stretch & Wobble)
  ctx.save();
  ctx.translate(x, y - bobbing - zLift);
  ctx.rotate(tiltAngle);
  ctx.scale(squashX, squashY);

  // --- Character Specific Visuals ---
  const isNative = charDef.faction === 'native';

  // Back Equipment / Power Reactor (Glows on back)
  ctx.fillStyle = isNative ? '#10ac84' : '#2f3542';
  ctx.beginPath();
  ctx.roundRect(-7 * flipFactor - 3, -10, 6, 12, 2);
  ctx.fill();

  // Reactor core pulse
  const reactorGlow = ctx.createRadialGradient(-7 * flipFactor, -4, 1, -7 * flipFactor, -4, 5);
  reactorGlow.addColorStop(0, charDef.accentColor);
  reactorGlow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = reactorGlow;
  ctx.beginPath();
  ctx.arc(-7 * flipFactor, -4, 5, 0, Math.PI * 2);
  ctx.fill();

  // Torso / Armor Body (3D Cel-shaded gradient)
  const bodyGrad = ctx.createLinearGradient(0, -14, 0, 8);
  bodyGrad.addColorStop(0, charDef.avatarColor);
  bodyGrad.addColorStop(0.65, charDef.avatarColor);
  bodyGrad.addColorStop(1, '#150d09');
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.ellipse(0, -2, 11, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = isLeader ? '#ffd700' : '#ffffff';
  ctx.lineWidth = isLeader ? 2.2 : 1.5;
  ctx.stroke();

  // 3D Top Shoulder Highlights
  if (perspective3D) {
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(0, -2, 10, -Math.PI * 0.85, -Math.PI * 0.15);
    ctx.stroke();
  }

  // Chest Armor Plate / Crest
  ctx.fillStyle = isNative ? '#1b4332' : '#331a0e';
  ctx.beginPath();
  ctx.roundRect(-5, -6, 10, 7, 2);
  ctx.fill();
  ctx.strokeStyle = charDef.accentColor;
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // Head / Helmet with 3D spherical shading
  const headGrad = ctx.createRadialGradient(-2, -15, 1, 0, -13, 8);
  headGrad.addColorStop(0, '#ffffff');
  headGrad.addColorStop(0.25, charDef.avatarColor);
  headGrad.addColorStop(1, '#1b120c');
  ctx.fillStyle = headGrad;
  ctx.beginPath();
  ctx.arc(0, -13, 7.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // 3D Rim Light on top of helmet
  if (perspective3D) {
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.7)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(0, -13, 6.5, -Math.PI * 0.8, -Math.PI * 0.2);
    ctx.stroke();
  }

  // Visor / Cybernetic Eyes / Bio Glow (Faces aiming direction)
  const visorOffsetX = 2.5 * flipFactor;
  const visorOffsetY = -13 + Math.sin(aimAngle) * 1.5;
  ctx.fillStyle = isNative ? '#55efc4' : '#5ce1e6';
  ctx.beginPath();
  ctx.ellipse(visorOffsetX, visorOffsetY, 3.5, 2, aimAngle * 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 0.8;
  ctx.stroke();

  // Leader Star Indicator on head
  if (isLeader) {
    ctx.fillStyle = '#ffd700';
    ctx.beginPath();
    ctx.arc(0, -23, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  ctx.restore(); // Restore Body transform

  // 4. Weapon & Hands (Aimed dynamically towards target with Recoil Kickback)
  ctx.save();
  ctx.translate(x, y - bobbing - zLift - 2);

  // Weapon recoil kickback along fire vector
  const recoilDist = recoil * 7;
  const recoilX = -Math.cos(aimAngle) * recoilDist;
  const recoilY = -Math.sin(aimAngle) * recoilDist;
  ctx.translate(recoilX, recoilY);

  ctx.rotate(aimAngle);

  // Weapon Barrel & Stock
  const weaponLength = charDef.role === 'Explorador' ? 24 : 16;
  const weaponThickness = charDef.role === 'Tanque' || charDef.role === 'Coloso' ? 5 : 3.5;

  // Gun Body
  ctx.fillStyle = '#2f3542';
  ctx.fillRect(4, -weaponThickness / 2, weaponLength, weaponThickness);
  
  // Gun Accent / Energy Chamber
  ctx.fillStyle = charDef.accentColor;
  ctx.fillRect(8, -weaponThickness / 2 + 1, weaponLength * 0.45, weaponThickness - 2);

  // Gun Tip Muzzle
  ctx.fillStyle = '#1e1410';
  ctx.fillRect(4 + weaponLength, -weaponThickness / 2 - 0.5, 2.5, weaponThickness + 1);

  // Muzzle flash on high recoil
  if (recoil > 0.4) {
    ctx.fillStyle = '#fff48f';
    ctx.beginPath();
    ctx.arc(4 + weaponLength + 3, 0, 4 * recoil, 0, Math.PI * 2);
    ctx.fill();
  }

  // Hand Grip
  ctx.fillStyle = charDef.avatarColor;
  ctx.beginPath();
  ctx.arc(7, 1, 2.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();

  // 5. Clean Health Bar
  if (showHealthBar && currentHp < maxHp) {
    const barW = isLeader ? 36 : 26;
    const barH = isLeader ? 4 : 3;
    const barY = y - 28;
    const hpRatio = Math.max(0, Math.min(1, currentHp / maxHp));

    ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
    ctx.fillRect(x - barW / 2, barY, barW, barH);

    ctx.fillStyle = hpRatio > 0.4 ? (isLeader ? '#2ed573' : charDef.accentColor) : '#ff4757';
    ctx.fillRect(x - barW / 2, barY, barW * hpRatio, barH);

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
    ctx.lineWidth = 0.8;
    ctx.strokeRect(x - barW / 2, barY, barW, barH);
  }

  ctx.restore();
}

/**
 * Draws animated enemies procedurally based on their type
 */
export function drawProceduralEnemy(
  ctx: CanvasRenderingContext2D,
  e: {
    type: string;
    x: number;
    y: number;
    vx: number;
    vy: number;
    radius: number;
    color: string;
    hp: number;
    maxHp: number;
    isRooted: boolean;
    isMarkedByDrone: boolean;
    flashTimer: number;
    shieldHp?: number;
    maxShieldHp?: number;
  },
  globalTime: number,
  perspective3D: boolean = true
) {
  ctx.save();
  ctx.translate(e.x, e.y);

  if (e.flashTimer > 0) {
    ctx.fillStyle = '#ffffff';
  } else {
    ctx.fillStyle = e.color;
  }

  const speed = Math.hypot(e.vx, e.vy);
  const isMoving = speed > 5;
  const walkCycle = globalTime * 10;
  const moveAngle = Math.atan2(e.vy, e.vx);

  // Soft 3D Ground Shadow (Brawl Stars Style)
  ctx.save();
  if (perspective3D) {
    const shadowR = e.radius * 1.05;
    const shadowGrad = ctx.createRadialGradient(0, e.radius * 0.55, 1, 0, e.radius * 0.55, shadowR);
    shadowGrad.addColorStop(0, 'rgba(0, 0, 0, 0.65)');
    shadowGrad.addColorStop(0.55, 'rgba(0, 0, 0, 0.35)');
    shadowGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = shadowGrad;
    ctx.beginPath();
    ctx.ellipse(0, e.radius * 0.55, shadowR, e.radius * 0.45, 0, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
    ctx.beginPath();
    ctx.ellipse(0, e.radius * 0.7, e.radius * 0.9, e.radius * 0.4, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  if (e.type === 'generator') {
    // --- Massive Martian Plasma Cannon / Biomechanical Generator (Golden Objective) ---
    const pulse = Math.sin(globalTime * 4);
    const pulseRing = (globalTime * 25) % (e.radius * 1.6);

    // 1. Golden Holographic Beacon Ground Wave
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 215, 0, 0.45)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, e.radius + pulseRing, 0, Math.PI * 2);
    ctx.stroke();

    // Outer Ground Hazard / Energy Circle
    ctx.fillStyle = 'rgba(255, 215, 0, 0.08)';
    ctx.beginPath();
    ctx.arc(0, 0, e.radius * 1.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffd700';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.arc(0, 0, e.radius * 1.3, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    // 2. Heavy Armored Octagonal Fortress Base
    const sides = 8;
    ctx.fillStyle = '#211309';
    ctx.beginPath();
    for (let i = 0; i < sides; i++) {
      const angle = (i * 2 * Math.PI) / sides;
      const rx = Math.cos(angle) * (e.radius * 0.95);
      const ry = Math.sin(angle) * (e.radius * 0.95);
      if (i === 0) ctx.moveTo(rx, ry);
      else ctx.lineTo(rx, ry);
    }
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#ffd700';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Inner Golden Plating
    ctx.fillStyle = '#3a200e';
    ctx.beginPath();
    for (let i = 0; i < sides; i++) {
      const angle = (i * 2 * Math.PI) / sides + Math.PI / 8;
      const rx = Math.cos(angle) * (e.radius * 0.7);
      const ry = Math.sin(angle) * (e.radius * 0.7);
      if (i === 0) ctx.moveTo(rx, ry);
      else ctx.lineTo(rx, ry);
    }
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#ffb454';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // 3. Rotating Dual Heavy Artillery Barrels
    const turretAngle = globalTime * 0.6;
    ctx.save();
    ctx.rotate(turretAngle);
    
    // Barrel 1 & 2
    ctx.fillStyle = '#180d07';
    ctx.fillRect(8, -12, e.radius * 0.85, 7);
    ctx.fillRect(8, 5, e.radius * 0.85, 7);

    // Barrel Gold Muzzle Emitters
    ctx.fillStyle = '#ffd700';
    ctx.fillRect(8 + e.radius * 0.65, -13, 8, 9);
    ctx.fillRect(8 + e.radius * 0.65, 4, 8, 9);

    // Energy Conduit Rails
    ctx.fillStyle = '#ff9d42';
    ctx.fillRect(10, -10, e.radius * 0.5, 3);
    ctx.fillRect(10, 7, e.radius * 0.5, 3);
    ctx.restore();

    // 4. Central Glowing Golden Reactor Core
    const grad = ctx.createRadialGradient(0, 0, 2, 0, 0, e.radius * 0.45);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.35, '#fff275');
    grad.addColorStop(0.7, '#ffd700');
    grad.addColorStop(1, '#ff7728');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, e.radius * 0.4 + pulse * 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.stroke();

    // 5. Overhead Golden Objective Badge & Health/Shield Bars
    const barW = e.radius * 2.2;
    const barY = -e.radius - 22;

    // Shield Bar (if any)
    if (e.shieldHp !== undefined && e.maxShieldHp !== undefined && e.shieldHp > 0) {
      ctx.fillStyle = 'rgba(0,0,0,0.7)';
      ctx.fillRect(-barW / 2, barY - 6, barW, 4);
      ctx.fillStyle = '#5ce1e6';
      ctx.fillRect(-barW / 2, barY - 6, barW * (e.shieldHp / e.maxShieldHp), 4);
    }

    // Health Bar
    ctx.fillStyle = 'rgba(0,0,0,0.8)';
    ctx.fillRect(-barW / 2, barY, barW, 6);
    ctx.fillStyle = '#ffd700';
    ctx.fillRect(-barW / 2, barY, barW * (e.hp / e.maxHp), 6);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1;
    ctx.strokeRect(-barW / 2, barY, barW, 6);

    // Text Label: "OBJETIVO: CAÑÓN MARCIANO"
    ctx.fillStyle = '#ffd700';
    ctx.font = 'bold 10px monospace';
    ctx.textAlign = 'center';
    ctx.shadowColor = '#000000';
    ctx.shadowBlur = 4;
    ctx.fillText('🎯 CAÑÓN MARCIANO', 0, barY - 10);
    ctx.shadowBlur = 0;
  } else if (e.type === 'drone') {
    // Floating hovering drone with glowing thrusters
    const hoverY = Math.sin(globalTime * 6) * 3;
    ctx.translate(0, hoverY);

    // Drone Body
    ctx.beginPath();
    ctx.arc(0, 0, e.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ff4757';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Thruster glow
    ctx.fillStyle = '#5ce1e6';
    ctx.beginPath();
    ctx.arc(0, e.radius * 0.6, 3 + Math.sin(globalTime * 15) * 1.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (e.type === 'boss_behemoth') {
    // --- COLOSSAL CYBER-BEHEMOTH MK-X (CRÁTER CENTRAL BOSS) ---
    const bob = isMoving ? Math.sin(walkCycle * 0.4) * 2.5 : Math.sin(globalTime * 2.5) * 1.5;
    const pulse = 1 + Math.sin(globalTime * 4) * 0.12;

    // 1. Pulsing Crimson Hazard Radar Halo & Targeting Crosshair on ground
    ctx.save();
    ctx.fillStyle = 'rgba(255, 45, 85, 0.22)';
    ctx.beginPath();
    ctx.arc(0, 0, (e.radius + 22) * pulse, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(255, 45, 85, 0.75)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, (e.radius + 12) * pulse, 0, Math.PI * 2);
    ctx.stroke();

    // Rotating Laser Crosshair Rings
    ctx.save();
    ctx.rotate(globalTime * 0.8);
    ctx.strokeStyle = '#ff2d55';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([12, 10]);
    ctx.beginPath();
    ctx.arc(0, 0, e.radius + 32, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // 4 Corner Target Brackets
    for (let b = 0; b < 4; b++) {
      ctx.save();
      ctx.rotate((b * Math.PI) / 2);
      ctx.strokeStyle = '#ffd700';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(e.radius + 26, -10);
      ctx.lineTo(e.radius + 26, 10);
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
    ctx.restore();

    ctx.translate(0, bob);

    // 2. Heavy Dual Track Assemblies (Front & Back treads)
    ctx.fillStyle = '#0f0805';
    ctx.fillRect(-e.radius - 8, -e.radius * 0.9, 14, e.radius * 1.8);
    ctx.fillRect(e.radius - 6, -e.radius * 0.9, 14, e.radius * 1.8);

    // Tread segment plates
    ctx.strokeStyle = '#2e140c';
    ctx.lineWidth = 1.5;
    for (let step = -e.radius * 0.8; step < e.radius * 0.8; step += 14) {
      ctx.beginPath();
      ctx.moveTo(-e.radius - 8, step);
      ctx.lineTo(-e.radius + 6, step);
      ctx.moveTo(e.radius - 6, step);
      ctx.lineTo(e.radius + 8, step);
      ctx.stroke();
    }

    // 3. Heavy Armored Titan Hull (Crimson, Black & Gold Trim)
    ctx.fillStyle = '#260a0d';
    ctx.beginPath();
    ctx.roundRect(-e.radius * 0.85, -e.radius * 0.85, e.radius * 1.7, e.radius * 1.7, 8);
    ctx.fill();
    ctx.strokeStyle = '#ff2d55';
    ctx.lineWidth = 3.5;
    ctx.stroke();

    // Secondary Reinforced Armor Plates
    ctx.fillStyle = '#401117';
    ctx.beginPath();
    ctx.roundRect(-e.radius * 0.65, -e.radius * 0.65, e.radius * 1.3, e.radius * 1.3, 6);
    ctx.fill();
    ctx.strokeStyle = '#ffd700';
    ctx.lineWidth = 2;
    ctx.stroke();

    // 4. Dual Siege Heavy Cannons
    ctx.fillStyle = '#140707';
    ctx.fillRect(-18, -e.radius - 14, 10, 24);
    ctx.fillRect(8, -e.radius - 14, 10, 24);
    ctx.fillStyle = '#ff2d55';
    ctx.fillRect(-16, -e.radius - 16, 6, 4);
    ctx.fillRect(10, -e.radius - 16, 6, 4);

    // 5. Glowing Central Overcharged Dark Matter Reactor Core
    const bossCoreGrad = ctx.createRadialGradient(0, 0, 2, 0, 0, e.radius * 0.42);
    bossCoreGrad.addColorStop(0, '#ffffff');
    bossCoreGrad.addColorStop(0.3, '#ff7675');
    bossCoreGrad.addColorStop(0.7, '#ff2d55');
    bossCoreGrad.addColorStop(1, '#2c0408');
    ctx.fillStyle = bossCoreGrad;
    ctx.beginPath();
    ctx.arc(0, 0, e.radius * 0.4 * pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.stroke();

    // 6. OVERHEAD BOSS TARGET MARKER & EXTENDED HEALTH/SHIELD BARS
    const barW = e.radius * 2.8;
    const barY = -e.radius - 28;

    // A. Priority Target Arrow Indicator (🔻 Bobbing)
    const arrowBob = Math.sin(globalTime * 7) * 4;
    ctx.save();
    ctx.font = 'bold 16px sans-serif';
    ctx.fillStyle = '#ff2d55';
    ctx.textAlign = 'center';
    ctx.shadowColor = '#000000';
    ctx.shadowBlur = 6;
    ctx.fillText('▼', 0, barY - 26 + arrowBob);
    ctx.restore();

    // B. Boss Tag: "⚠️ OBJETIVO: CIBER-BEHEMOTH MK-X [JEFE]"
    ctx.save();
    ctx.fillStyle = '#ff2d55';
    ctx.font = "bold 11px 'Space Grotesk', monospace";
    ctx.textAlign = 'center';
    ctx.shadowColor = '#000000';
    ctx.shadowBlur = 6;
    ctx.fillText('⚠️ JEFE: CIBER-BEHEMOTH MK-X', 0, barY - 14);
    ctx.restore();

    // C. Shield Bar (Cyan, if shield is active)
    if (e.shieldHp !== undefined && e.maxShieldHp !== undefined && e.shieldHp > 0) {
      const shieldRatio = Math.max(0, Math.min(1, e.shieldHp / e.maxShieldHp));
      ctx.fillStyle = 'rgba(10, 6, 4, 0.85)';
      ctx.fillRect(-barW / 2, barY - 7, barW, 5);
      ctx.fillStyle = '#5ce1e6';
      ctx.fillRect(-barW / 2, barY - 7, barW * shieldRatio, 5);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1;
      ctx.strokeRect(-barW / 2, barY - 7, barW, 5);
    }

    // D. Massive Crimson Boss Health Bar
    const hpRatio = Math.max(0, Math.min(1, e.hp / e.maxHp));
    ctx.fillStyle = 'rgba(10, 6, 4, 0.9)';
    ctx.fillRect(-barW / 2, barY, barW, 8);
    const hpGrad = ctx.createLinearGradient(-barW / 2, 0, barW / 2, 0);
    hpGrad.addColorStop(0, '#ff4757');
    hpGrad.addColorStop(1, '#ff2d55');
    ctx.fillStyle = hpGrad;
    ctx.fillRect(-barW / 2, barY, barW * hpRatio, 8);
    ctx.strokeStyle = '#ffd700';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(-barW / 2, barY, barW, 8);

    // E. Exact HP Readout on Health Bar
    ctx.save();
    ctx.font = 'bold 9px monospace';
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.shadowColor = '#000000';
    ctx.shadowBlur = 3;
    ctx.fillText(`${Math.round(e.hp)} / ${e.maxHp} HP (${Math.round(hpRatio * 100)}%)`, 0, barY + 7);
    ctx.restore();
  } else if (e.type === 'tank') {
    // Heavy armored tank with treads / armored plates
    const bob = isMoving ? Math.sin(walkCycle * 0.5) * 1.5 : 0;
    ctx.translate(0, bob);

    // Tread Left & Right
    ctx.fillStyle = '#1c1511';
    ctx.fillRect(-e.radius - 3, -e.radius * 0.8, 6, e.radius * 1.6);
    ctx.fillRect(e.radius - 3, -e.radius * 0.8, 6, e.radius * 1.6);

    // Main Heavy Hull
    ctx.beginPath();
    ctx.roundRect(-e.radius * 0.8, -e.radius * 0.8, e.radius * 1.6, e.radius * 1.6, 4);
    ctx.fill();
    ctx.strokeStyle = '#ffd700';
    ctx.lineWidth = 2;
    ctx.stroke();
  } else {
    // Standard Biped Soldier / Infiltrator with walking legs
    const bob = isMoving ? Math.abs(Math.sin(walkCycle)) * 2 : 0;
    const tilt = isMoving ? Math.sin(walkCycle) * 0.1 : 0;

    // Legs
    if (isMoving) {
      const leg1 = Math.sin(walkCycle) * 4;
      const leg2 = Math.sin(walkCycle + Math.PI) * 4;
      ctx.fillStyle = '#140c06';
      ctx.fillRect(-5, e.radius * 0.4 + leg1, 3, 5);
      ctx.fillRect(2, e.radius * 0.4 + leg2, 3, 5);
    }

    ctx.translate(0, -bob);
    ctx.rotate(tilt);

    ctx.beginPath();
    ctx.arc(0, 0, e.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#1e1414';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Red eye sensor
    ctx.fillStyle = '#ff4757';
    ctx.beginPath();
    ctx.arc(Math.cos(moveAngle) * 3, Math.sin(moveAngle) * 3, 3, 0, Math.PI * 2);
    ctx.fill();
  }

  // Rooted Status Effect
  if (e.isRooted) {
    ctx.strokeStyle = '#2ed573';
    ctx.lineWidth = 3;
    ctx.strokeRect(-e.radius - 4, -e.radius - 4, e.radius * 2 + 8, e.radius * 2 + 8);
  }

  // Drone Marked
  if (e.isMarkedByDrone) {
    ctx.strokeStyle = '#e056fd';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, e.radius + 4, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Health Bar for tougher units (generator and boss have their own dedicated health displays)
  if (e.maxHp > 30 && e.type !== 'generator' && e.type !== 'boss_behemoth') {
    const barW = e.radius * 2 + 10;
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.fillRect(-barW / 2, -e.radius - 10, barW, 4);
    ctx.fillStyle = '#ff4757';
    ctx.fillRect(-barW / 2, -e.radius - 10, barW * (e.hp / e.maxHp), 4);
  }

  ctx.restore();
}
