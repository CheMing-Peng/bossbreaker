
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
  fadeStartsAt: number;
  fadeDuration: number;
}

interface SpaceBackgroundProps {
  mode: BackgroundMode;
  paused?: boolean;
}

interface BattleStar {
  x: number;
  y: number;
  speed: number;
  radius: number;
  opacity: number;
  tail: number;
  color: string;
}

const STARFIELD_COUNT = 160;
const BATTLE_BACKGROUND_SPEEDS = { far: 8, near: 24 };
const BATTLE_STAR_LAYERS = [
  { count: 42, speed: 15, radius: 0.45, opacity: 0.38, tail: 0, color: '#8daee2' },
  { count: 23, speed: 39, radius: 0.62, opacity: 0.49, tail: 3.5, color: '#9ed4ff' },
  { count: 12, speed: 87, radius: 0.79, opacity: 0.62, tail: 7.5, color: '#d1ebff' },
];

const createBattleStars = (width: number, height: number): BattleStar[] =>
  BATTLE_STAR_LAYERS.flatMap(layer => Array.from({ length: layer.count }, () => {
    const scale = 0.8 + Math.random() * 0.4;
    return {
      x: Math.random() * width,
      y: Math.random() * height,
      speed: layer.speed * scale,
      radius: layer.radius * scale,
      opacity: layer.opacity * scale,
      tail: layer.tail * scale,
      color: layer.color,
    };
  }));

