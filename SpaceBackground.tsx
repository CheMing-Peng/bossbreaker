
import React, { useRef, useEffect } from 'react';
import { BackgroundMode } from './types';

interface Star {
  x: number;
  y: number;
  z: number;
  px: number;
  py: number;
  size: number;
  color: string;
  phase: number;
}

interface SpaceBackgroundProps {
  mode: BackgroundMode;
  paused?: boolean;
}

const STARFIELD_COUNT = 160;
const BATTLE_STAR_COUNT = 25;

const SpaceBackground: React.FC<SpaceBackgroundProps> = ({ mode, paused = false }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const starsRef = useRef<Star[]>([]);
  const requestRef = useRef<number>(null);
  const modeRef = useRef(mode);
  const pausedRef = useRef(paused);
  useEffect(() => { pausedRef.current = paused; }, [paused]);
  const warpStartTimeRef = useRef<number | null>(null);

  // Update ref when prop changes
  useEffect(() => {
    if (mode === BackgroundMode.WARP && modeRef.current !== BackgroundMode.WARP) {
      warpStartTimeRef.current = performance.now();
    } else if (mode !== BackgroundMode.WARP) {
      warpStartTimeRef.current = null;
    }
    modeRef.current = mode;
  }, [mode]);

  const initStars = (width: number, height: number) => {
    const stars: Star[] = [];
    for (let i = 0; i < STARFIELD_COUNT; i++) {
      stars.push({
        x: (Math.random() - 0.5) * width * 2,
        y: (Math.random() - 0.5) * height * 2,
        z: Math.random() * width,
        px: 0,
        py: 0,
        size: 0.6 + Math.random() * 1.2,
        phase: Math.random() * Math.PI * 2,
        // Base color used for radial modes
        color: Math.random() > 0.8 ? 'rgba(125, 211, 252, 0.5)' : 'rgba(255, 255, 255, 0.5)'
      });
    }
    starsRef.current = stars;
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');

    const resize = () => {
      canvas.width = canvas.offsetWidth;
      canvas.height = canvas.offsetHeight;
      initStars(canvas.width, canvas.height);
    };

    window.addEventListener('resize', resize);
    resize();

    const update = (now: number) => {
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      if (pausedRef.current) {
        requestRef.current = requestAnimationFrame(update);
        return;
      }

      const w = canvas.width;
      const h = canvas.height;
      const centerX = w / 2;
      // Matches the CSS focus after the plates' 8% overscan on each side.
      const centerY = h * 0.44;

      // Pure black for NONE mode
      if (modeRef.current === BackgroundMode.NONE) {
        ctx.fillStyle = '#000000';
        ctx.fillRect(0, 0, w, h);
        requestRef.current = requestAnimationFrame(update);
        return;
      }

      // Subtle clear/trail logic
      const movingWarp = modeRef.current === BackgroundMode.WARP && !motion.matches;
      const warpProgress = movingWarp && warpStartTimeRef.current !== null
        ? Math.max(0, Math.min((now - warpStartTimeRef.current) / 1200, 1))
        : 0;
      const radialSpeed = motion.matches ? 0 : 0.35 + Math.pow(warpProgress, 3) * 125;
      if (movingWarp) {
        ctx.save();
        ctx.globalCompositeOperation = 'destination-out';
        ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
        ctx.fillRect(0, 0, w, h);
        ctx.restore();
      } else {
        ctx.clearRect(0, 0, w, h);
      }

      starsRef.current.forEach((star, index) => {
        if (modeRef.current === BackgroundMode.IDLE || modeRef.current === BackgroundMode.WARP) {
          star.z -= radialSpeed;

          if (star.z <= 0) {
            star.z = w;
            star.x = (Math.random() - 0.5) * w * 2;
            star.y = (Math.random() - 0.5) * h * 2;
            star.px = 0;
            star.py = 0;
          }

          const sx = centerX + (star.x / star.z) * 100;
          const sy = centerY + (star.y / star.z) * 100;

          ctx.save();
          ctx.beginPath();
          if (movingWarp && star.px !== 0) {
            const dx = sx - star.px;
            const dy = sy - star.py;
            const step = Math.hypot(dx, dy);
            const stretch = step > 0
              ? Math.min(2.3 + warpProgress, Math.hypot(sx - centerX, sy - centerY) / step)
              : 1;
            const tailX = sx - dx * stretch;
            const tailY = sy - dy * stretch;
            const trail = ctx.createLinearGradient(tailX, tailY, sx, sy);
            trail.addColorStop(0, 'rgba(28, 91, 192, 0)');
            trail.addColorStop(0.62, 'rgba(52, 132, 255, 0.68)');
            trail.addColorStop(1, star.size > 1.45 ? '#d8f4ff' : '#73beff');
            ctx.strokeStyle = trail;
            ctx.globalAlpha = 0.62 + warpProgress * 0.34;
            ctx.lineWidth = star.size * (1 + warpProgress * 1.7);
            ctx.lineCap = 'round';
            ctx.moveTo(tailX, tailY);
            ctx.lineTo(sx, sy);
            ctx.stroke();
          } else {
            ctx.globalAlpha = motion.matches ? 0.85 : 0.72 + Math.sin(now / 750 + star.phase) * 0.25;
            ctx.fillStyle = star.color;
            ctx.arc(sx, sy, star.size * 0.8, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();

          star.px = sx;
          star.py = sy;
        } else if (index < BATTLE_STAR_COUNT) {
          // VERTICAL MOVEMENT (Battle Mode)
          // Use very faint alpha to avoid distracting the player from bullets/balls
          ctx.save();
          ctx.globalAlpha = 0.12; 
          
          const speed = star.size * 1.0; // Slower descent
          star.y += speed;

          if (star.y > h) {
            star.y = -20;
            star.x = Math.random() * w;
          }

          ctx.fillStyle = star.color;
          ctx.beginPath();
          ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      });

      requestRef.current = requestAnimationFrame(update);
    };

    requestRef.current = requestAnimationFrame(update);
    return () => {
      if (requestRef.current) cancelAnimationFrame(requestRef.current);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return (
    <div className="space-background absolute inset-0 pointer-events-none" data-mode={mode} aria-hidden="true">
      <div className="space-plate space-plate--far" />
      <div className="space-plate space-plate--middle" />
      <div className="space-plate space-plate--near" />
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full" />
    </div>
  );
};

export default SpaceBackground;
