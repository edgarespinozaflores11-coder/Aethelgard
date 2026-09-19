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

  // Base positioning for humanoid character (The Escapists tactical pixel proportions)
  // Disable antialiasing smoothing for crisp pixel edges
  ctx.imageSmoothingEnabled = false;

  ctx.save();
  ctx.translate(Math.round(x), Math.round(y + bobY));
  ctx.scale(1.35, 1.35);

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

  // --- 3. TORSO / TACTICAL UNIFORM (Classic The Escapists 12x10 chest with collar & pocket) ---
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

  // The Escapists Collar / Undershirt V-Neck
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(torsoX + 4, torsoY, 4, 2);
  ctx.fillStyle = '#000000';
  ctx.fillRect(torsoX + 5, torsoY + 1, 2, 1);

  // The Escapists Inmate ID Patch / Guard Pocket
  ctx.fillStyle = '#111827';
  ctx.fillRect(torsoX + (flip > 0 ? 7 : 2), torsoY + 3, 3, 3);
  ctx.fillStyle = charDef.accentColor;
  ctx.fillRect(torsoX + (flip > 0 ? 8 : 3), torsoY + 2, 2, 1); // Gold/accent clip

  // Belt / Utility Buckle
  ctx.fillStyle = '#0f1115';
  ctx.fillRect(torsoX, torsoY + torsoH - 2, torsoW, 2);
  ctx.fillStyle = '#ffd700'; // Polished gold/brass buckle
  ctx.fillRect(-1, torsoY + torsoH - 2, 2, 2);

  // --- 4. BACKPACK / OXYGEN TANK ---
  const packX = flip > 0 ? torsoX - 2 : torsoX + torsoW;
  ctx.fillStyle = '#000000';
  ctx.fillRect(packX - 1, torsoY + 1, 3, 7);
  ctx.fillStyle = charDef.accentColor;
  ctx.fillRect(packX, torsoY + 2, 2, 5);

  // --- 5. HEAD / FACE (The Escapists 10x10 proportioned head with ears & expressive eyes) ---
  const headW = 10;
  const headH = 10;
  const headX = -5;
  const headY = torsoY - headH; // -5 - 10 = -15

  // Skin Tone (Human peach / Martian alien tones)
  let skinColor = '#ffcca4'; // classic light peach
  let shadowSkinColor = '#e09873'; // ear and nose shadow
  let eyeColor = '#1a1a1a';
  let eyebrowColor = '#2c1810';

  if (charDef.id === 'scott') {
    skinColor = '#ffc09f';
    shadowSkinColor = '#d98b68';
    eyeColor = '#24140e';
    eyebrowColor = '#3d2314';
  } else if (charDef.id === 'valeria') {
    skinColor = '#fed7c3';
    shadowSkinColor = '#d69e85';
    eyeColor = '#00cec9'; // Pierce cyan eyes
    eyebrowColor = '#1f2937';
  } else if (charDef.id === 'echo7') {
    skinColor = '#b8c5d6'; // metallic cyber skin
    shadowSkinColor = '#8a99ad';
    eyeColor = '#2d3436';
    eyebrowColor = '#111827';
  } else if (charDef.id === 'kaelen') {
    skinColor = '#7bc676'; // martian forest green
    shadowSkinColor = '#52964e';
    eyeColor = '#10ac84'; // emerald
    eyebrowColor = '#1b4332';
  } else if (charDef.id === 'nari') {
    skinColor = '#68d8d6'; // ethereal cyan martian
    shadowSkinColor = '#3da5a3';
    eyeColor = '#6c5ce7'; // luminous violet
    eyebrowColor = '#0f4c5c';
  }

  // Signature The Escapists Ears (1x3 px lobes extending on each side of the head)
  ctx.fillStyle = '#000000';
  ctx.fillRect(headX - 2, headY + 4, 2, 4); // Left ear outline
  ctx.fillRect(headX + headW, headY + 4, 2, 4); // Right ear outline
  ctx.fillStyle = shadowSkinColor;
  ctx.fillRect(headX - 1, headY + 4, 1, 3); // Left ear
  ctx.fillRect(headX + headW, headY + 4, 1, 3); // Right ear

  // Head Dark Pixel Outline
  ctx.fillStyle = '#000000';
  ctx.fillRect(headX - 1, headY - 1, headW + 2, headH + 2);

  // Face base skin fill
  ctx.fillStyle = skinColor;
  ctx.fillRect(headX, headY, headW, headH);

  // --- HAIR / HELMET / CAPS (Classic The Escapists style headwear) ---
  if (charDef.id === 'scott') {
    // Escapists Guard / Captain Peaked Cap
    ctx.fillStyle = '#1e272e'; // Cap Crown
    ctx.fillRect(headX, headY, headW, 4);
    ctx.fillStyle = '#2f3640'; // Cap Crown highlight
    ctx.fillRect(headX + 1, headY + 1, headW - 2, 2);

    // Gold Guard Badge / Star on Cap
    ctx.fillStyle = '#ffd700';
    ctx.fillRect(headX + (flip > 0 ? 5 : 3), headY + 1, 2, 2);

    // Cap Visor / Brim (protrudes in look direction)
    ctx.fillStyle = '#0f141a';
    ctx.fillRect(flip > 0 ? headX + 3 : headX - 1, headY + 3, headW - 2, 1);
    ctx.fillRect(flip > 0 ? headX + headW : headX - 2, headY + 3, 2, 1);

    // Brown Sideburns and crewcut bangs
    ctx.fillStyle = '#4a2c11';
    ctx.fillRect(headX, headY + 4, 1, 3);
    ctx.fillRect(headX + headW - 1, headY + 4, 1, 3);
  } else if (charDef.id === 'valeria') {
    // Exo-Paladin Armored Helmet (Open faceplate with heavy brow, cheek guards & cyan crest)
    ctx.fillStyle = '#374151'; // Armored helm crown
    ctx.fillRect(headX, headY, headW, 4);
    // Glowing cyan visor crest
    ctx.fillStyle = '#5ce1e6';
    ctx.fillRect(headX + 1, headY + 1, headW - 2, 2);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(headX + 3, headY + 1, 4, 1);

    // Cheek guards / temple armor
    ctx.fillStyle = '#1f2937';
    ctx.fillRect(headX, headY + 4, 1, 4);
    ctx.fillRect(headX + headW - 1, headY + 4, 1, 4);
    // Jaw Rebreather
    ctx.fillStyle = '#111827';
    ctx.fillRect(headX + 3, headY + headH - 2, 4, 2);
  } else if (charDef.id === 'echo7') {
    // Cyborg Inmate: Half-shaved hair, titanium cranial plate
    ctx.fillStyle = '#1f2937'; // Shaved hair top
    ctx.fillRect(headX, headY, headW, 3);

    // Titanium plate on side
    ctx.fillStyle = '#718093';
    ctx.fillRect(flip > 0 ? headX + 5 : headX, headY + 3, 5, 4);
    // Antenna / Comm on cyber ear
    ctx.fillStyle = '#000000';
    ctx.fillRect(flip > 0 ? headX + headW : headX - 2, headY + 1, 1, 4);
    ctx.fillStyle = '#ff4757'; // Red antenna LED
    ctx.fillRect(flip > 0 ? headX + headW : headX - 2, headY, 1, 1);
  } else if (charDef.id === 'kaelen') {
    // Wild Bramble Thorns / Leafy Messy Hair
    ctx.fillStyle = '#1e3f20';
    ctx.fillRect(headX, headY, headW, 4);
    // Hanging thorn bangs over forehead
    ctx.fillStyle = '#2ed573';
    ctx.fillRect(headX + 1, headY + 3, 2, 2);
    ctx.fillRect(headX + 4, headY + 2, 2, 2);
    ctx.fillRect(headX + 7, headY + 3, 2, 2);
    // Wild hair sides
    ctx.fillStyle = '#1e3f20';
    ctx.fillRect(headX, headY + 4, 1, 3);
    ctx.fillRect(headX + headW - 1, headY + 4, 1, 3);
  } else if (charDef.id === 'nari') {
    // Silken midnight blue flowing hair
    ctx.fillStyle = '#0c2461';
    ctx.fillRect(headX, headY, headW, 4);
    ctx.fillRect(headX, headY + 4, 1, 4);
    ctx.fillRect(headX + headW - 1, headY + 4, 1, 4);
    // Forehead Crystalline Tiara
    ctx.fillStyle = '#00d2d3';
    ctx.fillRect(headX + 2, headY + 1, headW - 4, 2);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(headX + 4, headY + 1, 2, 1); // Sparkling crystal gem
  }

  // --- THE ESCAPISTS AUTHENTIC EYES & FACIAL EXPRESSION ---
  // In The Escapists, characters have TWO distinct bold, expressive eyes (2x3 or 2x2 blocks)
  // Eye coordinates inside the 10x10 face:
  const eye1X = headX + 2; // Far eye
  const eye2X = headX + 6; // Near eye
  const eyeY = headY + 5;  // Vertical eye row

  // Eyebrows (Determined warrior angle)
  ctx.fillStyle = eyebrowColor;
  ctx.fillRect(eye1X, eyeY - 1, 2, 1);
  ctx.fillRect(eye2X, eyeY - 1, 2, 1);

  // Eye Tracking (Pupils shift based on aim angle)
  const lookDirX = Math.cos(aimAngle);
  const lookDirY = Math.sin(aimAngle);
  const pupilShiftX = flip > 0 ? (lookDirX > 0.3 ? 1 : 0) : (lookDirX < -0.3 ? 0 : 1);
  const pupilShiftY = lookDirY > 0.35 ? 1 : (lookDirY < -0.35 ? 0 : 0);

  if (charDef.id === 'echo7') {
    // Echo-7: Left eye is human, right eye is glowing magenta cyber-reticle
    // Eye 1 (Human Eye)
    ctx.fillStyle = '#ffffff'; // Sclera
    ctx.fillRect(eye1X, eyeY, 2, 3);
    ctx.fillStyle = eyeColor; // Pupil
    ctx.fillRect(eye1X + pupilShiftX, eyeY + pupilShiftY, 1, 2);
    ctx.fillStyle = '#ffffff'; // Glint
    ctx.fillRect(eye1X + pupilShiftX, eyeY + pupilShiftY, 1, 1);

    // Eye 2 (Cybernetic Optic Sensor)
    ctx.fillStyle = '#000000'; // Sensor bezel
    ctx.fillRect(eye2X - 1, eyeY - 1, 4, 4);
    ctx.fillStyle = '#e056fd'; // Glowing magenta sensor
    ctx.fillRect(eye2X, eyeY, 2, 2);
    ctx.fillStyle = '#ffffff'; // Optical core
    ctx.fillRect(eye2X + 1, eyeY, 1, 1);
  } else {
    // Standard heroes: Two full The Escapists eyes with sclera, iris & glint!
    // Eye 1 (Far eye)
    ctx.fillStyle = '#ffffff'; // Pure white sclera
    ctx.fillRect(eye1X, eyeY, 2, 3);
    ctx.fillStyle = eyeColor; // Dark pupil
    ctx.fillRect(eye1X + pupilShiftX, eyeY + pupilShiftY, 1, 2);
    ctx.fillStyle = '#ffffff'; // Catchlight sparkle
    ctx.fillRect(eye1X + pupilShiftX, eyeY + pupilShiftY, 1, 1);

    // Eye 2 (Near eye)
    ctx.fillStyle = '#ffffff'; // Pure white sclera
    ctx.fillRect(eye2X, eyeY, 2, 3);
    ctx.fillStyle = eyeColor; // Dark pupil
    ctx.fillRect(eye2X + pupilShiftX, eyeY + pupilShiftY, 1, 2);
    ctx.fillStyle = '#ffffff'; // Catchlight sparkle
    ctx.fillRect(eye2X + pupilShiftX, eyeY + pupilShiftY, 1, 1);
  }

  // Nose (Subtle central pixel in Escapists style)
  ctx.fillStyle = shadowSkinColor;
  ctx.fillRect(headX + 4, eyeY + 2, 2, 1);

  // Kaelen Tribal Cheek Markings (The Escapists Inmate/Tribal war paint)
  if (charDef.id === 'kaelen') {
    ctx.fillStyle = '#ff4757';
    ctx.fillRect(eye1X - 1, eyeY + 3, 2, 1);
    ctx.fillRect(eye2X + 1, eyeY + 3, 2, 1);
  }

  // Nari Bioluminescent Cheek Sparkles
  if (charDef.id === 'nari') {
    ctx.fillStyle = '#55efc4';
    ctx.fillRect(eye1X - 1, eyeY + 3, 1, 1);
    ctx.fillRect(eye2X + 2, eyeY + 3, 1, 1);
  }

  // Mouth (The Escapists expressive mouth line)
  if (charDef.id !== 'valeria') { // Valeria has jaw rebreather
    ctx.fillStyle = '#8b4513';
    ctx.fillRect(headX + 3, headY + 8, 3, 1);
  }

  // --- 6. ARMS AND WEAPON (Swinging arms, Escapists fists & pixel guns) ---
  ctx.restore(); // Restore to character center (x, y)

  ctx.save();
  ctx.translate(Math.round(x), Math.round(y + bobY - 1));

  // Recoil kickback on weapon
  const recoilDist = recoil * 4;
  const recoilX = -Math.cos(aimAngle) * recoilDist;
  const recoilY = -Math.sin(aimAngle) * recoilDist;
  ctx.translate(recoilX, recoilY);

  ctx.rotate(aimAngle);

  // Left Arm (Back arm with uniform sleeve and clenched fist)
  ctx.fillStyle = '#000000';
  ctx.fillRect(-1, -5, 6, 4); // Arm outline
  ctx.fillStyle = charDef.avatarColor; // Sleeve
  ctx.fillRect(0, -4, 4, 2);
  ctx.fillStyle = skinColor; // Fleshy fist holding barrel
  ctx.fillRect(3, -4, 2, 2);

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

  // Right Arm (Front hand with sleeve and fleshy Escapists fist gripping trigger)
  ctx.fillStyle = '#000000';
  ctx.fillRect(1, 0, 6, 4); // Outline
  ctx.fillStyle = charDef.avatarColor; // Sleeve
  ctx.fillRect(1, 1, 3, 2);
  ctx.fillStyle = skinColor; // Fleshy fist
  ctx.fillRect(3, 1, 3, 2);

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
    rotation?: number;
    fireTimer?: number;
    fireCooldown?: number;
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

  // Aiming angle towards target or movement:
  // e.rotation holds the exact direction towards the player / target entity
  const aimAngle = e.rotation !== undefined ? e.rotation : (isMoving ? Math.atan2(e.vy, e.vx) : 0);
  const isFacingLeft = Math.cos(aimAngle) < -0.01;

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

    // 3. Rotating Twin Heavy Cannon Turret (Pixelated, aimed at target)
    ctx.save();
    const cannonRot = e.rotation !== undefined ? e.rotation : globalTime * 0.6;
    ctx.rotate(cannonRot);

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

    // 3. Head & Combat Helmet (The Escapists 10x10 proportioned helmet with ears & dual tactical eyes)
    const eHeadW = 10;
    const eHeadH = 10;
    const eHeadX = -5;
    const eHeadY = -15;

    // Tactical Helmet Ear Cups / Radio Headset (The Escapists ears)
    ctx.fillStyle = '#000000';
    ctx.fillRect(eHeadX - 2, eHeadY + 4, 2, 4);
    ctx.fillRect(eHeadX + eHeadW, eHeadY + 4, 2, 4);
    ctx.fillStyle = armorDark;
    ctx.fillRect(eHeadX - 1, eHeadY + 4, 1, 3);
    ctx.fillRect(eHeadX + eHeadW, eHeadY + 4, 1, 3);

    // Radio Comm Antenna
    ctx.fillStyle = '#000000';
    ctx.fillRect(eHeadX - 2, eHeadY, 1, 5);
    ctx.fillStyle = visorColor;
    ctx.fillRect(eHeadX - 2, eHeadY - 1, 1, 1);

    // Head outline
    ctx.fillStyle = '#000000';
    ctx.fillRect(eHeadX - 1, eHeadY - 1, eHeadW + 2, eHeadH + 2);

    // Combat Helmet (Covers top and sides)
    ctx.fillStyle = armorDark;
    ctx.fillRect(eHeadX, eHeadY, eHeadW, eHeadH);

    // Helmet Front Brow / Visor Rim
    ctx.fillStyle = armorMain;
    ctx.fillRect(eHeadX, eHeadY, eHeadW, 4);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(eHeadX + 2, eHeadY + 1, 3, 1); // Helmet metallic glint

    // Face Plate / Rebreather
    ctx.fillStyle = '#111827';
    ctx.fillRect(eHeadX + 1, eHeadY + 4, eHeadW - 2, 5);

    // The Escapists Dual Glowing Tactical Eyes (2x2 pixel eyes with white centers)
    const eEye1X = eHeadX + 2;
    const eEye2X = eHeadX + 6;
    const eEyeY = eHeadY + 5;

    // Tactical eye tracking towards target
    const aimDirX = Math.cos(aimAngle);
    const aimDirY = Math.sin(aimAngle);
    const localForwardX = isFacingLeft ? -aimDirX : aimDirX;
    const pupilShiftX = localForwardX > 0.2 ? 1 : 0;
    const pupilShiftY = aimDirY > 0.35 ? 1 : (aimDirY < -0.35 ? -1 : 0);

    // Eye 1
    ctx.fillStyle = visorColor;
    ctx.fillRect(eEye1X, eEyeY, 2, 2);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(eEye1X + pupilShiftX, eEyeY + pupilShiftY, 1, 1);

    // Eye 2
    ctx.fillStyle = visorColor;
    ctx.fillRect(eEye2X, eEyeY, 2, 2);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(eEye2X + pupilShiftX, eEyeY + pupilShiftY, 1, 1);

    // Jaw / Chinstrap
    ctx.fillStyle = '#000000';
    ctx.fillRect(eHeadX + 2, eHeadY + eHeadH - 1, eHeadW - 4, 1);

    // 4. Weapon in Hand (Dynamically oriented towards target, in hands)
    const localAimAngle = Math.atan2(aimDirY, localForwardX);
    const clampedAim = Math.max(-Math.PI * 0.45, Math.min(Math.PI * 0.45, localAimAngle));

    ctx.save();
    ctx.translate(1, -1); // Shoulder / weapon mount pivot
    ctx.rotate(clampedAim);

    if (isSniper) {
      // Long barrel sniper rifle
      ctx.fillStyle = '#000000';
      ctx.fillRect(0, -3, 17, 4);
      ctx.fillStyle = '#2f3542';
      ctx.fillRect(1, -2, 15, 2);
      // Purple scope
      ctx.fillStyle = '#e056fd';
      ctx.fillRect(4, -5, 4, 2);
      // Gloved hands gripping rifle
      ctx.fillStyle = '#1e272e';
      ctx.fillRect(0, -1, 3, 3);
      ctx.fillRect(4, 0, 3, 2);
      // Laser diode tip
      ctx.fillStyle = '#e056fd';
      ctx.fillRect(16, -2, 2, 2);
    } else {
      // Assault Blaster Carbine
      ctx.fillStyle = '#000000';
      ctx.fillRect(0, -2, 11, 5);
      ctx.fillStyle = '#333333';
      ctx.fillRect(1, -1, 9, 3);
      ctx.fillStyle = '#ff4757';
      ctx.fillRect(7, -1, 2, 3);
      // Gloved hands gripping carbine
      ctx.fillStyle = '#1e272e';
      ctx.fillRect(0, 0, 3, 3);
      ctx.fillRect(4, 1, 3, 2);
    }

    // Muzzle flash when firing (fireTimer close to fireCooldown)
    if (e.fireTimer !== undefined && e.fireCooldown !== undefined && e.fireTimer > e.fireCooldown - 120) {
      const flashX = isSniper ? 18 : 12;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(flashX, -2, 3, 3);
      ctx.fillStyle = isSniper ? '#e056fd' : '#ff4757';
      ctx.fillRect(flashX + 1, -3, 3, 5);
    }

    ctx.restore();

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