const drawBattleStars = (
  ctx: CanvasRenderingContext2D,
  stars: BattleStar[],
  width: number,
  height: number,
  elapsed: number,
  reducedMotion: boolean,
) => {
  ctx.clearRect(0, 0, width, height);
  ctx.save();
  ctx.lineCap = 'round';

  for (const star of stars) {
    if (!reducedMotion) {
      star.y += star.speed * elapsed;
      if (star.y > height + star.tail + star.radius) {
        star.y = -star.radius;
        star.x = Math.random() * width;
      }

      if (star.tail > 0) {
        ctx.globalAlpha = star.opacity * 0.4;
        ctx.strokeStyle = star.color;
        ctx.lineWidth = star.radius;
        ctx.beginPath();
        ctx.moveTo(star.x, star.y - star.tail);
        ctx.lineTo(star.x, star.y);
        ctx.stroke();
      }
    }

    ctx.globalAlpha = star.opacity;
    ctx.fillStyle = star.color;
    ctx.beginPath();
    ctx.arc(star.x, star.y, star.radius, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
};

const SpaceBackground: React.FC<SpaceBackgroundProps> = ({ mode, paused = false }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const farTrackRef = useRef<HTMLDivElement>(null);
  const nearTrackRef = useRef<HTMLDivElement>(null);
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
        fadeStartsAt: -Infinity,
        fadeDuration: 0.7 + Math.random() * 0.8,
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
    let battleStars: BattleStar[] = [];
    let previousFrame: number | undefined;
    let idleTime = 0;

    const resize = () => {
      const previousWidth = canvas.width;
      const previousHeight = canvas.height;
      canvas.width = canvas.offsetWidth;
      canvas.height = canvas.offsetHeight;
      if (starsRef.current.length && previousWidth > 0 && previousHeight > 0 && canvas.width > 0 && canvas.height > 0) {
        const widthScale = canvas.width / previousWidth;
        const heightScale = canvas.height / previousHeight;
        for (const star of starsRef.current) {
          star.x *= widthScale;
          star.y *= heightScale;
          star.z *= widthScale;
          star.px = 0;
          star.py = 0;
        }
      } else {
        initStars(canvas.width, canvas.height);
      }
      battleStars = createBattleStars(canvas.width, canvas.height);
      farTrackRef.current?.style.setProperty('--battle-scroll-duration', `${canvas.height / BATTLE_BACKGROUND_SPEEDS.far}s`);
      nearTrackRef.current?.style.setProperty('--battle-scroll-duration', `${canvas.height / BATTLE_BACKGROUND_SPEEDS.near}s`);
    };

    window.addEventListener('resize', resize);
    resize();

    const update = (now: number) => {
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      const elapsed = Math.min(now - (previousFrame ?? now), 50) / 1000;
      previousFrame = now;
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

      if (modeRef.current === BackgroundMode.BATTLE) {
        drawBattleStars(ctx, battleStars, w, h, elapsed, motion.matches);
        requestRef.current = requestAnimationFrame(update);
        return;
      }

      // Subtle clear/trail logic
      const movingWarp = modeRef.current === BackgroundMode.WARP && !motion.matches;
      const isIdle = modeRef.current === BackgroundMode.IDLE;
      if (isIdle) idleTime += elapsed;
      const warpProgress = movingWarp && warpStartTimeRef.current !== null
        ? Math.max(0, Math.min((now - warpStartTimeRef.current) / 1200, 1))
        : 0;
      const stretchProgress = Math.max(0, Math.min(1, (warpProgress - 0.18) / 0.60));
      const edgeExtension = stretchProgress * stretchProgress * (3 - 2 * stretchProgress);
      const radialSpeed = motion.matches ? 0 : isIdle ? elapsed * 21 : 0.35 + Math.pow(warpProgress, 3) * 125;
      if (movingWarp) {
        ctx.save();
        ctx.globalCompositeOperation = 'destination-out';
        ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
        ctx.fillRect(0, 0, w, h);
        ctx.restore();
      } else {
        ctx.clearRect(0, 0, w, h);
      }

      starsRef.current.forEach(star => {
        if (modeRef.current === BackgroundMode.IDLE || modeRef.current === BackgroundMode.WARP) {
          star.z -= radialSpeed;

          if (star.z <= 0) {
            star.z = w;
            star.x = (Math.random() - 0.5) * w * 2;
            star.y = (Math.random() - 0.5) * h * 2;
            star.px = 0;
            star.py = 0;
            star.fadeStartsAt = idleTime + Math.random() * 0.65;
            star.fadeDuration = 0.7 + Math.random() * 0.8;
          }

          const sx = centerX + (star.x / star.z) * 100;
          const sy = centerY + (star.y / star.z) * 100;

          ctx.save();
          ctx.beginPath();
          if (movingWarp && warpProgress >= 0.12 && star.px !== 0) {
            const dx = sx - star.px;
            const dy = sy - star.py;
            const step = Math.hypot(dx, dy);
            const stretch = step > 0
              ? Math.min(2.3 + warpProgress, Math.hypot(sx - centerX, sy - centerY) / step)
              : 1;
            const tailX = sx - dx * stretch;
            const tailY = sy - dy * stretch;
            const rayX = sx - centerX;
            const rayY = sy - centerY;
            const toSide = rayX > 0 ? (w - centerX) / rayX : rayX < 0 ? -centerX / rayX : Infinity;
            const toTopOrBottom = rayY > 0 ? (h - centerY) / rayY : rayY < 0 ? -centerY / rayY : Infinity;
            const edgeScale = Math.min(toSide, toTopOrBottom);

            // 先沿著原本星點的軌跡拉尾，等躍遷加速才逐步伸向第一個可見邊界。
            if (Number.isFinite(edgeScale) && tailX >= 0 && tailX <= w && tailY >= 0 && tailY <= h) {
              const starScale = Math.min(1, edgeScale);
              const headScale = starScale + (edgeScale - starScale) * edgeExtension;
              const headX = Math.max(0, Math.min(w, centerX + rayX * headScale));
              const headY = Math.max(0, Math.min(h, centerY + rayY * headScale));
              const trail = ctx.createLinearGradient(tailX, tailY, headX, headY);
              trail.addColorStop(0, 'rgba(28, 91, 192, 0)');
              trail.addColorStop(0.62, 'rgba(52, 132, 255, 0.68)');
              trail.addColorStop(1, star.size > 1.45 ? '#d8f4ff' : '#73beff');
              ctx.strokeStyle = trail;
              ctx.globalAlpha = 0.50 + warpProgress * 0.46;
              ctx.lineWidth = star.size * (1 + warpProgress * 1.7);
              ctx.lineCap = 'round';
              ctx.moveTo(tailX, tailY);
              ctx.lineTo(headX, headY);
              ctx.stroke();
            }
          } else {
            const fade = isIdle || warpProgress < 0.12
              ? Math.max(0, Math.min(1, (idleTime - star.fadeStartsAt) / star.fadeDuration))
              : 1;
            ctx.globalAlpha = motion.matches ? 0.85 : (0.72 + Math.sin(now / 750 + star.phase) * 0.25) * fade;
            ctx.fillStyle = star.color;
            ctx.arc(sx, sy, star.size * 0.8, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();

          star.px = sx;
          star.py = sy;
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
    <div className="space-background absolute inset-0 pointer-events-none" data-mode={mode} data-paused={paused || undefined} aria-hidden="true">
      <div className="space-plate space-plate--far" />
      <div className="space-plate space-plate--middle" />
      <div className="space-plate space-plate--near" />
      <div className="battle-space-plates">
        <div className="battle-space-track battle-space-track--far" ref={farTrackRef}>
          <div className="battle-space-tile" />
          <div className="battle-space-tile" />
        </div>
        <div className="battle-space-track battle-space-track--near" ref={nearTrackRef}>
          <div className="battle-space-tile" />
          <div className="battle-space-tile" />
        </div>
      </div>
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full" />
    </div>
  );
};

export default SpaceBackground;
