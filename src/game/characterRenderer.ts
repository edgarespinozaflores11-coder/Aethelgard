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
  scaleOverride?: number;
}

// --- Helper Functions for Detailed Retro-Tactical Pixel Art ---

/**
 * Draws a pixel-art rectangle with chamfered/stepped corners for a rounded, organic sprite silhouette
 */
function drawBeveledPixelRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  bevel: number = 1
) {
  // Center body
  ctx.fillRect(x + bevel, y, w - bevel * 2, h);
  // Left and right middle extensions
  ctx.fillRect(x, y + bevel, w, h - bevel * 2);
}

/**
 * Procedurally draws beautifully detailed, charming retro-tactical hero characters
 */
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
  perspective3D = true,
  scaleOverride
}: DrawCharacterOptions) {
  ctx.save();

  // Invulnerability flicker
  if (isInvulnerable && Math.floor(globalTime * 20) % 2 === 0) {
    ctx.globalAlpha = 0.45;
  }

  // Determine facing direction
  const isFacingLeft = Math.cos(aimAngle) < 0;
  const flip = isFacingLeft ? -1 : 1;

  // Fluid natural walk cycle & breathing cadence
  const stepPhase = isMoving ? Math.floor(walkCycle % 4) : 0;
  const bobY = isMoving ? (stepPhase % 2 === 1 ? -1 : 0) : Math.round(Math.sin(globalTime * 3) * 0.8);

  // 1. Soft Dynamic Drop Shadow on Ground
  ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
  ctx.beginPath();
  const shadowW = charDef.id === 'gorath' ? 14 : charDef.id === 'valeria' ? 12 : 10;
  ctx.ellipse(x, y + 14, shadowW, shadowW * 0.45, 0, 0, Math.PI * 2);
  ctx.fill();

  // Leader Aura Ring (Pulsing golden ring on ground)
  if (isLeader) {
    const leaderPulse = 1 + Math.sin(globalTime * 4) * 0.08;
    ctx.strokeStyle = '#ffd700';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(x, y + 14, (shadowW + 4) * leaderPulse, (shadowW * 0.45 + 2) * leaderPulse, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Leader Crown / Chevron above head
    ctx.fillStyle = '#ffd700';
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 1;
    const arrowY = y - 36 + Math.round(Math.sin(globalTime * 4) * 2);
    ctx.beginPath();
    ctx.moveTo(x, arrowY + 6);
    ctx.lineTo(x - 5, arrowY);
    ctx.lineTo(x - 2, arrowY);
    ctx.lineTo(x - 2, arrowY - 5);
    ctx.lineTo(x + 2, arrowY - 5);
    ctx.lineTo(x + 2, arrowY);
    ctx.lineTo(x + 5, arrowY);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Pixel-perfect crisp rendering
  ctx.imageSmoothingEnabled = false;

  ctx.save();
  ctx.translate(Math.round(x), Math.round(y + bobY));

  // Dynamic Scale
  let charScale = scaleOverride || 1.3;
  if (!scaleOverride) {
    if (charDef.id === 'gorath') charScale = 1.45; // Colossal Rock Titan
    else if (charDef.id === 'valeria') charScale = 1.35; // Heavy Exo-Paladin
  }
  ctx.scale(charScale, charScale);

  if (isFacingLeft) {
    ctx.scale(-1, 1);
  }

  // --- PALETTES PER HERO (Main, Highlight, Shadow, Accent) ---
  let skinTone = '#ffcca4';
  let skinShadow = '#d99873';
  let pantsMain = '#23272e';
  let pantsShadow = '#14181e';
  let bootMain = '#1e232a';
  let bootSole = '#0d1013';
  let eyeColor = charDef.accentColor;

  if (charDef.id === 'scott') {
    skinTone = '#ffc09f';
    skinShadow = '#d68b68';
    pantsMain = '#2c3e50';
    pantsShadow = '#1a252f';
    bootMain = '#1e272e';
    bootSole = '#ff9d42';
    eyeColor = '#ffbe76';
  } else if (charDef.id === 'valeria') {
    skinTone = '#fed7c3';
    skinShadow = '#d69e85';
    pantsMain = '#34495e';
    pantsShadow = '#212f3d';
    bootMain = '#1e272e';
    bootSole = '#00a8b5';
    eyeColor = '#5ce1e6';
  } else if (charDef.id === 'echo7') {
    skinTone = '#b8c5d6';
    skinShadow = '#8a99ad';
    pantsMain = '#2c2538';
    pantsShadow = '#191520';
    bootMain = '#141019';
    bootSole = '#e056fd';
    eyeColor = '#e056fd';
  } else if (charDef.id === 'kaelen') {
    skinTone = '#8ed688';
    skinShadow = '#5ba854';
    pantsMain = '#214d24';
    pantsShadow = '#133015';
    bootMain = '#1f1a14';
    bootSole = '#2ed573';
    eyeColor = '#2ed573';
  } else if (charDef.id === 'nari') {
    skinTone = '#76e1df';
    skinShadow = '#41afad';
    pantsMain = '#163b5c';
    pantsShadow = '#0c2338';
    bootMain = '#0c1a26';
    bootSole = '#00d2d3';
    eyeColor = '#48dbfb';
  } else if (charDef.id === 'gorath') {
    skinTone = '#3d161a';
    skinShadow = '#240b0e';
    pantsMain = '#240b0e';
    pantsShadow = '#140507';
    bootMain = '#1f080b';
    bootSole = '#ff4757';
    eyeColor = '#ffd700';
  }

  // --- 2. LEGS & COMBAT BOOTS (Stepped, articulate walk cycle) ---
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

  const drawPixelLeg = (lx: number, ly: number, isForward: boolean) => {
    // Leg outline
    ctx.fillStyle = '#000000';
    drawBeveledPixelRect(ctx, lx - 1, ly - 1, 5, 10, 1);

    // Trousers
    ctx.fillStyle = pantsMain;
    ctx.fillRect(lx, ly, 3, 5);
    ctx.fillStyle = pantsShadow;
    ctx.fillRect(lx, ly + 2, 3, 3);

    // Knee guard
    ctx.fillStyle = charDef.accentColor;
    ctx.fillRect(lx + 1, ly + 2, 2, 2);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(lx + 2, ly + 2, 1, 1);

    // Tactical combat boot
    ctx.fillStyle = bootMain;
    ctx.fillRect(lx, ly + 5, 3, 3);
    // Boot toe & sole
    ctx.fillStyle = bootSole;
    ctx.fillRect(lx, ly + 7, 4, 1);
  };

  drawPixelLeg(leftLegX, leftLegY, false);
  drawPixelLeg(rightLegX, rightLegY, true);

  // --- 3. SCULPTED TORSO, UNIFORM & ARMOR CHESTPLATE ---
  const isTitan = charDef.id === 'gorath';
  const torsoW = isTitan ? 14 : (charDef.id === 'valeria' ? 12 : 10);
  const torsoH = isTitan ? 10 : 8;
  const torsoX = -Math.round(torsoW / 2);
  const torsoY = -5;

  // Dark Torso Outline with beveled corners
  ctx.fillStyle = '#000000';
  drawBeveledPixelRect(ctx, torsoX - 1, torsoY - 1, torsoW + 2, torsoH + 2, 1);

  // Primary Uniform Base
  ctx.fillStyle = charDef.avatarColor;
  drawBeveledPixelRect(ctx, torsoX, torsoY, torsoW, torsoH, 1);

  // Hero-Specific Tactical Chest Sculpting
  if (charDef.id === 'scott') {
    // Tactical ballistic plate + folded commander lapels
    ctx.fillStyle = '#1e272e';
    ctx.fillRect(torsoX + 1, torsoY + 1, torsoW - 2, torsoH - 2);

    // Orange Hazard V-Stripe
    ctx.fillStyle = '#ff9d42';
    ctx.fillRect(-2, torsoY + 1, 4, 3);
    ctx.fillRect(-1, torsoY + 4, 2, 2);

    // Glowing Central Arc Reactor Core
    const pulse = Math.floor(globalTime * 10) % 2 === 0;
    ctx.fillStyle = '#000000';
    ctx.fillRect(-2, torsoY + 2, 4, 4);
    ctx.fillStyle = pulse ? '#ffffff' : '#ff9d42';
    ctx.fillRect(-1, torsoY + 3, 2, 2);

    // Gold Officer Shoulder Epaulets
    ctx.fillStyle = '#ffd700';
    ctx.fillRect(torsoX - 1, torsoY, 2, 2);
    ctx.fillRect(torsoX + torsoW - 1, torsoY, 2, 2);

  } else if (charDef.id === 'valeria') {
    // Heavy White & Cobalt Exo-Plate
    ctx.fillStyle = '#dcdde1';
    ctx.fillRect(torsoX + 1, torsoY + 1, torsoW - 2, torsoH - 2);
    ctx.fillStyle = '#2f3542';
    ctx.fillRect(-2, torsoY + 1, 4, torsoH - 2);

    // Glowing Cyan Core & Circuitry
    ctx.fillStyle = '#5ce1e6';
    ctx.fillRect(-1, torsoY + 2, 2, 3);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-1, torsoY + 3, 2, 1);

    // Massive Dome Pauldrons
    ctx.fillStyle = '#000000';
    ctx.fillRect(torsoX - 2, torsoY - 1, 3, 4);
    ctx.fillRect(torsoX + torsoW - 1, torsoY - 1, 3, 4);
    ctx.fillStyle = '#5ce1e6';
    ctx.fillRect(torsoX - 1, torsoY, 2, 2);
    ctx.fillRect(torsoX + torsoW - 1, torsoY, 2, 2);

  } else if (charDef.id === 'echo7') {
    // Carbon Infiltrator Chest with Violet Waveguides
    ctx.fillStyle = '#14141c';
    ctx.fillRect(torsoX + 1, torsoY + 1, torsoW - 2, torsoH - 2);

    ctx.fillStyle = '#e056fd';
    ctx.fillRect(-3, torsoY + 2, 6, 1);
    ctx.fillRect(-1, torsoY + 3, 2, 3);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, torsoY + 4, 1, 1);

  } else if (charDef.id === 'kaelen') {
    // Living Bark Armor with Bio-Vines
    ctx.fillStyle = '#1a3c1e';
    ctx.fillRect(torsoX + 1, torsoY + 1, torsoW - 2, torsoH - 2);

    ctx.fillStyle = '#2ed573';
    ctx.fillRect(-2, torsoY + 2, 4, 1);
    ctx.fillRect(-1, torsoY + 3, 3, 2);
    ctx.fillRect(0, torsoY + 5, 2, 1);

  } else if (charDef.id === 'nari') {
    // Ceremonial Silk Vestment with Solar Brooch
    ctx.fillStyle = '#0abde3';
    ctx.fillRect(torsoX + 1, torsoY + 1, torsoW - 2, torsoH - 2);

    ctx.fillStyle = '#ffd700';
    ctx.fillRect(-2, torsoY + 2, 4, 3);
    ctx.fillStyle = '#00d2d3';
    ctx.fillRect(-1, torsoY + 3, 2, 2);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, torsoY + 3, 1, 1);

  } else if (charDef.id === 'gorath') {
    // Volcanic Basalt with Molten Lava Cracks
    ctx.fillStyle = '#240b0e';
    ctx.fillRect(torsoX + 1, torsoY + 1, torsoW - 2, torsoH - 2);

    // Glowing Lava Fissures
    const lavaStrobe = Math.floor(globalTime * 8) % 2 === 0;
    ctx.fillStyle = lavaStrobe ? '#ffd700' : '#ff4757';
    ctx.fillRect(-4, torsoY + 2, 3, 1);
    ctx.fillRect(-2, torsoY + 3, 4, 1);
    ctx.fillRect(1, torsoY + 4, 3, 1);
  }

  // Tactical Belt with Metallic Buckle
  ctx.fillStyle = '#000000';
  ctx.fillRect(torsoX - 1, torsoY + torsoH - 2, torsoW + 2, 3);
  ctx.fillStyle = '#2f3542';
  ctx.fillRect(torsoX, torsoY + torsoH - 2, torsoW, 2);
  ctx.fillStyle = '#ffd700';
  ctx.fillRect(-1, torsoY + torsoH - 2, 2, 2);

  // --- 4. SCULPTED HEAD, HAIR, HATS & TRACKING EYES ---
  // Head has chamfered pixel corners for a handsome chibi/heroic shape
  const headW = isTitan ? 12 : 10;
  const headH = isTitan ? 11 : 10;
  const headX = -Math.round(headW / 2);
  const headY = -16;

  // Dark Head Outline with beveled corners
  ctx.fillStyle = '#000000';
  drawBeveledPixelRect(ctx, headX - 1, headY - 1, headW + 2, headH + 2, 1);

  // Face Base Skin
  ctx.fillStyle = skinTone;
  drawBeveledPixelRect(ctx, headX, headY, headW, headH, 1);

  // Soft Chin & Jaw Shadow
  ctx.fillStyle = skinShadow;
  ctx.fillRect(headX + 2, headY + headH - 2, headW - 4, 2);

  // Rounded Ear lobes
  if (charDef.id !== 'gorath') {
    ctx.fillStyle = '#000000';
    ctx.fillRect(headX - 1, headY + 4, 1, 3);
    ctx.fillRect(headX + headW, headY + 4, 1, 3);
    ctx.fillStyle = skinShadow;
    ctx.fillRect(headX, headY + 4, 1, 2);
    ctx.fillRect(headX + headW - 1, headY + 4, 1, 2);
  }

  // --- SIGNATURE HAIR / HELMETS PER HERO ---
  if (charDef.id === 'scott') {
    // --- CAPITÁN SCOTT: Peaked Officer Cap with Gold Braid & Visor ---
    // Cap crown
    ctx.fillStyle = '#000000';
    drawBeveledPixelRect(ctx, headX - 1, headY - 4, headW + 2, 6, 1);
    ctx.fillStyle = '#1e272e';
    drawBeveledPixelRect(ctx, headX, headY - 3, headW, 5, 1);

    // Gold braided band & star badge
    ctx.fillStyle = '#ffd700';
    ctx.fillRect(headX, headY, headW, 1);
    ctx.fillRect(0, headY - 2, 2, 2);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, headY - 2, 1, 1);

    // Visor Brim protruding forward
    ctx.fillStyle = '#0a0a0c';
    ctx.fillRect(headX + 2, headY + 1, headW + 1, 2);
    ctx.fillStyle = '#374151';
    ctx.fillRect(headX + 3, headY + 1, 3, 1); // Visor reflection

    // Tactical Comms Headset with Green LED
    ctx.fillStyle = '#000000';
    ctx.fillRect(headX - 2, headY + 3, 2, 3);
    ctx.fillStyle = '#2ed573';
    ctx.fillRect(headX - 2, headY + 3, 1, 1);

  } else if (charDef.id === 'valeria') {
    // --- DRA. VALERIA: Cyber-Paladin Combat Helmet with Panoramic Visor ---
    ctx.fillStyle = '#000000';
    drawBeveledPixelRect(ctx, headX - 1, headY - 3, headW + 2, headH - 1, 1);
    ctx.fillStyle = '#374151';
    drawBeveledPixelRect(ctx, headX, headY - 2, headW, headH - 2, 1);

    // Top Crest & Antenna
    ctx.fillStyle = '#5ce1e6';
    ctx.fillRect(-1, headY - 4, 2, 2);
    ctx.fillStyle = '#000000';
    ctx.fillRect(headX - 2, headY - 3, 1, 4);
    ctx.fillStyle = '#ff4757';
    ctx.fillRect(headX - 2, headY - 4, 1, 1);

    // Panoramic Cyan Visor Band with White Glint
    ctx.fillStyle = '#000000';
    ctx.fillRect(headX + 1, headY + 3, headW - 2, 4);
    ctx.fillStyle = '#5ce1e6';
    ctx.fillRect(headX + 2, headY + 4, headW - 4, 2);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(headX + 3, headY + 4, 3, 1); // Visor reflection glint

    // Chin Rebreather
    ctx.fillStyle = '#111827';
    ctx.fillRect(-2, headY + headH - 2, 4, 2);

  } else if (charDef.id === 'echo7') {
    // --- ECHO-7: Sleek Swept Silver Hair + Titanium Skull Plate ---
    // Hair on left
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(headX, headY - 2, headW / 2 + 1, 4);
    ctx.fillRect(headX - 1, headY, 2, 4);

    // Titanium Cyber-Plate on right
    ctx.fillStyle = '#64748b';
    ctx.fillRect(1, headY - 2, headW / 2 - 1, 4);
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(2, headY - 1, 2, 1);

  } else if (charDef.id === 'kaelen') {
    // --- KAELEN: Wild Spiky Green Hair with Briar Headband ---
    ctx.fillStyle = '#173b1a';
    drawBeveledPixelRect(ctx, headX - 1, headY - 3, headW + 2, 5, 1);
    ctx.fillRect(headX - 2, headY, 2, 5);
    ctx.fillRect(headX + headW, headY, 2, 4);

    // Briar Leaf Crown
    ctx.fillStyle = '#2ed573';
    ctx.fillRect(headX, headY, headW, 1);
    ctx.fillRect(-2, headY - 2, 2, 2);
    ctx.fillRect(2, headY - 2, 2, 2);

  } else if (charDef.id === 'nari') {
    // --- NARI: Flowing Midnight Blue Hair with Cyan Strands & Tiara ---
    ctx.fillStyle = '#0c2461';
    drawBeveledPixelRect(ctx, headX - 1, headY - 3, headW + 2, 5, 1);
    // Flowing hair strands framing face
    ctx.fillRect(headX - 2, headY, 2, 8);
    ctx.fillRect(headX + headW, headY, 2, 8);
    // Cyan luminous highlights
    ctx.fillStyle = '#48dbfb';
    ctx.fillRect(headX - 1, headY + 3, 1, 4);
    ctx.fillRect(headX + headW, headY + 3, 1, 4);

    // Golden Tiara with Floating Sapphire Gem
    ctx.fillStyle = '#ffd700';
    ctx.fillRect(-3, headY - 1, 6, 1);
    ctx.fillStyle = '#00d2d3';
    ctx.fillRect(-1, headY - 3, 2, 2);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, headY - 3, 1, 1);

  } else if (charDef.id === 'gorath') {
    // --- GORATH: Chiseled Basalt Brow with Ruby Crystal Horns ---
    ctx.fillStyle = '#1f080b';
    ctx.fillRect(headX, headY - 2, headW, 4);

    // Glowing Magma Horns
    ctx.fillStyle = '#ff4757';
    ctx.fillRect(headX + 1, headY - 5, 2, 3);
    ctx.fillRect(headX + 2, headY - 7, 2, 2);
    ctx.fillRect(headX + headW - 3, headY - 5, 2, 3);
    ctx.fillRect(headX + headW - 4, headY - 7, 2, 2);
    ctx.fillStyle = '#ffd700';
    ctx.fillRect(headX + 2, headY - 6, 1, 2);
    ctx.fillRect(headX + headW - 3, headY - 6, 1, 2);
  }

  // --- 5. EXPRESSIVE TRACKING EYES (Except Valeria who has visor) ---
  if (charDef.id !== 'valeria') {
    const aimDirX = Math.cos(aimAngle);
    const aimDirY = Math.sin(aimAngle);
    const localForwardX = isFacingLeft ? -aimDirX : aimDirX;
    const pupilShiftX = localForwardX > 0.2 ? 1 : 0;
    const pupilShiftY = aimDirY > 0.35 ? 1 : (aimDirY < -0.35 ? -1 : 0);

    const eye1X = headX + 2;
    const eye2X = headX + 6;
    const eyeY = headY + 5;

    // Eyebrows
    ctx.fillStyle = '#1a1a1a';
    ctx.fillRect(eye1X, eyeY - 2, 2, 1);
    ctx.fillRect(eye2X, eyeY - 2, 2, 1);

    if (charDef.id === 'echo7') {
      // Left eye: Human
      ctx.fillStyle = '#000000';
      ctx.fillRect(eye1X - 1, eyeY - 1, 3, 4);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(eye1X, eyeY, 2, 2);
      ctx.fillStyle = '#2c3e50';
      ctx.fillRect(eye1X + pupilShiftX, eyeY + pupilShiftY, 1, 1);

      // Right eye: Glowing Multi-Ring Violet Cyber-Optic
      ctx.fillStyle = '#000000';
      ctx.fillRect(eye2X - 1, eyeY - 1, 4, 4);
      ctx.fillStyle = '#e056fd';
      ctx.fillRect(eye2X, eyeY, 2, 2);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(eye2X + pupilShiftX, eyeY + pupilShiftY, 1, 1);

    } else if (charDef.id === 'gorath') {
      // Glowing Molten Gold/Red Eyes
      ctx.fillStyle = '#000000';
      ctx.fillRect(eye1X - 1, eyeY - 1, 4, 3);
      ctx.fillRect(eye2X - 1, eyeY - 1, 4, 3);
      ctx.fillStyle = '#ff4757';
      ctx.fillRect(eye1X, eyeY, 2, 2);
      ctx.fillRect(eye2X, eyeY, 2, 2);
      ctx.fillStyle = '#ffd700';
      ctx.fillRect(eye1X + pupilShiftX, eyeY + pupilShiftY, 1, 1);
      ctx.fillRect(eye2X + pupilShiftX, eyeY + pupilShiftY, 1, 1);

    } else {
      // Standard Cute Chibi/Tactical Eyes with whites, colored iris and pupil tracking
      // Eye 1
      ctx.fillStyle = '#000000';
      ctx.fillRect(eye1X - 1, eyeY - 1, 3, 4);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(eye1X, eyeY, 2, 2);
      ctx.fillStyle = eyeColor;
      ctx.fillRect(eye1X + pupilShiftX, eyeY + pupilShiftY, 1, 1);

      // Eye 2
      ctx.fillStyle = '#000000';
      ctx.fillRect(eye2X - 1, eyeY - 1, 3, 4);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(eye2X, eyeY, 2, 2);
      ctx.fillStyle = eyeColor;
      ctx.fillRect(eye2X + pupilShiftX, eyeY + pupilShiftY, 1, 1);
    }

    // Cute mouth line
    if (charDef.id !== 'gorath') {
      ctx.fillStyle = skinShadow;
      ctx.fillRect(0, headY + headH - 2, 2, 1);
    }
  }

  // --- 6. ARTICULATED WEAPON IN HANDS (Aimed towards target with hands gripping) ---
  const aimDirX = Math.cos(aimAngle);
  const aimDirY = Math.sin(aimAngle);
  const localForwardX = isFacingLeft ? -aimDirX : aimDirX;
  const localAimAngle = Math.atan2(aimDirY, localForwardX);
  const clampedAim = Math.max(-Math.PI * 0.45, Math.min(Math.PI * 0.45, localAimAngle));

  ctx.save();
  ctx.translate(1, -1); // Weapon shoulder mount pivot
  ctx.rotate(clampedAim);

  // Recoil kickback along weapon axis
  const kickback = recoil * 4;
  ctx.translate(-kickback, 0);

  if (charDef.id === 'scott') {
    // --- RIFLE DE PLASMA MK-IV ---
    const gLen = 17;
    // Outline
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, -3, gLen + 1, 6);
    // Dark metallic body
    ctx.fillStyle = '#374151';
    ctx.fillRect(1, -2, gLen - 1, 4);
    // Illuminated Orange Plasma Barrel Tube
    ctx.fillStyle = '#ff9d42';
    ctx.fillRect(6, -1, 7, 2);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(8, -1, 3, 1);
    // Reflex sight
    ctx.fillStyle = '#ff4757';
    ctx.fillRect(6, -5, 3, 2);
    // Hands gripping rifle
    ctx.fillStyle = skinTone;
    ctx.fillRect(1, 0, 3, 3);
    ctx.fillRect(7, 1, 3, 2);

    // Muzzle Flash on firing
    if (recoil > 0.3) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(gLen + 1, -2, 4, 4);
      ctx.fillStyle = '#ff9d42';
      ctx.fillRect(gLen + 2, -3, 4, 6);
    }

  } else if (charDef.id === 'valeria') {
    // --- ESCOPETA DE CHOQUE + ESCUDO HOLO-CINÉTICO ---
    // 1. Arm-mounted glowing forcefield buckler
    ctx.fillStyle = 'rgba(92, 225, 230, 0.45)';
    ctx.fillRect(-2, -9, 8, 12);
    ctx.strokeStyle = '#5ce1e6';
    ctx.lineWidth = 1;
    ctx.strokeRect(-2, -9, 8, 12);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(1, -5, 2, 4);

    // 2. Heavy Double-Barrel Shotgun with Revolving Drum
    const gLen = 15;
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, -3, gLen + 1, 6);
    ctx.fillStyle = '#1e272e';
    ctx.fillRect(1, -2, gLen - 1, 4);
    // Revolving Drum Magazine
    ctx.fillStyle = '#57606f';
    ctx.fillRect(4, 1, 5, 4);
    ctx.fillStyle = '#5ce1e6';
    ctx.fillRect(5, 2, 3, 2);
    // Hands gripping shotgun
    ctx.fillStyle = skinTone;
    ctx.fillRect(1, 0, 3, 3);
    ctx.fillRect(7, 1, 3, 2);

    // Shotgun blast
    if (recoil > 0.3) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(gLen + 1, -3, 4, 6);
      ctx.fillStyle = '#5ce1e6';
      ctx.fillRect(gLen + 2, -4, 5, 8);
    }

  } else if (charDef.id === 'echo7') {
    // --- RIFLE GAUSS DE RIEL ELECTROMAGNÉTICO ---
    const gLen = 22;
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, -2, gLen + 1, 5);
    ctx.fillStyle = '#2f3542';
    ctx.fillRect(1, -1, gLen - 1, 3);
    // Purple Accelerator Coils
    ctx.fillStyle = '#e056fd';
    ctx.fillRect(7, -2, 2, 4);
    ctx.fillRect(11, -2, 2, 4);
    ctx.fillRect(15, -2, 2, 4);
    // Long Sniper Scope
    ctx.fillStyle = '#be2edd';
    ctx.fillRect(6, -4, 6, 2);
    // Hands
    ctx.fillStyle = skinTone;
    ctx.fillRect(1, 0, 3, 3);
    ctx.fillRect(8, 1, 3, 2);

    // Piercing Muzzle Flash
    if (recoil > 0.3) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(gLen + 1, -1, 5, 3);
      ctx.fillStyle = '#e056fd';
      ctx.fillRect(gLen + 2, -2, 7, 5);
    }

  } else if (charDef.id === 'kaelen') {
    // --- DARDOS DE ESPINAS VIVIENTES (Bio-Gauntlet) ---
    const gLen = 14;
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, -3, gLen + 1, 6);
    ctx.fillStyle = '#1b4332';
    ctx.fillRect(1, -2, gLen - 1, 4);
    // Emerald Core
    ctx.fillStyle = '#2ed573';
    ctx.fillRect(5, -1, 4, 2);
    // Thorn tip
    ctx.fillStyle = '#55efc4';
    ctx.fillRect(gLen - 1, -1, 4, 2);
    // Hands
    ctx.fillStyle = skinTone;
    ctx.fillRect(1, 0, 3, 3);

  } else if (charDef.id === 'nari') {
    // --- BÁCULO DE RESONANCIA DE SAVIA ---
    const gLen = 16;
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, -2, gLen + 1, 4);
    ctx.fillStyle = '#ffd700';
    ctx.fillRect(1, -1, gLen - 1, 2);
    // Floating Sapphire Crystal Head
    const sBob = Math.round(Math.sin(globalTime * 6) * 1.5);
    ctx.fillStyle = '#000000';
    ctx.fillRect(gLen, sBob - 3, 6, 6);
    ctx.fillStyle = '#00d2d3';
    ctx.fillRect(gLen + 1, sBob - 2, 4, 4);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(gLen + 2, sBob - 1, 2, 2);
    // Hands
    ctx.fillStyle = skinTone;
    ctx.fillRect(2, -1, 3, 3);

  } else if (charDef.id === 'gorath') {
    // --- PUÑOS TECTÓNICOS DE CRISTAL ---
    const gLen = 14;
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, -4, gLen + 1, 8);
    ctx.fillStyle = '#240b0e';
    ctx.fillRect(1, -3, gLen - 1, 6);
    // Glowing Red Magma Spikes
    ctx.fillStyle = '#ffd700';
    ctx.fillRect(gLen - 1, -3, 3, 2);
    ctx.fillRect(gLen, -1, 4, 2);
    ctx.fillRect(gLen - 1, 2, 3, 2);
  }

  ctx.restore();

  ctx.restore(); // Restore facing direction flip & scale

  // --- 7. RETRO HEALTH BAR ---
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
    isKamikaze?: boolean;
    fuseArmed?: boolean;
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
    // --- FORTIFIED MARTIAN SIEGE BUNKER & HEAVY DUAL CANNON BATTERY ---
    const pulse = Math.sin(globalTime * 4);
    const pulseRing = Math.floor((globalTime * 25) % (e.radius * 1.5));

    // 1. Ground Hazard Warning Perimeter
    ctx.strokeStyle = 'rgba(255, 157, 66, 0.45)';
    ctx.lineWidth = 2;
    ctx.strokeRect(-e.radius - pulseRing, -e.radius - pulseRing, (e.radius + pulseRing) * 2, (e.radius + pulseRing) * 2);

    ctx.fillStyle = 'rgba(255, 107, 0, 0.08)';
    ctx.fillRect(-e.radius * 1.25, -e.radius * 1.25, e.radius * 2.5, e.radius * 2.5);

    // Hazard Border with Yellow & Black Chevrons
    ctx.strokeStyle = '#ffd700';
    ctx.lineWidth = 2;
    ctx.strokeRect(-e.radius * 1.25, -e.radius * 1.25, e.radius * 2.5, e.radius * 2.5);

    // 2. Heavy 2.5D Octagonal Reinforced Blast Bunker Base
    const baseW = Math.round(e.radius * 1.85);
    const baseH = Math.round(e.radius * 1.65);

    // Base Shadow & Outline
    ctx.fillStyle = '#0a0503';
    drawBeveledPixelRect(ctx, -baseW / 2 - 2, -baseH / 2 - 2, baseW + 4, baseH + 4, 4);

    // Reinforced Dark Rust-Iron Concrete Bunker Wall
    ctx.fillStyle = '#2b1207';
    drawBeveledPixelRect(ctx, -baseW / 2, -baseH / 2, baseW, baseH, 3);

    // Hydraulic Shock Absorber Corner Braces
    ctx.fillStyle = '#421a0c';
    ctx.fillRect(-baseW / 2 + 1, -baseH / 2 + 1, 5, 5);
    ctx.fillRect(baseW / 2 - 6, -baseH / 2 + 1, 5, 5);
    ctx.fillRect(-baseW / 2 + 1, baseH / 2 - 6, 5, 5);
    ctx.fillRect(baseW / 2 - 6, baseH / 2 - 6, 5, 5);
    ctx.fillStyle = '#ffd700';
    ctx.fillRect(-baseW / 2 + 2, -baseH / 2 + 2, 2, 2);
    ctx.fillRect(baseW / 2 - 4, -baseH / 2 + 2, 2, 2);
    ctx.fillRect(-baseW / 2 + 2, baseH / 2 - 4, 2, 2);
    ctx.fillRect(baseW / 2 - 4, baseH / 2 - 4, 2, 2);

    // Top Armored Platform Deck
    ctx.fillStyle = '#521f0e';
    drawBeveledPixelRect(ctx, -baseW / 2 + 5, -baseH / 2 + 5, baseW - 10, baseH - 10, 2);

    // Ventilation Heat Grates
    ctx.fillStyle = '#140602';
    for (let vx = -baseW / 2 + 8; vx <= baseW / 2 - 10; vx += 5) {
      ctx.fillRect(vx, -baseH / 2 + 7, 3, 2);
      ctx.fillRect(vx, baseH / 2 - 9, 3, 2);
    }

    // 3. 360° Rotating Dual Siege Cannon Turret
    ctx.save();
    const cannonRot = e.rotation !== undefined ? e.rotation : globalTime * 0.6;
    ctx.rotate(cannonRot);

    const isFiring = e.fireTimer !== undefined && e.fireCooldown !== undefined && e.fireTimer > e.fireCooldown - 150;
    const recoilKick = isFiring ? -4 : 0;
    const barrelLen = e.radius * 0.95 + recoilKick;

    // Dual Heavy Cannon Barrels
    for (const bY of [-12, 4]) {
      // Barrel Outline
      ctx.fillStyle = '#080302';
      ctx.fillRect(4, bY - 1, barrelLen + 2, 10);

      // Gunmetal Rifled Barrel Tube
      ctx.fillStyle = '#374151';
      ctx.fillRect(5, bY, barrelLen, 8);
      ctx.fillStyle = '#64748b';
      ctx.fillRect(5, bY + 1, barrelLen - 2, 2); // Specular highlight line

      // Red heat cooling fins
      ctx.fillStyle = '#ff4757';
      ctx.fillRect(8, bY + 2, 6, 4);

      // Gold Reinforced Muzzle Brake
      ctx.fillStyle = '#ffd700';
      ctx.fillRect(barrelLen - 2, bY - 1, 7, 10);
      ctx.fillStyle = '#000000';
      ctx.fillRect(barrelLen + 1, bY + 1, 2, 6); // Side vent
      ctx.fillRect(barrelLen + 4, bY + 2, 1, 4); // Bore opening

      // Muzzle Blast when firing
      if (isFiring) {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(barrelLen + 5, bY + 1, 4, 6);
        ctx.fillStyle = '#ff9f43';
        ctx.fillRect(barrelLen + 7, bY - 1, 5, 10);
        ctx.fillStyle = '#ff4757';
        ctx.fillRect(barrelLen + 11, bY, 4, 8);
      }
    }

    // Heavy Armored Gun Turret Housing
    ctx.fillStyle = '#0f0502';
    drawBeveledPixelRect(ctx, -19, -19, 38, 38, 3);
    ctx.fillStyle = '#7a2812';
    drawBeveledPixelRect(ctx, -17, -17, 34, 34, 2);
    ctx.fillStyle = '#9e3519';
    ctx.fillRect(-14, -14, 28, 28);

    ctx.restore();

    // 4. Central Glowing Amber Containment Core
    const coreR = Math.round(e.radius * 0.36);
    ctx.fillStyle = '#000000';
    drawBeveledPixelRect(ctx, -coreR - 2, -coreR - 2, coreR * 2 + 4, coreR * 2 + 4, 2);

    ctx.fillStyle = pulse > 0 ? '#ffd700' : '#ff9d42';
    drawBeveledPixelRect(ctx, -coreR, -coreR, coreR * 2, coreR * 2, 1);

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-Math.floor(coreR / 2), -Math.floor(coreR / 2), coreR, coreR);

    // 5. Overhead Status & Health/Shield Bars
    const barW = e.radius * 2.2;
    const barY = -e.radius - 22;

    // Shield Bar (if active)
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

    ctx.fillStyle = '#ffd700';
    ctx.font = 'bold 10px monospace';
    ctx.textAlign = 'center';
    ctx.shadowColor = '#000000';
    ctx.shadowBlur = 4;
    ctx.fillText('🎯 CAÑÓN MARCIANO', 0, barY - 10);
    ctx.shadowBlur = 0;

  } else if (e.type === 'drone') {
    // --- HIGH-TECH RECON DRONE & KAMIKAZE DEMOLITION DRONE ---
    const isKamikaze = !!e.isKamikaze;
    const isFuseArmed = !!e.fuseArmed;

    // Danger proximity blast hazard ring for armed kamikaze drones
    if (isKamikaze && isFuseArmed) {
      ctx.save();
      const pulseRing = 1 + Math.sin(globalTime * 22) * 0.15;
      ctx.strokeStyle = '#ff4757';
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.arc(0, 0, 52 * pulseRing, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = 'rgba(255, 71, 87, 0.15)';
      ctx.fill();
      ctx.restore();
    }

    const hoverY = Math.sin(globalTime * (isKamikaze ? 12 : 7)) * (isKamikaze ? 3.5 : 2.5);
    ctx.translate(0, hoverY);

    const dw = 18;
    const dh = 14;

    // Soft drop shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
    ctx.beginPath();
    ctx.ellipse(0, dh / 2 + 8, dw * 0.65, 4, 0, 0, Math.PI * 2);
    ctx.fill();

    if (isKamikaze) {
      // --- EXPLOSIVE KAMIKAZE DEMOLITION DRONE ---
      const strobe = isFuseArmed ? (Math.floor(globalTime * 25) % 2 === 0) : false;

      // Chassis Outline
      ctx.fillStyle = '#000000';
      drawBeveledPixelRect(ctx, -dw / 2 - 1, -dh / 2 - 1, dw + 2, dh + 2, 2);

      // Warning Red & Black Armored Body
      ctx.fillStyle = strobe ? '#ffffff' : '#c0392b';
      drawBeveledPixelRect(ctx, -dw / 2, -dh / 2, dw, dh, 1);

      // Diagonal Hazard Warning Stripes on Wings
      ctx.fillStyle = '#ffd700';
      ctx.fillRect(-dw / 2 + 1, -dh / 2 + 2, 4, 3);
      ctx.fillRect(dw / 2 - 5, -dh / 2 + 2, 4, 3);
      ctx.fillStyle = '#000000';
      ctx.fillRect(-dw / 2 + 2, -dh / 2 + 2, 2, 3);
      ctx.fillRect(dw / 2 - 4, -dh / 2 + 2, 2, 3);

      // Heavy Magnetic Demolition Warhead on Top
      const bombPulse = 1 + Math.sin(globalTime * (isFuseArmed ? 26 : 10)) * 0.2;
      const bombR = Math.round(6 * bombPulse);
      ctx.fillStyle = '#000000';
      ctx.beginPath();
      ctx.arc(0, -dh / 2 - 2, bombR + 1.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = strobe ? '#ffffff' : (isFuseArmed ? '#ff2d55' : '#e74c3c');
      ctx.beginPath();
      ctx.arc(0, -dh / 2 - 2, bombR, 0, Math.PI * 2);
      ctx.fill();

      // Blinking Digital Countdown LED Beacon
      ctx.fillStyle = strobe ? '#ff4757' : '#ffd700';
      ctx.beginPath();
      ctx.arc(0, -dh / 2 - 2, 2.5, 0, Math.PI * 2);
      ctx.fill();

      // Side Thrust Fin Stabilizers
      ctx.fillStyle = '#475569';
      ctx.fillRect(-dw / 2 - 5, -2, 5, 4);
      ctx.fillRect(dw / 2, -2, 5, 4);

      // Twin Bottom Magnetic Claws
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(-5, dh / 2, 3, 4);
      ctx.fillRect(2, dh / 2, 3, 4);

      // High-Thrust Rocket Exhaust Flame
      const flameH = 6 + Math.floor((globalTime * 24) % 4) * 2;
      ctx.fillStyle = '#ff4757';
      ctx.fillRect(-4, dh / 2 + 1, 8, flameH);
      ctx.fillStyle = '#ffa502';
      ctx.fillRect(-2, dh / 2 + 2, 4, flameH - 2);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-1, dh / 2 + 3, 2, flameH - 4);

      // Armed Warning Text
      if (isFuseArmed) {
        ctx.font = "bold 9px monospace";
        ctx.fillStyle = '#ff4757';
        ctx.textAlign = 'center';
        ctx.fillText('⚠️ ¡BOOM!', 0, -dh / 2 - 13);
      }

    } else {
      // --- STANDARD HIGH-TECH RECON DRONE ---
      // Chassis Outline
      ctx.fillStyle = '#000000';
      drawBeveledPixelRect(ctx, -dw / 2 - 1, -dh / 2 - 1, dw + 2, dh + 2, 2);

      // Dark Blue-Grey Metallic Pod
      ctx.fillStyle = '#2c3e50';
      drawBeveledPixelRect(ctx, -dw / 2, -dh / 2, dw, dh, 1);
      ctx.fillStyle = '#34495e';
      ctx.fillRect(-dw / 2 + 2, -dh / 2 + 1, dw - 4, 3); // Top highlight

      // 4 Angled Pylons with Spinning Anti-Grav Rotor Discs
      const rotorAngle = globalTime * 28;
      const rotorOffset = Math.sin(rotorAngle) * 3;
      ctx.fillStyle = '#1e272e';
      ctx.fillRect(-dw / 2 - 6, -dh / 2, 6, 3);
      ctx.fillRect(dw / 2, -dh / 2, 6, 3);
      ctx.fillRect(-dw / 2 - 6, dh / 2 - 3, 6, 3);
      ctx.fillRect(dw / 2, dh / 2 - 3, 6, 3);

      // Cyan Glowing Rotor Blades
      ctx.fillStyle = '#00cec9';
      ctx.fillRect(-dw / 2 - 7 + rotorOffset, -dh / 2 - 1, 4, 1);
      ctx.fillRect(dw / 2 + 3 - rotorOffset, -dh / 2 - 1, 4, 1);
      ctx.fillRect(-dw / 2 - 7 - rotorOffset, dh / 2 + 1, 4, 1);
      ctx.fillRect(dw / 2 + 3 + rotorOffset, dh / 2 + 1, 4, 1);

      // Center Cyclops Red Optical Camera Lens with Scanning Visor
      ctx.fillStyle = '#000000';
      ctx.fillRect(-dw / 2 + 2, -2, dw - 4, 6);
      ctx.fillStyle = '#c0392b';
      ctx.fillRect(-dw / 2 + 3, -1, dw - 6, 4);

      // Scanning Laser Dot
      const scanX = Math.round(Math.sin(globalTime * 8) * (dw / 2 - 5));
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(scanX - 1, -1, 3, 4);

      // Forward Twin Laser Micro-Blasters
      ctx.fillStyle = '#7f8c8d';
      ctx.fillRect(-dw / 2 + 3, dh / 2 - 1, 2, 3);
      ctx.fillRect(dw / 2 - 5, dh / 2 - 1, 2, 3);
      ctx.fillStyle = '#e74c3c';
      ctx.fillRect(-dw / 2 + 3, dh / 2 + 2, 2, 1);
      ctx.fillRect(dw / 2 - 5, dh / 2 + 2, 2, 1);

      // High-Velocity Cyan Ion Thruster Flame
      const flameH = 4 + Math.floor((globalTime * 18) % 3) * 2;
      ctx.fillStyle = '#0984e3';
      ctx.fillRect(-3, dh / 2, 6, flameH);
      ctx.fillStyle = '#00cec9';
      ctx.fillRect(-1.5, dh / 2 + 1, 3, flameH - 2);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-0.5, dh / 2 + 2, 1, flameH - 3);
    }

  } else if (e.type === 'soldier' || e.type === 'sniper') {
    // --- HUMANOID MARTIAN ENEMY (Soldier & Elite Sniper) ---
    const isSniper = e.type === 'sniper';
    const stepPhase = isMoving ? Math.floor(walkCycle % 4) : 0;
    const bobY = isMoving ? (stepPhase % 2 === 1 ? -1 : 0) : 0;

    ctx.save();
    ctx.translate(0, bobY);
    ctx.scale(1.2, 1.2);

    if (isFacingLeft) {
      ctx.scale(-1, 1);
    }

    // Color Scheme
    const armorDark = isSniper ? '#1a0c1a' : '#230b0b'; // Outline / dark shadow
    const armorMain = isSniper ? '#6b1d52' : '#8e1717'; // Main tunic / uniform
    const armorPlate = isSniper ? '#4a1538' : '#6b1212'; // Chestplate
    const visorColor = isSniper ? '#e056fd' : '#ff4757'; // Glowing sensor slit
    const pantsColor = isSniper ? '#1a1024' : '#2b1217';
    const bootColor = isSniper ? '#100a17' : '#14070a';

    // 1. Legs & Tactical Boots (Stepped walk cycle)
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

    const drawEnemyLeg = (lx: number, ly: number) => {
      ctx.fillStyle = '#000000';
      drawBeveledPixelRect(ctx, lx - 1, ly - 1, 5, 9, 1);
      ctx.fillStyle = pantsColor;
      ctx.fillRect(lx, ly, 3, 5);
      // Knee guard
      ctx.fillStyle = armorMain;
      ctx.fillRect(lx + 1, ly + 2, 2, 2);
      // Boot
      ctx.fillStyle = bootColor;
      ctx.fillRect(lx, ly + 5, 3, 3);
      ctx.fillStyle = visorColor;
      ctx.fillRect(lx, ly + 7, 4, 1); // Boot sole
    };

    drawEnemyLeg(leftLegX, leftLegY);
    drawEnemyLeg(rightLegX, rightLegY);

    // 2. Torso & Armor Chestplate
    const tW = 10;
    const tH = 8;
    const tX = -5;
    const tY = -5;

    ctx.fillStyle = '#000000';
    drawBeveledPixelRect(ctx, tX - 1, tY - 1, tW + 2, tH + 2, 1);
    ctx.fillStyle = armorMain;
    drawBeveledPixelRect(ctx, tX, tY, tW, tH, 1);

    // Chestplate Vest
    ctx.fillStyle = armorPlate;
    ctx.fillRect(tX + 1, tY + 1, tW - 2, tH - 3);

    if (isSniper) {
      // Sniper Camo Cape / Cowl draped over shoulders
      ctx.fillStyle = '#3b1230';
      ctx.fillRect(tX - 2, tY, 2, tH - 1);
      ctx.fillRect(tX + tW, tY, 2, tH - 1);
      ctx.fillStyle = '#e056fd';
      ctx.fillRect(-1, tY + 2, 2, 2); // Data node
    } else {
      // Soldier Armor Straps & Rank Insignia
      ctx.fillStyle = '#ff4757';
      ctx.fillRect(-2, tY + 2, 4, 2);
      ctx.fillStyle = '#ffd700';
      ctx.fillRect(-1, tY + 2, 2, 1);
    }

    // Belt & Buckle
    ctx.fillStyle = '#000000';
    ctx.fillRect(tX, tY + tH - 2, tW, 2);
    ctx.fillStyle = isSniper ? '#be2edd' : '#ffd700';
    ctx.fillRect(-1, tY + tH - 2, 2, 2);

    // 3. Head & Combat Helmet / Hood
    const eHeadW = 10;
    const eHeadH = 10;
    const eHeadX = -5;
    const eHeadY = -16;

    ctx.fillStyle = '#000000';
    drawBeveledPixelRect(ctx, eHeadX - 1, eHeadY - 1, eHeadW + 2, eHeadH + 2, 1);

    if (isSniper) {
      // Sniper Stealth Hood (Dark Violet with draped cowl)
      ctx.fillStyle = armorDark;
      drawBeveledPixelRect(ctx, eHeadX, eHeadY - 2, eHeadW, eHeadH + 1, 1);
      ctx.fillStyle = armorMain;
      ctx.fillRect(eHeadX + 1, eHeadY - 1, eHeadW - 2, 3);

      // Face Mask
      ctx.fillStyle = '#0e0712';
      ctx.fillRect(eHeadX + 1, eHeadY + 4, eHeadW - 2, 5);

      // Single High-Tech Sniper Monocle / Ocular Sensor (Glows bright violet with crosshair)
      const monoX = eHeadX + 5;
      const monoY = eHeadY + 4;
      ctx.fillStyle = '#000000';
      ctx.fillRect(monoX - 1, monoY - 1, 5, 5);
      ctx.fillStyle = '#e056fd';
      ctx.fillRect(monoX, monoY, 3, 3);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(monoX + 1, monoY + 1, 1, 1);

    } else {
      // Soldier Combat Helmet with Brow, Ear Comms & Antenna
      ctx.fillStyle = armorDark;
      drawBeveledPixelRect(ctx, eHeadX, eHeadY - 1, eHeadW, eHeadH, 1);

      // Helmet Brow & Metallic Glint
      ctx.fillStyle = armorMain;
      ctx.fillRect(eHeadX + 1, eHeadY, eHeadW - 2, 3);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(eHeadX + 3, eHeadY + 1, 3, 1);

      // Ear Cups
      ctx.fillStyle = '#000000';
      ctx.fillRect(eHeadX - 2, eHeadY + 4, 2, 4);
      ctx.fillRect(eHeadX + eHeadW, eHeadY + 4, 2, 4);
      ctx.fillStyle = armorPlate;
      ctx.fillRect(eHeadX - 1, eHeadY + 5, 1, 2);
      ctx.fillRect(eHeadX + eHeadW, eHeadY + 5, 1, 2);

      // Radio Antenna with Red LED
      ctx.fillStyle = '#000000';
      ctx.fillRect(eHeadX - 2, eHeadY, 1, 5);
      ctx.fillStyle = '#ff4757';
      ctx.fillRect(eHeadX - 2, eHeadY - 1, 1, 1);

      // Faceplate Rebreather
      ctx.fillStyle = '#111827';
      ctx.fillRect(eHeadX + 1, eHeadY + 4, eHeadW - 2, 5);

      // Dual Tactical Red Glowing Eyes with Tracking Pupil
      const aimDirX = Math.cos(aimAngle);
      const aimDirY = Math.sin(aimAngle);
      const localForwardX = isFacingLeft ? -aimDirX : aimDirX;
      const pupilShiftX = localForwardX > 0.2 ? 1 : 0;
      const pupilShiftY = aimDirY > 0.35 ? 1 : (aimDirY < -0.35 ? -1 : 0);

      const eEye1X = eHeadX + 2;
      const eEye2X = eHeadX + 6;
      const eEyeY = eHeadY + 5;

      ctx.fillStyle = '#000000';
      ctx.fillRect(eEye1X - 1, eEyeY - 1, 3, 4);
      ctx.fillRect(eEye2X - 1, eEyeY - 1, 3, 4);
      ctx.fillStyle = visorColor;
      ctx.fillRect(eEye1X, eEyeY, 2, 2);
      ctx.fillRect(eEye2X, eEyeY, 2, 2);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(eEye1X + pupilShiftX, eEyeY + pupilShiftY, 1, 1);
      ctx.fillRect(eEye2X + pupilShiftX, eEyeY + pupilShiftY, 1, 1);
    }

    // 4. Weapon in Hands (Rotated towards target)
    const aimDirX = Math.cos(aimAngle);
    const aimDirY = Math.sin(aimAngle);
    const localForwardX = isFacingLeft ? -aimDirX : aimDirX;
    const localAimAngle = Math.atan2(aimDirY, localForwardX);
    const clampedAim = Math.max(-Math.PI * 0.45, Math.min(Math.PI * 0.45, localAimAngle));

    ctx.save();
    ctx.translate(1, -1);
    ctx.rotate(clampedAim);

    if (isSniper) {
      // Long-Barrel Precision Gauss Rifle
      const gLen = 19;
      ctx.fillStyle = '#000000';
      ctx.fillRect(0, -3, gLen + 1, 5);
      ctx.fillStyle = '#2f3542';
      ctx.fillRect(1, -2, gLen - 1, 3);

      // Violet Accelerator Rail Coils
      ctx.fillStyle = '#e056fd';
      ctx.fillRect(5, -2, 2, 3);
      ctx.fillRect(9, -2, 2, 3);
      ctx.fillRect(13, -2, 2, 3);

      // High-Magnification Scope
      ctx.fillStyle = '#be2edd';
      ctx.fillRect(5, -5, 5, 2);

      // Hands gripping rifle
      ctx.fillStyle = '#1e272e';
      ctx.fillRect(1, -1, 3, 3);
      ctx.fillRect(6, 0, 3, 2);

      // Laser Diode Tip
      ctx.fillStyle = '#e056fd';
      ctx.fillRect(gLen, -1, 2, 2);

    } else {
      // Martian Assault Blaster Carbine
      const gLen = 12;
      ctx.fillStyle = '#000000';
      ctx.fillRect(0, -2, gLen + 1, 5);
      ctx.fillStyle = '#374151';
      ctx.fillRect(1, -1, gLen - 1, 3);
      ctx.fillStyle = '#ff4757';
      ctx.fillRect(5, -1, 3, 2); // Plasma chamber

      // Gloved hands
      ctx.fillStyle = '#1e272e';
      ctx.fillRect(0, 0, 3, 3);
      ctx.fillRect(5, 1, 3, 2);
    }

    // Muzzle flash when firing
    if (e.fireTimer !== undefined && e.fireCooldown !== undefined && e.fireTimer > e.fireCooldown - 120) {
      const flashX = isSniper ? 20 : 13;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(flashX, -2, 3, 4);
      ctx.fillStyle = isSniper ? '#e056fd' : '#ff4757';
      ctx.fillRect(flashX + 2, -3, 4, 6);
    }

    ctx.restore();

    ctx.restore();
  } else if (e.type === 'tank') {
    // --- AUTHENTIC HEAVY COMBAT BATTLE TANK (Tanque Blindado de Asedio Marciano) ---
    const bob = isMoving ? Math.sin(walkCycle * 0.7) * 1.0 : 0;
    ctx.translate(0, bob);

    // Aim angle for turret (towards target/player/core)
    const turretAngle = aimAngle;
    // Hull direction (aligned with movement or target)
    const hullAngle = isMoving ? Math.atan2(e.vy, e.vx) : turretAngle;

    // 1. Heavy Tank Hull & Tracks (Rotates with hull orientation)
    ctx.save();
    ctx.rotate(hullAngle);

    // Deep Heavy Ground Drop Shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
    ctx.beginPath();
    ctx.ellipse(0, 3, 26, 17, 0, 0, Math.PI * 2);
    ctx.fill();

    // --- LEFT & RIGHT ARMORED TREAD TRACKS (Orugas de tanque) ---
    const trackWidth = 8;
    const trackLength = 40;
    const trackSpacing = 16; // distance from center to track

    // Helper for rendering articulated tank tracks with road wheels & animated tread links
    const drawTrack = (sideY: number) => {
      // Track dark outline
      ctx.fillStyle = '#08090a';
      ctx.fillRect(-trackLength / 2 - 1, sideY - trackWidth / 2 - 1, trackLength + 2, trackWidth + 2);

      // Dark carbon-rubber track band
      ctx.fillStyle = '#1c2024';
      ctx.fillRect(-trackLength / 2, sideY - trackWidth / 2, trackLength, trackWidth);

      // Rotating Tread Links / Pads (scrolls horizontally when moving)
      const treadOffset = isMoving ? Math.floor((globalTime * 35) % 6) : 0;
      ctx.fillStyle = '#2f3542';
      for (let tx = -trackLength / 2 + treadOffset; tx < trackLength / 2; tx += 6) {
        ctx.fillRect(tx, sideY - trackWidth / 2, 3, trackWidth);
      }

      // 4 Internal Road Wheels with rotating spoke hubs
      const wheelRadius = 3;
      const wheelPositions = [-13, -4, 4, 13];
      for (const wx of wheelPositions) {
        // Outer wheel rim
        ctx.fillStyle = '#111417';
        ctx.beginPath();
        ctx.arc(wx, sideY, wheelRadius, 0, Math.PI * 2);
        ctx.fill();

        // Steel wheel hub
        ctx.fillStyle = '#57606f';
        ctx.beginPath();
        ctx.arc(wx, sideY, wheelRadius - 1, 0, Math.PI * 2);
        ctx.fill();

        // Rotating hub bolt
        const hubAng = isMoving ? (globalTime * 14) : 0;
        ctx.fillStyle = '#d2dae2';
        ctx.fillRect(wx + Math.cos(hubAng) * 1 - 0.5, sideY + Math.sin(hubAng) * 1 - 0.5, 1.5, 1.5);
      }

      // Front Idler & Rear Drive Sprocket guards (chamfered track ends)
      ctx.fillStyle = '#2f3542';
      ctx.fillRect(-trackLength / 2 - 1, sideY - trackWidth / 2 + 1, 2, trackWidth - 2);
      ctx.fillRect(trackLength / 2 - 1, sideY - trackWidth / 2 + 1, 2, trackWidth - 2);

      // Heavy Armored Mudguards / Side Skirts (Faldones de blindaje)
      ctx.fillStyle = '#3a0d16'; // Dark crimson armor skirt
      ctx.fillRect(-trackLength / 2 + 3, sideY - 1, trackLength - 6, 3);
      ctx.fillStyle = '#ffd700'; // Gold/brass armor bolts
      ctx.fillRect(-10, sideY, 1.5, 1.5);
      ctx.fillRect(0, sideY, 1.5, 1.5);
      ctx.fillRect(10, sideY, 1.5, 1.5);
    };

    // Draw Left Track & Right Track
    drawTrack(-trackSpacing);
    drawTrack(trackSpacing);

    // --- MAIN ARMORED TANK HULL (Chasis de Combate) ---
    const hullLength = 34;
    const hullWidth = 24;

    // Hull Outline
    ctx.fillStyle = '#0a0506';
    ctx.fillRect(-hullLength / 2 - 1, -hullWidth / 2 - 1, hullLength + 2, hullWidth + 2);

    // Hull Base Armor (Heavy crimson-maroon militarized alloy)
    ctx.fillStyle = '#541220';
    ctx.fillRect(-hullLength / 2, -hullWidth / 2, hullLength, hullWidth);

    // Front Sloped Glacis Armor Plate (Inclinación frontal con relieve)
    ctx.fillStyle = '#731a2c';
    ctx.beginPath();
    ctx.moveTo(hullLength / 2, -hullWidth / 2);
    ctx.lineTo(hullLength / 2 + 4, -hullWidth / 2 + 3);
    ctx.lineTo(hullLength / 2 + 4, hullWidth / 2 - 3);
    ctx.lineTo(hullLength / 2, hullWidth / 2);
    ctx.closePath();
    ctx.fill();

    // Front Bumper with Yellow & Black Diagonal Hazard Stripes
    const hazardX = hullLength / 2 + 1;
    ctx.fillStyle = '#ffd700';
    ctx.fillRect(hazardX, -8, 3, 16);
    ctx.fillStyle = '#000000';
    ctx.fillRect(hazardX, -6, 3, 3);
    ctx.fillRect(hazardX, 0, 3, 3);
    ctx.fillRect(hazardX, 5, 3, 2);

    // Dual Front Combat Headlamps (Faros tácticos)
    ctx.fillStyle = '#ffeaa7';
    ctx.fillRect(hullLength / 2 + 2, -hullWidth / 2 + 2, 2, 3);
    ctx.fillRect(hullLength / 2 + 2, hullWidth / 2 - 5, 2, 3);

    // Rear Engine Deck with Cooling Vents & Dual Heavy Exhausts
    const engineX = -hullLength / 2;
    ctx.fillStyle = '#260a10';
    ctx.fillRect(engineX + 2, -hullWidth / 2 + 4, 8, hullWidth - 8);
    // Vents slits
    ctx.fillStyle = '#0a0305';
    for (let vy = -hullWidth / 2 + 6; vy <= hullWidth / 2 - 7; vy += 3) {
      ctx.fillRect(engineX + 3, vy, 6, 1.5);
    }
    // Dual Heavy Exhaust Pipes
    ctx.fillStyle = '#1e272e';
    ctx.fillRect(engineX - 3, -hullWidth / 2 + 3, 4, 3);
    ctx.fillRect(engineX - 3, hullWidth / 2 - 6, 4, 3);
    // Exhaust interior glow
    ctx.fillStyle = isMoving ? '#ff7675' : '#000000';
    ctx.fillRect(engineX - 4, -hullWidth / 2 + 4, 1.5, 1);
    ctx.fillRect(engineX - 4, hullWidth / 2 - 5, 1.5, 1);

    // Central Hull Plating & Rivets
    ctx.fillStyle = '#631525';
    ctx.fillRect(-hullLength / 2 + 11, -hullWidth / 2 + 3, hullLength - 16, hullWidth - 6);

    ctx.restore(); // End Hull rotation

    // --- 2. 360° ROTATING ARMORED TURRET (Torreta Giratoria Independiente) ---
    ctx.save();
    ctx.rotate(turretAngle);

    // Turret Shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
    ctx.beginPath();
    ctx.ellipse(0, 2, 14, 12, 0, 0, Math.PI * 2);
    ctx.fill();

    // Heavy Cannon Recoil Animation
    const isFiring = e.fireTimer !== undefined && e.fireCooldown !== undefined && e.fireTimer > e.fireCooldown - 180;
    const recoilKick = isFiring ? -5 : 0;

    // --- HEAVY MAIN CANNON (Cañón de Asedio Pesado) ---
    const cannonLen = 28 + recoilKick;
    const cannonW = 5;

    // Cannon Mantlet (Mantelete curvo blindado en la base del cañón)
    ctx.fillStyle = '#0a0506';
    ctx.fillRect(6, -5, 6, 10);
    ctx.fillStyle = '#8e1b30';
    ctx.fillRect(7, -4, 4, 8);

    // Heavy Cannon Barrel Tube
    ctx.fillStyle = '#000000';
    ctx.fillRect(10, -cannonW / 2 - 1, cannonLen - 10, cannonW + 2);
    ctx.fillStyle = '#2f3542';
    ctx.fillRect(11, -cannonW / 2, cannonLen - 11, cannonW);
    // Metallic highlight line along barrel
    ctx.fillStyle = '#57606f';
    ctx.fillRect(11, -cannonW / 2 + 1, cannonLen - 13, 1);

    // Double-Baffle Muzzle Brake (Freno de boca de cañón de tanque)
    const muzzleX = cannonLen;
    ctx.fillStyle = '#000000';
    ctx.fillRect(muzzleX - 1, -cannonW / 2 - 2, 7, cannonW + 4);
    ctx.fillStyle = '#1e272e';
    ctx.fillRect(muzzleX, -cannonW / 2 - 1.5, 5, cannonW + 3);
    // Muzzle Brake Side Vents
    ctx.fillStyle = '#000000';
    ctx.fillRect(muzzleX + 1, -cannonW / 2 - 1.5, 1.5, cannonW + 3);
    ctx.fillRect(muzzleX + 3, -cannonW / 2 - 1.5, 1.5, cannonW + 3);
    // Barrel Bore Tip
    ctx.fillStyle = '#000000';
    ctx.fillRect(muzzleX + 5, -cannonW / 2, 1.5, cannonW);

    // Muzzle Blast when firing
    if (isFiring) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(muzzleX + 6, -3, 5, 6);
      ctx.fillStyle = '#ff9f43';
      ctx.fillRect(muzzleX + 8, -5, 6, 10);
      ctx.fillStyle = '#ff4757';
      ctx.fillRect(muzzleX + 12, -3, 4, 6);
    }

    // Coaxial Secondary Machine Gun (Ametralladora coaxial al lado del cañón)
    ctx.fillStyle = '#000000';
    ctx.fillRect(10, 4, 8, 2);
    ctx.fillStyle = '#747d8c';
    ctx.fillRect(11, 4.5, 7, 1);

    // --- ARMORED TURRET CHASSIS (Cuerpo de la Torreta) ---
    ctx.fillStyle = '#0a0506'; // Turret outline
    ctx.beginPath();
    ctx.moveTo(9, -8);
    ctx.lineTo(11, 0);
    ctx.lineTo(9, 8);
    ctx.lineTo(-7, 10);
    ctx.lineTo(-12, 6);
    ctx.lineTo(-12, -6);
    ctx.lineTo(-7, -10);
    ctx.closePath();
    ctx.fill();

    // Turret Main Armor (Dark Crimson Military)
    ctx.fillStyle = '#7d1830';
    ctx.beginPath();
    ctx.moveTo(8, -7);
    ctx.lineTo(10, 0);
    ctx.lineTo(8, 7);
    ctx.lineTo(-6, 9);
    ctx.lineTo(-11, 5);
    ctx.lineTo(-11, -5);
    ctx.lineTo(-6, -9);
    ctx.closePath();
    ctx.fill();

    // Turret Top Bevel / Roof Armor Plate
    ctx.fillStyle = '#99223c';
    ctx.fillRect(-7, -6, 13, 12);

    // Commander's Cupola / Hatch (Escotilla redonda del comandante con periscopios)
    ctx.fillStyle = '#0a0506';
    ctx.beginPath();
    ctx.arc(-3, -3, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#42161e';
    ctx.beginPath();
    ctx.arc(-3, -3, 3.5, 0, Math.PI * 2);
    ctx.fill();
    // Periscope prism slit
    ctx.fillStyle = '#00d2d3';
    ctx.fillRect(-4, -4, 2, 2);

    // Smoke Grenade Launcher Tubes (3 on left flank)
    ctx.fillStyle = '#1e272e';
    ctx.fillRect(-2, -9, 2.5, 2);
    ctx.fillRect(1, -9, 2.5, 2);
    ctx.fillRect(4, -8.5, 2.5, 2);

    // Radio Antenna
    ctx.fillStyle = '#000000';
    ctx.fillRect(-9, 4, 1.5, 8);
    ctx.fillStyle = '#ffd700';
    ctx.fillRect(-9, 11, 1.5, 1.5);

    ctx.restore(); // End Turret rotation
  } else if (e.type === 'boss_behemoth') {
    // --- COLOSSAL CYBER-BEHEMOTH MK-X (CRÁTER CENTRAL DREADNOUGHT BOSS) ---
    const bob = isMoving ? Math.sin(walkCycle * 0.4) * 2.0 : Math.sin(globalTime * 2.5) * 1.2;
    const pulse = 1 + Math.sin(globalTime * 4) * 0.12;

    // 1. Ground Hazard Alert Box & Rotating Reticle
    ctx.strokeStyle = 'rgba(255, 45, 85, 0.6)';
    ctx.lineWidth = 3;
    const boxSize = (e.radius + 16) * pulse;
    ctx.strokeRect(-boxSize, -boxSize, boxSize * 2, boxSize * 2);

    ctx.save();
    ctx.rotate(globalTime * 0.8);
    ctx.strokeStyle = '#ff2d55';
    ctx.lineWidth = 2;
    ctx.strokeRect(-e.radius - 22, -e.radius - 22, (e.radius + 22) * 2, (e.radius + 22) * 2);
    ctx.restore();

    ctx.translate(0, bob);

    // 2. Colossal Heavy Quad Track Assemblies with Steel Road Wheels
    const trackW = 18;
    const trackH = Math.round(e.radius * 2.1);

    const drawBossTrack = (sideX: number) => {
      // Outline
      ctx.fillStyle = '#0a0a0c';
      drawBeveledPixelRect(ctx, sideX - 2, -trackH / 2 - 2, trackW + 4, trackH + 4, 3);

      // Dark carbon-rubber track band
      ctx.fillStyle = '#1c2024';
      drawBeveledPixelRect(ctx, sideX, -trackH / 2, trackW, trackH, 2);

      // Moving tread links
      const treadOffset = isMoving ? Math.floor((globalTime * 30) % 8) : 0;
      ctx.fillStyle = '#2f3542';
      for (let ty = -trackH / 2 + 4 + treadOffset; ty < trackH / 2 - 4; ty += 8) {
        ctx.fillRect(sideX, ty, trackW, 4);
      }

      // Internal Road Wheels with rotating steel spoke hubs
      const numWheels = 5;
      const stepY = (trackH - 16) / (numWheels - 1);
      for (let w = 0; w < numWheels; w++) {
        const wy = -trackH / 2 + 8 + w * stepY;
        const wx = sideX + trackW / 2;

        ctx.fillStyle = '#111417';
        ctx.beginPath();
        ctx.arc(wx, wy, 4.5, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#57606f';
        ctx.beginPath();
        ctx.arc(wx, wy, 3, 0, Math.PI * 2);
        ctx.fill();

        const hubAng = isMoving ? (globalTime * 12) : 0;
        ctx.fillStyle = '#d2dae2';
        ctx.fillRect(wx + Math.cos(hubAng) * 1.5 - 1, wy + Math.sin(hubAng) * 1.5 - 1, 2, 2);
      }

      // Heavy Armored Side Skirts with Gold Bolts
      ctx.fillStyle = '#3a0d16';
      ctx.fillRect(sideX + (sideX < 0 ? trackW - 4 : 0), -trackH / 2 + 4, 4, trackH - 8);
      ctx.fillStyle = '#ffd700';
      for (let by = -trackH / 2 + 10; by < trackH / 2 - 10; by += 16) {
        ctx.fillRect(sideX + (sideX < 0 ? trackW - 3 : 1), by, 2, 2);
      }
    };

    drawBossTrack(-e.radius - trackW);
    drawBossTrack(e.radius);

    // 3. Colossal Armored Titan Citadel Chassis (Crimson, Black & Gold Trim)
    const hullW = Math.round(e.radius * 1.85);
    const hullH = Math.round(e.radius * 1.75);

    // Outline
    ctx.fillStyle = '#0a0506';
    drawBeveledPixelRect(ctx, -hullW / 2 - 3, -hullH / 2 - 3, hullW + 6, hullH + 6, 4);

    // Citadel Base Armor (Deep Crimson-Maroon)
    ctx.fillStyle = '#420d18';
    drawBeveledPixelRect(ctx, -hullW / 2, -hullH / 2, hullW, hullH, 3);

    // Front Sloped Glacis Armor & Hazard Decals
    ctx.fillStyle = '#6b1426';
    drawBeveledPixelRect(ctx, -hullW / 2 + 6, -hullH / 2 + 6, hullW - 12, hullH - 12, 3);

    ctx.strokeStyle = '#ffd700';
    ctx.lineWidth = 3;
    ctx.strokeRect(-hullW / 2 + 6, -hullH / 2 + 6, hullW - 12, hullH - 12);

    // Hazard Stripes on Front & Back
    ctx.fillStyle = '#ffd700';
    ctx.fillRect(-hullW / 2 + 10, -hullH / 2 + 8, hullW - 20, 4);
    ctx.fillStyle = '#000000';
    for (let hx = -hullW / 2 + 12; hx < hullW / 2 - 14; hx += 8) {
      ctx.fillRect(hx, -hullH / 2 + 8, 4, 4);
    }

    // Rear Dual Exhaust Smokestacks
    ctx.fillStyle = '#1e272e';
    ctx.fillRect(-18, hullH / 2 - 4, 6, 8);
    ctx.fillRect(12, hullH / 2 - 4, 6, 8);
    ctx.fillStyle = '#ff4757';
    ctx.fillRect(-16, hullH / 2 + 2, 2, 3);
    ctx.fillRect(14, hullH / 2 + 2, 2, 3);

    // 4. Dual Mega Siege Rail-Cannons
    const isBossFiring = e.fireTimer !== undefined && e.fireCooldown !== undefined && e.fireTimer > e.fireCooldown - 200;
    const bRecoil = isBossFiring ? 6 : 0;

    for (const cx of [-20, 8]) {
      // Cannon Housing
      ctx.fillStyle = '#000000';
      ctx.fillRect(cx - 1, -e.radius - 22 + bRecoil - 1, 14, 30);
      ctx.fillStyle = '#2f3542';
      ctx.fillRect(cx, -e.radius - 22 + bRecoil, 12, 28);

      // Glowing Crimson Energy Channels
      ctx.fillStyle = '#ff2d55';
      ctx.fillRect(cx + 4, -e.radius - 20 + bRecoil, 4, 20);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(cx + 5, -e.radius - 18 + bRecoil, 2, 16);

      // Heavy Muzzle Brake
      ctx.fillStyle = '#111417';
      ctx.fillRect(cx - 2, -e.radius - 28 + bRecoil, 16, 7);
      ctx.fillStyle = '#ffd700';
      ctx.fillRect(cx, -e.radius - 28 + bRecoil, 12, 2);

      // Muzzle Blast
      if (isBossFiring) {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(cx, -e.radius - 34, 12, 7);
        ctx.fillStyle = '#ff4757';
        ctx.fillRect(cx - 3, -e.radius - 40, 18, 9);
      }
    }

    // 5. Central Glowing Overcharged Dark Matter Plasma Core
    const bCoreSize = Math.round(e.radius * 0.42);
    ctx.fillStyle = '#000000';
    drawBeveledPixelRect(ctx, -bCoreSize - 3, -bCoreSize - 3, bCoreSize * 2 + 6, bCoreSize * 2 + 6, 3);

    ctx.fillStyle = '#ff2d55';
    drawBeveledPixelRect(ctx, -bCoreSize, -bCoreSize, bCoreSize * 2, bCoreSize * 2, 2);

    // Inner White Overcharged Core with Pulsing Spark
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-Math.floor(bCoreSize / 2), -Math.floor(bCoreSize / 2), bCoreSize, bCoreSize);
    ctx.fillStyle = '#ffd700';
    ctx.fillRect(-Math.floor(bCoreSize / 4), -Math.floor(bCoreSize / 4), Math.floor(bCoreSize / 2), Math.floor(bCoreSize / 2));

    // Rotating Energy Lightning Ring
    ctx.save();
    ctx.rotate(-globalTime * 3);
    ctx.strokeStyle = 'rgba(255, 215, 0, 0.7)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([6, 4]);
    ctx.strokeRect(-bCoreSize - 4, -bCoreSize - 4, (bCoreSize + 4) * 2, (bCoreSize + 4) * 2);
    ctx.setLineDash([]);
    ctx.restore();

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
  if ((e.maxHp > 30 || e.isKamikaze) && e.type !== 'generator' && e.type !== 'boss_behemoth') {
    const barW = Math.round(e.radius * 2 + 10);
    ctx.fillStyle = '#000000';
    ctx.fillRect(-barW / 2 - 1, -e.radius - 11, barW + 2, 6);
    ctx.fillStyle = '#c0392b';
    ctx.fillRect(-barW / 2, -e.radius - 10, barW, 4);
    ctx.fillStyle = '#e74c3c';
    ctx.fillRect(-barW / 2, -e.radius - 10, Math.round(barW * (e.hp / e.maxHp)), 4);

    if (e.type === 'tank') {
      ctx.font = "bold 9px monospace";
      ctx.fillStyle = '#ffd700';
      ctx.textAlign = 'center';
      ctx.fillText('🛡️ TANQUE DE COMBATE', 0, -e.radius - 14);
    } else if (e.isKamikaze) {
      ctx.font = "bold 9px monospace";
      ctx.fillStyle = '#ff4757';
      ctx.textAlign = 'center';
      ctx.fillText('⚡ DRON BOMBA', 0, -e.radius - 14);
    }
  }

  ctx.restore();
}
