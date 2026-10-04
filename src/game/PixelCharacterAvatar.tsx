import React, { useEffect, useRef } from 'react';
import { CharacterDef } from '../types/game';
import { drawProceduralCharacter } from './characterRenderer';

interface PixelAvatarProps {
  charDef: CharacterDef;
  size?: number;
  className?: string;
  animated?: boolean;
}

export const PixelCharacterAvatar: React.FC<PixelAvatarProps> = ({
  charDef,
  size = 48,
  className = '',
  animated = false
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    let animId: number;
    let startTime = performance.now();

    const render = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const res = 128;
      if (canvas.width !== res || canvas.height !== res) {
        canvas.width = res;
        canvas.height = res;
      }

      // Clear canvas
      ctx.clearRect(0, 0, res, res);
      ctx.imageSmoothingEnabled = false;

      const elapsed = (performance.now() - startTime) / 1000;
      const walkCycle = animated ? Math.sin(elapsed * 3) * 0.4 : 0;
      const aimAngle = animated ? Math.sin(elapsed * 1.5) * 0.15 + 0.2 : 0.25;

      // Center coordinates
      const cx = res / 2;
      const cy = res * 0.58;

      drawProceduralCharacter({
        ctx,
        x: cx,
        y: cy,
        charDef,
        walkCycle,
        isMoving: animated,
        aimAngle,
        recoil: 0,
        isInvulnerable: false,
        isLeader: false,
        currentHp: charDef.baseHp,
        maxHp: charDef.baseHp,
        globalTime: elapsed + 1.0,
        showHealthBar: false,
        perspective3D: true,
        scaleOverride: 2.2
      });

      if (animated) {
        animId = requestAnimationFrame(render);
      }
    };

    render();

    return () => {
      if (animId) cancelAnimationFrame(animId);
    };
  }, [charDef, size, animated]);

  return (
    <canvas
      ref={canvasRef}
      width={128}
      height={128}
      style={{ width: `${size}px`, height: `${size}px` }}
      className={`rounded-lg ${className}`}
    />
  );
};
