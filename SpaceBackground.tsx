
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
}

interface SpaceBackgroundProps {
  mode: BackgroundMode;
  paused?: boolean;
}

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
    // Further reduced density (from 40 to 25) to keep the screen clean
    const count = 25;
    const stars: Star[] = [];
    for (let i = 0; i < count; i++) {
      stars.push({
        x: (Math.random() - 0.5) * width * 2,
        y: (Math.random() - 0.5) * height * 2,
        z: Math.random() * width,
        px: 0,
        py: 0,
        size: 0.6 + Math.random() * 1.2,
        // Base color used for radial modes
        color: Math.random() > 0.8 ? 'rgba(125, 211, 252, 0.5)' : 'rgba(255, 255, 255, 0.5)'
      });
    }
    starsRef.current = stars;
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const resize = () => {
      canvas.width = canvas.offsetWidth;
      canvas.height = canvas.offsetHeight;
      initStars(canvas.width, canvas.height);
    };

    window.addEventListener('resize', resize);
    resize();

    const update = () => {
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      if (pausedRef.current) {
        requestRef.current = requestAnimationFrame(update);
        return;
      }

      const w = canvas.width;
      const h = canvas.height;
      const centerX = w / 2;
      const centerY = h / 2;

      // Pure black for NONE mode
      if (modeRef.current === BackgroundMode.NONE) {
        ctx.fillStyle = '#000000';
        ctx.fillRect(0, 0, w, h);
        requestRef.current = requestAnimationFrame(update);
        return;
      }

      // Subtle clear/trail logic
      if (modeRef.current === BackgroundMode.WARP) {
        ctx.fillStyle = 'rgba(2, 6, 23, 0.3)';
        ctx.fillRect(0, 0, w, h);
      } else {
        ctx.clearRect(0, 0, w, h);
      }

      starsRef.current.forEach(star => {
        if (modeRef.current === BackgroundMode.IDLE || modeRef.current === BackgroundMode.WARP) {
          // RADIAL MOVEMENT (Menu & Warp Transition)
          let speed = 0.35; // Slightly slower idle

          if (modeRef.current === BackgroundMode.WARP && warpStartTimeRef.current) {
            const elapsed = performance.now() - warpStartTimeRef.current;
            const t = Math.min(elapsed / 1200, 1);
            // Smooth cubic acceleration
            speed = 0.35 + Math.pow(t, 3) * 125;
          }

          star.z -= speed;

          if (star.z <= 0) {
            star.z = w;
            star.x = (Math.random() - 0.5) * w * 2;
            star.y = (Math.random() - 0.5) * h * 2;
            star.px = 0;
            star.py = 0;
          }

          const sx = centerX + (star.x / star.z) * 100;
          const sy = centerY + (star.y / star.z) * 100;

          if (star.px !== 0) {
            ctx.save();
            ctx.beginPath();
            ctx.strokeStyle = star.color;
            ctx.lineWidth = star.size * (modeRef.current === BackgroundMode.WARP ? (1 + (speed / 150) * 2.5) : 1);
            ctx.lineCap = 'round';
            ctx.moveTo(star.px, star.py);
            ctx.lineTo(sx, sy);
            ctx.stroke();
            ctx.restore();
          }

          star.px = sx;
          star.py = sy;
        } else {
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
    <canvas 
      ref={canvasRef} 
      className="absolute inset-0 w-full h-full pointer-events-none bg-slate-950"
      style={{ zIndex: 0 }}
    />
  );
};

export default SpaceBackground;
