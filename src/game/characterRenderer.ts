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

  // Determine facing direction
  const isFacingLeft = Math.cos(aimAngle) < 0;
  const flip = isFacingLeft ? -1 : 1;

  // The Escapists step/bob animation (natural 4-frame stepped pixel walk cadence)
  const stepPhase = isMoving ? Math.floor(walkCycle % 4) : 0;
  const bobY = isMoving ? (stepPhase % 2 === 1 ? -1 : 0) : Math.round(Math.sin(globalTime * 2.5) * 0.6);

  // 1. Solid Retro Pixel Drop Shadow (The Escapists flat oval under feet)
  ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
  ctx.beginPath();
  ctx.ellipse(x, y + 15, 12, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Leader Aura Ring (Pixelated dashed ring on ground)
  if (isLeader) {
    ctx.strokeStyle = '#ffd700';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(x, y + 15, 15, 6, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Leader Chevron / Arrow above head
    ctx.fillStyle = '#ffd700';
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 1.5;
    const arrowY = y - 36 + Math.sin(globalTime * 4) * 2;
    ctx.beginPath();
    ctx.moveTo(x, arrowY + 7);
    ctx.lineTo(x - 6, arrowY);
    ctx.lineTo(x - 2, arrowY);
    ctx.lineTo(x - 2, arrowY - 6);
    ctx.lineTo(x + 2, arrowY - 6);
    ctx.lineTo(x + 2, arrowY);
    ctx.lineTo(x + 6, arrowY);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Base positioning for humanoid character (Athletic tactical pixel proportions)
  // Disable antialiasing smoothing for crisp pixel edges
  ctx.imageSmoothingEnabled = false;

  ctx.save();
  ctx.translate(Math.round(x), Math.round(y + bobY));
  ctx.scale(1.25, 1.25);

  // --- 2. LEGS & BOOTS (Natural, athletic tactical stride) ---
  let leftLegY = 5;
  let rightLegY = 5;
  let leftLegX = -4;
  let rightLegX = 1;

  if (isMoving) {
    if (stepPhase === 0) {
      leftLegY = 3; // left forward
      rightLegY = 6; // right back
    } else if (stepPhase === 1) {
      leftLegY = 5; // passing
      rightLegY = 5;
    } else if (stepPhase === 2) {
      leftLegY = 6; // left back
      rightLegY = 3; // right forward
    } else {
      leftLegY = 5; // passing
      rightLegY = 5;
    }
  }

  // Boot / Trousers Colors
  const pantsColor = charDef.faction === 'native' ? '#1b4332' : '#23272e';
  const bootsColor = '#0f1115';
  const pantsHighlight = charDef.accentColor;

  // Draw Left Leg (3x8 pixel block)
  ctx.fillStyle = '#000000'; // Dark outline
  ctx.fillRect(leftLegX - 1, leftLegY - 1, 5, 9);
  ctx.fillStyle = pantsColor;
  ctx.fillRect(leftLegX, leftLegY, 3, 5);
  ctx.fillStyle = pantsHighlight;
  ctx.fillRect(leftLegX, leftLegY + 1, 1, 2);
  ctx.fillStyle = bootsColor;
  ctx.fillRect(leftLegX, leftLegY + 5, 3, 2);

  // Draw Right Leg (3x8 pixel block)
  ctx.fillStyle = '#000000'; // Dark outline
  ctx.fillRect(rightLegX - 1, rightLegY - 1, 5, 9);
  ctx.fillStyle = pantsColor;
  ctx.fillRect(rightLegX, rightLegY, 3, 5);
  ctx.fillStyle = pantsHighlight;
  ctx.fillRect(rightLegX + 2, rightLegY + 1, 1, 2);
  ctx.fillStyle = bootsColor;
  ctx.fillRect(rightLegX, rightLegY + 5, 3, 2);

  // --- 3. TORSO / TACTICAL UNIFORM (Proportional 12x10 chest with broad shoulders) ---
  const torsoW = 12;
  const torsoH = 10;
  const torsoX = -6;
  const torsoY = -5;

  // Heavy Black Pixel Outline (Signature The Escapists border)
  ctx.fillStyle = '#000000';
  ctx.fillRect(torsoX - 1, torsoY - 1, torsoW + 2, torsoH + 2);

  // Uniform Primary Base Color
  ctx.fillStyle = charDef.avatarColor;
  ctx.fillRect(torsoX, torsoY, torsoW, torsoH);

  // Tactical Vest / Inmate Jumpsuit Detail
  if (charDef.faction === 'native') {
    // Tribal / Flora Bio-plating
    ctx.fillStyle = '#10ac84';
    ctx.fillRect(torsoX + 2, torsoY + 1, torsoW - 4, torsoH - 2);
    // Luminescent vine / crystal line down middle
    ctx.fillStyle = '#55efc4';
    ctx.fillRect(torsoX + 4, torsoY + 2, 4, torsoH - 4);
  } else {
    // Human Military Flak Vest / Inmate straps
    ctx.fillStyle = '#2c3440';
    ctx.fillRect(torsoX + 2, torsoY + 1, torsoW - 4, torsoH - 2);
    // Accent insignia stripes / rank badge
    ctx.fillStyle = charDef.accentColor;
    ctx.fillRect(torsoX + 3, torsoY + 2, 6, 2);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(torsoX + 4, torsoY + 5, 4, 2);
  }

  // Belt / Utility Buckle
  ctx.fillStyle = '#0f1115';
  ctx.fillRect(torsoX, torsoY + torsoH - 2, torsoW, 2);
  ctx.fillStyle = '#e0e0e0';
  ctx.fillRect(-1, torsoY + torsoH - 2, 2, 2);

  // --- 4. BACKPACK / OXYGEN TANK ---
  const packX = flip > 0 ? torsoX - 2 : torsoX + torsoW;
  ctx.fillStyle = '#000000';
  ctx.fillRect(packX - 1, torsoY + 1, 3, 7);
  ctx.fillStyle = charDef.accentColor;
  ctx.fillRect(packX, torsoY + 2, 2, 5);

  // --- 5. HEAD / FACE (Sleek 8x8 proportioned head, no bobblehead) ---
  const headW = 8;
  const headH = 8;
  const headX = -4;
  const headY = torsoY - headH; // -5 - 8 = -13

  // Head Dark Pixel Outline
  ctx.fillStyle = '#000000';
  ctx.fillRect(headX - 1, headY - 1, headW + 2, headH + 2);

  // Skin Tone (Human peach / Martian alien tones)
  let skinColor = '#ffcca4'; // classic light peach
  let eyeColor = '#1a1a1a';
  if (charDef.id === 'scott') skinColor = '#ffc09f';
  if (charDef.id === 'valeria') skinColor = '#fed7c3';
  if (charDef.id === 'echo7') skinColor = '#a8b5c4'; // metallic cyborg skin
  if (charDef.id === 'kaelen') skinColor = '#7bc676'; // martian forest green
  if (charDef.id === 'nari') skinColor = '#68d8d6'; // ethereal cyan martian

  ctx.fillStyle = skinColor;
  ctx.fillRect(headX, headY, headW, headH);

  // --- HAIR / HELMET / HOOD ---
  if (charDef.id === 'scott') {
    // Tactical Cap & Brown Military Crew Cut
    ctx.fillStyle = '#2c3440'; // Cap
    ctx.fillRect(headX, headY, headW, 3);
    ctx.fillStyle = '#ff9d42'; // Cap badge
    ctx.fillRect(headX + (flip > 0 ? 4 : 1), headY, 2, 2);
    // Cap Visor sticking out in facing direction
    ctx.fillStyle = '#1c222b';
    ctx.fillRect(flip > 0 ? headX + headW : headX - 2, headY + 2, 2, 1);
    // Sideburns
    ctx.fillStyle = '#4a2c11';
    ctx.fillRect(flip > 0 ? headX : headX + headW - 1, headY + 3, 1, 3);
  } else if (charDef.id === 'valeria') {
    // Exo-Paladin Armored Helmet with glowing cyan visor slit
    ctx.fillStyle = '#374151';
    ctx.fillRect(headX, headY, headW, 4);
    // Visor slit
    ctx.fillStyle = '#5ce1e6';
    ctx.fillRect(headX + (flip > 0 ? 2 : 1), headY + 3, headW - 3, 2);
  } else if (charDef.id === 'echo7') {
    // Cyborg Headgear / Cybernetic Monocle
    ctx.fillStyle = '#1f2937';
    ctx.fillRect(headX, headY, headW, 3);
    // Glowing magenta cybernetic ocular eye
    ctx.fillStyle = '#e056fd';
    ctx.fillRect(flip > 0 ? headX + 4 : headX + 2, headY + 3, 2, 2);
  } else if (charDef.id === 'kaelen') {
    // Wild Bramble Thorns / Leafy Native Hair
    ctx.fillStyle = '#1e3f20';
    ctx.fillRect(headX, headY, headW, 4);
    // Hanging thorn fringe
    ctx.fillStyle = '#2ed573';
    ctx.fillRect(headX + 1, headY + 3, 2, 2);
    ctx.fillRect(headX + 5, headY + 3, 2, 2);
  } else if (charDef.id === 'nari') {
    // Luminous Crystal Headband & Silken Native Hair
    ctx.fillStyle = '#0f4c5c';
    ctx.fillRect(headX, headY, headW, 4);
    // Bioluminescent crystal tiara
    ctx.fillStyle = '#48dbfb';
    ctx.fillRect(headX + 2, headY + 1, headW - 4, 1);
  }

  // --- RETRO EYES (Subtle, expressive pixel eyes) ---
  if (charDef.id !== 'valeria') { // Valeria has full visor
    const eyeX = flip > 0 ? headX + 4 : headX + 2;
    const eyeY = headY + 4;

    // Pupil
    ctx.fillStyle = eyeColor;
    ctx.fillRect(eyeX, eyeY, 1, 2);

    // White eye shine
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(eyeX, eyeY, 1, 1);
  }

  // --- 6. ARMS AND WEAPON (Swinging arms & sleek pixel guns) ---
  ctx.restore(); // Restore to character center (x, y)

  ctx.save();
  ctx.translate(Math.round(x), Math.round(y + bobY - 1));

  // Recoil kickback on weapon
  const recoilDist = recoil * 4;
  const recoilX = -Math.cos(aimAngle) * recoilDist;
  const recoilY = -Math.sin(aimAngle) * recoilDist;
  ctx.translate(recoilX, recoilY);

  ctx.rotate(aimAngle);

  // Left Arm (Back arm holding barrel/stock)
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, -4, 5, 3);
  ctx.fillStyle = charDef.avatarColor;
  ctx.fillRect(1, -3, 3, 2);

  // Weapon Sprite (Pixelated weapon)
  const isSniper = charDef.role === 'Explorador';
  const isHeavy = charDef.role === 'Tanque';
  const gunLen = isSniper ? 18 : (isHeavy ? 13 : 11);
  const gunH = isHeavy ? 5 : 4;

  // Gun Black Outline
  ctx.fillStyle = '#000000';
  ctx.fillRect(3, -gunH / 2 - 1, gunLen + 2, gunH + 2);

  // Gun Base Metal
  ctx.fillStyle = '#2d3436';
  ctx.fillRect(4, -gunH / 2, gunLen, gunH);

  // Gun Accent Core / Energy Slit
  ctx.fillStyle = charDef.accentColor;
  ctx.fillRect(6, -gunH / 2 + 1, Math.round(gunLen * 0.45), gunH - 2);

  // Gun Muzzle / Barrel
  ctx.fillStyle = '#636e72';
  ctx.fillRect(4 + gunLen - 2, -gunH / 2, 2, gunH);

  // Right Arm (Front hand gripping trigger)
  ctx.fillStyle = '#000000';
  ctx.fillRect(2, 1, 4, 3);
  ctx.fillStyle = skinColor;
  ctx.fillRect(3, 1, 2, 2);

  // Muzzle flash on recoil
  if (recoil > 0.4) {
    ctx.fillStyle = '#ffd700';
    ctx.fillRect(4 + gunLen + 1, -3, 4, 5);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(4 + gunLen + 2, -2, 2, 3);
  }

  ctx.restore();

  // --- 7. RETRO HEALTH BAR & NAME TAG ---
  if (showHealthBar && currentHp < maxHp) {
    const barW = isLeader ? 34 : 26;
    const barH = 4;
    const barX = Math.round(x - barW / 2);
    const barY = Math.round(y - 34);
    const hpRatio = Math.max(0, Math.min(1, currentHp / maxHp));

    // Dark chunky border
    ctx.fillStyle = '#000000';
    ctx.fillRect(barX - 1, barY - 1, barW + 2, barH + 2);

    // Red damage background
    ctx.fillStyle = '#c0392b';
    ctx.fillRect(barX, barY, barW, barH);

    // Green / Team health fill
    ctx.fillStyle = hpRatio > 0.3 ? (isLeader ? '#2ecc71' : charDef.accentColor) : '#e74c3c';
    ctx.fillRect(barX, barY, Math.round(barW * hpRatio), barH);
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
  _perspective3D: boolean = true
) {
  ctx.save();
  ctx.translate(e.x, e.y);

  // Crisp pixel rendering without antialiasing
  ctx.imageSmoothingEnabled = false;

  if (e.flashTimer > 0) {
    ctx.fillStyle = '#ffffff';
  } else {
    ctx.fillStyle = e.color;
  }

  const speed = Math.hypot(e.vx, e.vy);
  const isMoving = speed > 5;
  const walkCycle = globalTime * 6;
  const moveAngle = Math.atan2(e.vy, e.vx);
  const isFacingLeft = Math.cos(moveAngle) < -0.1;

  // Solid Retro Flat Shadow (The Escapists style)
  ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
  ctx.beginPath();
  ctx.ellipse(0, Math.round(e.radius * 0.65), Math.round(e.radius * 0.95), Math.round(e.radius * 0.4), 0, 0, Math.PI * 2);
  ctx.fill();

  if (e.type === 'generator') {
    // --- Massive Martian Plasma Cannon / Biomechanical Generator (The Escapists Fortified Radar Cannon) ---
    const pulse = Math.sin(globalTime * 4);
    const pulseRing = Math.floor((globalTime * 25) % (e.radius * 1.5));

    // 1. Orthogonal Ground Hazard Grid Zone
    ctx.strokeStyle = 'rgba(255, 215, 0, 0.4)';
    ctx.lineWidth = 2;
    ctx.strokeRect(-e.radius - pulseRing, -e.radius - pulseRing, (e.radius + pulseRing) * 2, (e.radius + pulseRing) * 2);

    ctx.fillStyle = 'rgba(255, 215, 0, 0.1)';
    ctx.fillRect(-e.radius * 1.2, -e.radius * 1.2, e.radius * 2.4, e.radius * 2.4);

    // Hazard Stripes on base perimeter
    ctx.strokeStyle = '#ffd700';
    ctx.lineWidth = 2;
    ctx.strokeRect(-e.radius * 1.2, -e.radius * 1.2, e.radius * 2.4, e.radius * 2.4);

    // 2. Heavy 2.5D Octagonal Base Bunker (Pixel art blocks)
    const baseW = Math.round(e.radius * 1.8);
    const baseH = Math.round(e.radius * 1.6);
    // Base Shadow / Outline
    ctx.fillStyle = '#0f0704';
    ctx.fillRect(-baseW / 2 - 2, -baseH / 2 - 2, baseW + 4, baseH + 4);

    // Base Wall
    ctx.fillStyle = '#2d140b';
    ctx.fillRect(-baseW / 2, -baseH / 2, baseW, baseH);

    // Top Platform plate
    ctx.fillStyle = '#4a1e10';
    ctx.fillRect(-baseW / 2 + 4, -baseH / 2 + 4, baseW - 8, baseH - 8);

    // 3. Rotating Twin Heavy Cannon Turret (Pixelated)
    ctx.save();
    ctx.rotate(globalTime * 0.6);

    // Cannon Barrels (Square pixel block barrels)
    ctx.fillStyle = '#170a06'; // Barrel Outline
    ctx.fillRect(4, -15, e.radius * 0.9 + 2, 10);
    ctx.fillRect(4, 5, e.radius * 0.9 + 2, 10);

    ctx.fillStyle = '#632514'; // Metal barrel body
    ctx.fillRect(5, -14, e.radius * 0.9, 8);
    ctx.fillRect(5, 6, e.radius * 0.9, 8);

    // Gold Muzzle Tips
    ctx.fillStyle = '#ffd700';
    ctx.fillRect(e.radius * 0.75, -14, 8, 8);
    ctx.fillRect(e.radius * 0.75, 6, 8, 8);

    // Turret Center Box
    ctx.fillStyle = '#140804';
    ctx.fillRect(-18, -18, 36, 36);
    ctx.fillStyle = '#87321a';
    ctx.fillRect(-16, -16, 32, 32);

    ctx.restore();

    // 4. Central Glowing Golden Reactor Core (Pixel block style)
    const coreR = Math.round(e.radius * 0.35);
    ctx.fillStyle = '#000000';
    ctx.fillRect(-coreR - 2, -coreR - 2, coreR * 2 + 4, coreR * 2 + 4);

    ctx.fillStyle = pulse > 0 ? '#ffd700' : '#ff9d42';
    ctx.fillRect(-coreR, -coreR, coreR * 2, coreR * 2);

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-Math.floor(coreR / 2), -Math.floor(coreR / 2), coreR, coreR);

    // 5. Overhead Golden Objective Badge & Health/Shield Bars
    const barW = e.radius * 2.2;
    const barY = -e.radius - 22;

    // Shield Bar (if any)
    if (e.shieldHp !== undefined && e.maxShieldHp !== undefined && e.shieldHp > 0) {
      ctx.fillStyle = '#000000';
      ctx.fillRect(-barW / 2 - 1, barY - 7, barW + 2, 6);
      ctx.fillStyle = '#0984e3';
      ctx.fillRect(-barW / 2, barY - 6, barW, 4);
      ctx.fillStyle = '#5ce1e6';
      ctx.fillRect(-barW / 2, barY - 6, barW * (e.shieldHp / e.maxShieldHp), 4);
    }

    // Health Bar
    ctx.fillStyle = '#000000';
    ctx.fillRect(-barW / 2 - 1, barY - 1, barW + 2, 8);
    ctx.fillStyle = '#551f0e';
    ctx.fillRect(-barW / 2, barY, barW, 6);
    ctx.fillStyle = '#ffd700';
    ctx.fillRect(-barW / 2, barY, barW * (e.hp / e.maxHp), 6);

    // Text Label: "🎯 CAÑÓN MARCIANO"
    ctx.fillStyle = '#ffd700';
    ctx.font = 'bold 10px monospace';
    ctx.textAlign = 'center';
    ctx.shadowColor = '#000000';
    ctx.shadowBlur = 4;
    ctx.fillText('🎯 CAÑÓN MARCIANO', 0, barY - 10);
    ctx.shadowBlur = 0;
  } else if (e.type === 'drone') {
    // Floating Recon/Combat Hover Drone (The Escapists mechanical flying eye / patrol drone)
    const hoverY = Math.sin(globalTime * 6) * 3;
    ctx.translate(0, hoverY);

    // Square Drone Chassis (16x14 pixel box)
    const dw = 16;
    const dh = 14;

    // Drop shadow
    ctx.fillStyle = '#000000';
    ctx.fillRect(-dw / 2 - 1, -dh / 2 - 1, dw + 2, dh + 2);

    // Dark Metal Chassis
    ctx.fillStyle = '#2c3e50';
    ctx.fillRect(-dw / 2, -dh / 2, dw, dh);

    // Red cybernetic sensor visor across front
    ctx.fillStyle = '#000000';
    ctx.fillRect(-dw / 2 + 2, -2, dw - 4, 6);
    ctx.fillStyle = '#e74c3c';
    ctx.fillRect(-dw / 2 + 3, -1, dw - 6, 4);
    // Scanning LED blink
    const scanX = Math.round(Math.sin(globalTime * 8) * 3);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(scanX - 1, -1, 3, 4);

    // Side Rotor Blades / Wings (Pixelated)
    ctx.fillStyle = '#7f8c8d';
    ctx.fillRect(-dw / 2 - 6, -3, 6, 3);
    ctx.fillRect(dw / 2, -3, 6, 3);

    // Thruster Jet exhaust (Pixel fire)
    const flameH = 3 + Math.floor((globalTime * 15) % 3) * 2;
    ctx.fillStyle = '#3498db';
    ctx.fillRect(-3, dh / 2, 6, flameH);
    ctx.fillStyle = '#00ffff';
    ctx.fillRect(-1, dh / 2, 2, flameH - 2);
  } else if (e.type === 'soldier' || e.type === 'sniper') {
    // --- HUMANOID ENEMY (The Escapists style Warden / Martian Prison Guard) ---
    // Stepped walk cycle for soldiers with natural cadence
    const stepPhase = isMoving ? Math.floor(walkCycle % 4) : 0;
    const bobY = isMoving ? (stepPhase % 2 === 1 ? -1 : 0) : 0;

    ctx.save();
    ctx.translate(0, bobY);
    ctx.scale(1.15, 1.15);

    // Face direction
    if (isFacingLeft) {
      ctx.scale(-1, 1);
    }

    const isSniper = e.type === 'sniper';
    const armorDark = isSniper ? '#1a0c1a' : '#230b0b'; // Outline / dark shadow
    const armorMain = isSniper ? '#6b1d52' : '#8e1717'; // Main tunic / uniform
    const visorColor = isSniper ? '#e056fd' : '#ff4757'; // Glowing eye slit

    // 1. Legs & Boots (Stepped pixel walk cycle)
    let leftLegY = 5;
    let rightLegY = 5;
    let leftLegX = -4;
    let rightLegX = 1;

    if (isMoving) {
      if (stepPhase === 0) {
        leftLegY = 3;
        rightLegY = 6;
      } else if (stepPhase === 1) {
        leftLegY = 5;
        rightLegY = 5;
      } else if (stepPhase === 2) {
        leftLegY = 6;
        rightLegY = 3;
      } else {
        leftLegY = 5;
        rightLegY = 5;
      }
    }

    // Left Boot
    ctx.fillStyle = '#000000';
    ctx.fillRect(leftLegX - 1, leftLegY - 1, 5, 9);
    ctx.fillStyle = '#3d1212';
    ctx.fillRect(leftLegX, leftLegY, 3, 5);
    ctx.fillStyle = '#170606';
    ctx.fillRect(leftLegX, leftLegY + 5, 4, 2); // Boot sole

    // Right Boot
    ctx.fillStyle = '#000000';
    ctx.fillRect(rightLegX - 1, rightLegY - 1, 5, 9);
    ctx.fillStyle = '#3d1212';
    ctx.fillRect(rightLegX, rightLegY, 3, 5);
    ctx.fillStyle = '#170606';
    ctx.fillRect(rightLegX, rightLegY + 5, 4, 2); // Boot sole

    // 2. Torso & Armor Vest (Proportional athletic chest)
    ctx.fillStyle = '#000000';
    ctx.fillRect(-6, -5, 12, 10);

    // Uniform body
    ctx.fillStyle = armorMain;
    ctx.fillRect(-5, -4, 10, 8);

    // Armor chestplate vest
    ctx.fillStyle = armorDark;
    ctx.fillRect(-4, -3, 8, 6);

    // Cross-strap / belt buckle
    ctx.fillStyle = '#000000';
    ctx.fillRect(-5, 2, 10, 2);
    ctx.fillStyle = '#ffd700';
    ctx.fillRect(-1, 2, 3, 2);

    // 3. Head & Combat Helmet (8x8 proportioned helmet, eliminating bobblehead)
    const eHeadW = 8;
    const eHeadH = 8;
    const eHeadX = -4;
    const eHeadY = -13;

    // Head outline
    ctx.fillStyle = '#000000';
    ctx.fillRect(eHeadX - 1, eHeadY - 1, eHeadW + 2, eHeadH + 2);

    // Combat Helmet (Covers top and back of head)
    ctx.fillStyle = armorDark;
    ctx.fillRect(eHeadX, eHeadY, eHeadW, eHeadH);

    // Helmet rim / crest
    ctx.fillStyle = armorMain;
    ctx.fillRect(eHeadX, eHeadY, eHeadW, 3);

    // Face plate (Dark Martian cyber-mask)
    ctx.fillStyle = '#1c1c1c';
    ctx.fillRect(eHeadX + 1, eHeadY + 3, eHeadW - 2, 4);

    // Glowing Single Cyber Eye / Visor Slit
    ctx.fillStyle = visorColor;
    ctx.fillRect(eHeadX + 3, eHeadY + 4, 3, 2);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(eHeadX + 4, eHeadY + 4, 1, 1); // Eye glint

    // 4. Weapon in Hand (Rifle or Sniper Beam Cannon)
    if (isSniper) {
      // Long barrel sniper rifle
      ctx.fillStyle = '#000000';
      ctx.fillRect(2, -4, 15, 4);
      ctx.fillStyle = '#2f3542';
      ctx.fillRect(3, -3, 13, 2);
      // Purple scope
      ctx.fillStyle = '#e056fd';
      ctx.fillRect(5, -6, 4, 2);
    } else {
      // Assault Blaster Carbine
      ctx.fillStyle = '#000000';
      ctx.fillRect(2, -3, 10, 5);
      ctx.fillStyle = '#333333';
      ctx.fillRect(3, -2, 8, 3);
      ctx.fillStyle = '#ff4757';
      ctx.fillRect(9, -2, 2, 3);
    }

    ctx.restore();
  } else if (e.type === 'tank') {
    // --- HEAVY CYBER-TANK (The Escapists Heavy Juggernaut Enforcer) ---
    // Massive blocky 2.5D mech suit
    const bob = isMoving ? Math.sin(walkCycle * 0.5) * 1.5 : 0;
    ctx.translate(0, bob);
    ctx.scale(1.3, 1.3);

    // Dual Heavy Tread / Foot Pounding Blocks
    ctx.fillStyle = '#000000';
    ctx.fillRect(-17, -13, 7, 26);
    ctx.fillRect(10, -13, 7, 26);

    ctx.fillStyle = '#2f3542';
    ctx.fillRect(-16, -12, 5, 24);
    ctx.fillRect(11, -12, 5, 24);

    // Tread lines
    ctx.fillStyle = '#000000';
    for (let s = -10; s <= 10; s += 5) {
      ctx.fillRect(-16, s, 5, 2);
      ctx.fillRect(11, s, 5, 2);
    }

    // Heavy Plated Torso Body
    ctx.fillStyle = '#000000';
    ctx.fillRect(-11, -15, 22, 28);

    ctx.fillStyle = '#7d1830';
    ctx.fillRect(-10, -14, 20, 26);

    // Heavy Golden/Steel Armor Brackets
    ctx.fillStyle = '#ffd700';
    ctx.fillRect(-8, -12, 16, 4);
    ctx.fillRect(-8, 6, 16, 4);

    // Red Juggernaut Center Eye Visor
    ctx.fillStyle = '#000000';
    ctx.fillRect(-6, -4, 12, 6);
    ctx.fillStyle = '#ff2d55';
    ctx.fillRect(-5, -3, 10, 4);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-1, -3, 3, 2);

    // Twin Micro Cannons
    ctx.fillStyle = '#000000';
    ctx.fillRect(-13, -18, 4, 8);
    ctx.fillRect(9, -18, 4, 8);
    ctx.fillStyle = '#ff4757';
    ctx.fillRect(-12, -19, 2, 2);
    ctx.fillRect(10, -19, 2, 2);
  } else if (e.type === 'boss_behemoth') {
    // --- COLOSSAL CYBER-BEHEMOTH MK-X (CRÁTER CENTRAL BOSS) ---
    // The Escapists High-Security Mega Warden Tank
    const bob = isMoving ? Math.sin(walkCycle * 0.4) * 2.5 : Math.sin(globalTime * 2.5) * 1.5;
    const pulse = 1 + Math.sin(globalTime * 4) * 0.12;

    // 1. Ground Hazard Alert Box (Pixelated square brackets)
    ctx.strokeStyle = 'rgba(255, 45, 85, 0.6)';
    ctx.lineWidth = 3;
    const boxSize = (e.radius + 14) * pulse;
    ctx.strokeRect(-boxSize, -boxSize, boxSize * 2, boxSize * 2);

    // Rotating pixel crosshairs
    ctx.save();
    ctx.rotate(globalTime * 0.8);
    ctx.strokeStyle = '#ff2d55';
    ctx.lineWidth = 2;
    ctx.strokeRect(-e.radius - 20, -e.radius - 20, (e.radius + 20) * 2, (e.radius + 20) * 2);
    ctx.restore();

    ctx.translate(0, bob);

    // 2. Colossal Heavy Dual Track Assemblies (Front & Back treads)
    const trackW = 16;
    const trackH = Math.round(e.radius * 2);

    // Left Treads
    ctx.fillStyle = '#000000';
    ctx.fillRect(-e.radius - trackW - 2, -trackH / 2 - 2, trackW + 4, trackH + 4);
    ctx.fillStyle = '#1e1e24';
    ctx.fillRect(-e.radius - trackW, -trackH / 2, trackW, trackH);

    // Right Treads
    ctx.fillStyle = '#000000';
    ctx.fillRect(e.radius - 2, -trackH / 2 - 2, trackW + 4, trackH + 4);
    ctx.fillStyle = '#1e1e24';
    ctx.fillRect(e.radius, -trackH / 2, trackW, trackH);

    // Tread Segment Grips
    ctx.fillStyle = '#000000';
    for (let step = -trackH / 2 + 4; step < trackH / 2; step += 12) {
      ctx.fillRect(-e.radius - trackW, step, trackW, 4);
      ctx.fillRect(e.radius, step, trackW, 4);
    }

    // 3. Colossal Armored Titan Citadel Chassis (Crimson, Black & Gold Trim)
    const hullW = Math.round(e.radius * 1.8);
    const hullH = Math.round(e.radius * 1.7);

    // Outer outline
    ctx.fillStyle = '#000000';
    ctx.fillRect(-hullW / 2 - 3, -hullH / 2 - 3, hullW + 6, hullH + 6);

    // Main Citadel Armor
    ctx.fillStyle = '#3d0a14';
    ctx.fillRect(-hullW / 2, -hullH / 2, hullW, hullH);

    // Reinforced Gold Armor Bevel Plates
    ctx.fillStyle = '#5c1020';
    ctx.fillRect(-hullW / 2 + 6, -hullH / 2 + 6, hullW - 12, hullH - 12);

    ctx.strokeStyle = '#ffd700';
    ctx.lineWidth = 3;
    ctx.strokeRect(-hullW / 2 + 6, -hullH / 2 + 6, hullW - 12, hullH - 12);

    // 4. Dual Mega Siege Cannons
    ctx.fillStyle = '#000000';
    ctx.fillRect(-22, -e.radius - 22, 14, 30);
    ctx.fillRect(8, -e.radius - 22, 14, 30);

    ctx.fillStyle = '#ff2d55';
    ctx.fillRect(-20, -e.radius - 26, 10, 6);
    ctx.fillRect(10, -e.radius - 26, 10, 6);

    // 5. Central Glowing Overcharged Dark Matter Core (Pixel diamond/square)
    const bCoreSize = Math.round(e.radius * 0.42);
    ctx.fillStyle = '#000000';
    ctx.fillRect(-bCoreSize - 2, -bCoreSize - 2, bCoreSize * 2 + 4, bCoreSize * 2 + 4);

    ctx.fillStyle = '#ff2d55';
    ctx.fillRect(-bCoreSize, -bCoreSize, bCoreSize * 2, bCoreSize * 2);

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-Math.floor(bCoreSize / 2), -Math.floor(bCoreSize / 2), bCoreSize, bCoreSize);

    // 6. OVERHEAD BOSS TARGET MARKER & HEALTH/SHIELD BARS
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

    // B. Boss Tag
    ctx.save();
    ctx.fillStyle = '#ff2d55';
    ctx.font = "bold 11px monospace";
    ctx.textAlign = 'center';
    ctx.shadowColor = '#000000';
    ctx.shadowBlur = 6;
    ctx.fillText('⚠️ JEFE: CIBER-BEHEMOTH MK-X', 0, barY - 14);
    ctx.restore();

    // C. Shield Bar (Cyan, if shield is active)
    if (e.shieldHp !== undefined && e.maxShieldHp !== undefined && e.shieldHp > 0) {
      const shieldRatio = Math.max(0, Math.min(1, e.shieldHp / e.maxShieldHp));
      ctx.fillStyle = '#000000';
      ctx.fillRect(-barW / 2 - 1, barY - 8, barW + 2, 7);
      ctx.fillStyle = '#5ce1e6';
      ctx.fillRect(-barW / 2, barY - 7, barW * shieldRatio, 5);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1;
      ctx.strokeRect(-barW / 2, barY - 7, barW, 5);
    }

    // D. Massive Crimson Boss Health Bar
    const hpRatio = Math.max(0, Math.min(1, e.hp / e.maxHp));
    ctx.fillStyle = '#000000';
    ctx.fillRect(-barW / 2 - 1, barY - 1, barW + 2, 10);
    ctx.fillStyle = '#400810';
    ctx.fillRect(-barW / 2, barY, barW, 8);
    ctx.fillStyle = '#ff2d55';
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
  }

  // Rooted Status Effect (The Escapists electric cage)
  if (e.isRooted) {
    ctx.strokeStyle = '#2ed573';
    ctx.lineWidth = 3;
    ctx.strokeRect(-e.radius - 4, -e.radius - 4, e.radius * 2 + 8, e.radius * 2 + 8);
  }

  // Drone Marked
  if (e.isMarkedByDrone) {
    ctx.strokeStyle = '#e056fd';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(-e.radius - 3, -e.radius - 3, e.radius * 2 + 6, e.radius * 2 + 6);
  }

  // Health Bar for tougher units (generator and boss have their own dedicated health displays)
  if (e.maxHp > 30 && e.type !== 'generator' && e.type !== 'boss_behemoth') {
    const barW = Math.round(e.radius * 2 + 10);
    ctx.fillStyle = '#000000';
    ctx.fillRect(-barW / 2 - 1, -e.radius - 11, barW + 2, 6);
    ctx.fillStyle = '#c0392b';
    ctx.fillRect(-barW / 2, -e.radius - 10, barW, 4);
    ctx.fillStyle = '#e74c3c';
    ctx.fillRect(-barW / 2, -e.radius - 10, Math.round(barW * (e.hp / e.maxHp)), 4);
  }

  ctx.restore();
}
