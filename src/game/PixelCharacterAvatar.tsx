import React, { useEffect, useRef } from 'react';
import { CharacterDef } from '../types/game';
import { drawProceduralCharacter } from './characterRenderer';

interface PixelAvatarProps {
  charDef: CharacterDef;
  size?: number;
  className?: string;
}

export const PixelCharacterAvatar: React.FC<PixelAvatarProps> = ({
  charDef,
  size = 48,
  className = ''
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Clear canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.imageSmoothingEnabled = false;

    // Center coordinates
    const cx = canvas.width / 2;
    const cy = canvas.height * 0.58;

    drawProceduralCharacter({
      ctx,
      x: cx,
      y: cy,
      charDef,
      walkCycle: 0,
      isMoving: false,
      aimAngle: 0.2, // slightly angled to the right
      recoil: 0,
      isInvulnerable: false,
      isLeader: false,
      currentHp: charDef.baseHp,
      maxHp: charDef.baseHp,
      globalTime: 1.0,
      showHealthBar: false,
      perspective3D: true
    });
  }, [charDef, size]);

  return (
    <canvas
      ref={canvasRef}
      width={48}
      height={48}
      style={{ width: `${size}px`, height: `${size}px`, imageRendering: 'pixelated' }}
      className={`rounded-lg ${className}`}
    />
  );
};
