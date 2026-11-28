
import React, { useRef, useEffect, useState, useCallback, useMemo } from 'react';
import { GachaState, Vector2D, Rarity, Effect, PoolType } from './types';
import { Character, CHARACTERS } from './registryCharacters';
import { SUMMON_COST_SINGLE, SUMMON_COST_TEN } from './constants';
import { drawBall } from './engineRenderer';

interface GachaSystemProps {
  onSummonTrigger: (count: number) => Character[] | undefined;
  diamonds: number;
  onFinish: (results: Character[]) => void;
  activePool: PoolType;
  onStateChange?: (state: GachaState) => void;
}

const GACHA_CHARGE_TIME = 1000; // 1秒蓄力
const WAVE_COLORS = {
  blue: { h: 210, s: 95, l: 55 },
  purple: { h: 275, s: 85, l: 60 }
};

const GachaSystem: React.FC<GachaSystemProps> = ({ onSummonTrigger, diamonds, onFinish, activePool, onStateChange }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const transitionTimer = useRef<number | null>(null);
  const pullStarted = useRef(false);
  const finished = useRef(false);
  const revealPressed = useRef(false);
  const reduceMotion = useMemo(() => window.matchMedia('(prefers-reduced-motion: reduce)'), []);
  const [state, setState] = useState<GachaState>(GachaState.IDLE);
  const [resultsQueue, setResultsQueue] = useState<Character[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isGlitching, setIsGlitching] = useState(false);
  
  // 活動池輪播相關
  const [upCharIdx, setUpCharIdx] = useState(0);
  const upCharIds = ['schrodinger_ssr', 'bohr_ssr', 'heisenberg_ssr'];
  const upCharacters = useMemo(() => upCharIds.map(id => CHARACTERS.find(c => c.id === id)!), []);

  const [isCharging, setIsCharging] = useState(false);
  const chargeStartRef = useRef<number | null>(null);

  const requestRef = useRef<number>(null);
  const effectsRef = useRef<Effect[]>([]);
  const preloadedImages = useRef<Record<string, HTMLImageElement>>({});
  
  const ballRef = useRef<{ pos: Vector2D; vel: Vector2D; active: boolean }>({
    pos: { x: 0, y: 0 },
    vel: { x: 0, y: 0 },
    active: false
  });
  
  const barRef = useRef({
    y: 100,
    width: 0,
    height: 80,
    frozen: false,
    flash: 0,
    shakeIntensity: 0,
    hitRarity: 'R' as Rarity
  });

  const maxRarityInPull = useMemo(() => {
    if (resultsQueue.length === 0) return 'R';
    if (resultsQueue.some(r => r.rarity === 'SSR')) return 'SSR';
    if (resultsQueue.some(r => r.rarity === 'SR')) return 'SR';
    return 'R';
  }, [resultsQueue]);

  // 通知狀態變化
  useEffect(() => {
    onStateChange?.(state);
  }, [state, onStateChange]);

  // 活動池輪播定時器
  useEffect(() => {
    if (state !== GachaState.IDLE || activePool !== PoolType.EVENT) return;
    const timer = setInterval(() => {
      setUpCharIdx(prev => (prev + 1) % upCharacters.length);
    }, 4000);
    return () => clearInterval(timer);
  }, [state, activePool, upCharacters.length]);

  useEffect(() => () => {
    if (transitionTimer.current !== null) window.clearTimeout(transitionTimer.current);
  }, []);

  useEffect(() => {
    if (state === GachaState.READY || state === GachaState.SHOWCASE) {
      stageRef.current?.focus({ preventScroll: true });
    }
  }, [state]);

  const createParticles = (x: number, y: number, color: string, count: number, speed: number) => {
    for (let i = 0; i < count; i++) {
      effectsRef.current.push({
        pos: { x, y },
        vel: { x: (Math.random() - 0.5) * speed, y: (Math.random() - 0.5) * speed },
        life: 1.0,
        initialLife: 1.0,
        color: color,
        size: 2 + Math.random() * 4
      });
    }
  };

  const handleHit = useCallback(() => {
    setState(GachaState.HIT);
    barRef.current.frozen = true;
    barRef.current.flash = 1.0;
    barRef.current.shakeIntensity = reduceMotion.matches ? 0 : 1;
    barRef.current.hitRarity = maxRarityInPull;

    const hitX = ballRef.current.pos.x;
    const hitY = barRef.current.y + barRef.current.height / 2;
    const impactColor = maxRarityInPull === 'SSR' ? '#fbbf24' : maxRarityInPull === 'SR' ? '#a855f7' : '#3b82f6';
    
    createParticles(hitX, hitY, '#fff', reduceMotion.matches ? 4 : 40, 30);
    createParticles(hitX, hitY, impactColor, reduceMotion.matches ? 6 : 60, 25);
    ballRef.current.active = false;

    if (maxRarityInPull === 'SSR') {
      effectsRef.current.push({ pos: { x: hitX, y: hitY }, vel: { x: 0, y: 0 }, life: 2.5, initialLife: 2.5, color: '#fbbf24', size: 200, isRing: true });
    } else if (maxRarityInPull === 'SR') {
      effectsRef.current.push({ pos: { x: hitX, y: hitY }, vel: { x: 0, y: 0 }, life: 1.8, initialLife: 1.8, color: '#a855f7', size: 120, isRing: true });
    } else {
      effectsRef.current.push({ pos: { x: hitX, y: hitY }, vel: { x: 0, y: 0 }, life: 1.0, initialLife: 1.0, color: '#3b82f6', size: 60, isRing: true });
    }

    transitionTimer.current = window.setTimeout(() => {
      transitionTimer.current = null;
      setState(GachaState.SHOWCASE);
      setCurrentIndex(0);
    }, reduceMotion.matches ? 360 : 1200);
  }, [maxRarityInPull, reduceMotion]);

  const fireBall = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    ballRef.current = {
      pos: { x: canvas.width / 2, y: canvas.height - 100 },
      vel: { x: 0, y: -30 }, 
      active: true
    };
    setIsCharging(false);
    chargeStartRef.current = null;
    setState(GachaState.IN_FLIGHT);
  }, []);

  const finish = useCallback(() => {
    if (finished.current) return;
    finished.current = true;
    onFinish(resultsQueue);
  }, [onFinish, resultsQueue]);

  const handleShowcaseNext = useCallback(() => {
    if (state !== GachaState.SHOWCASE || transitionTimer.current !== null || finished.current) return;
    if (currentIndex + 1 >= resultsQueue.length) {
      finish();
      return;
    }
    setCurrentIndex(prev => prev + 1);
    setIsGlitching(!reduceMotion.matches);
    transitionTimer.current = window.setTimeout(() => {
      transitionTimer.current = null;
      setIsGlitching(false);
    }, reduceMotion.matches ? 80 : 250);
  }, [state, currentIndex, resultsQueue.length, finish, reduceMotion]);
  const handlePointerDown = () => {
    revealPressed.current = state === GachaState.SHOWCASE;
    if (state === GachaState.READY) {
      setIsCharging(true);
      chargeStartRef.current = performance.now();
    }
  };

  const handlePointerUp = () => {
    if (state === GachaState.READY && isCharging) {
      setIsCharging(false);
      chargeStartRef.current = null;
    }
  };

  useEffect(() => {
    if (state === GachaState.IDLE || state === GachaState.SHOWCASE) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const resize = () => {
      const width = canvas.offsetWidth;
      const height = canvas.offsetHeight;
      if (!width || !height) return;
      if (ballRef.current.active && canvas.height) {
        ballRef.current.pos.x = width / 2;
        ballRef.current.pos.y *= height / canvas.height;
      }
      canvas.width = width;
      canvas.height = height;
      barRef.current.width = canvas.width;
      barRef.current.y = Math.round(canvas.height / 6) - barRef.current.height / 2;
    };
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    resize();

    const update = (time: number) => {
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const centerX = canvas.width / 2;
      const motionTime = reduceMotion.matches ? 0 : time;

      let chargeProgress = 0;
      if (isCharging && state === GachaState.READY && chargeStartRef.current) {
        chargeProgress = Math.min(1.0, (time - chargeStartRef.current) / GACHA_CHARGE_TIME);
        if (chargeProgress >= 1.0) fireBall();
      }

      effectsRef.current.forEach((eff, idx) => {
        eff.pos.x += eff.vel.x; eff.pos.y += eff.vel.y;
        eff.life -= eff.isRing ? 0.015 : 0.025;
        if (eff.life <= 0) { effectsRef.current.splice(idx, 1); return; }
        ctx.save();
        ctx.globalAlpha = Math.min(1.0, eff.life);
        if (eff.isRing) {
          const progress = 1 - (eff.life / (eff.initialLife || 1.0));
          const radius = progress * eff.size * 3.5;
          ctx.beginPath(); ctx.arc(eff.pos.x, eff.pos.y, radius, 0, Math.PI * 2);
          ctx.strokeStyle = eff.color; ctx.lineWidth = 6 * (eff.life / (eff.initialLife || 1.0));
          ctx.stroke();
        } else {
          ctx.fillStyle = eff.color; ctx.fillRect(eff.pos.x - eff.size/2, eff.pos.y - eff.size/2, eff.size, eff.size);
        }
        ctx.restore();
      });

      const { y, width, height, frozen, flash, shakeIntensity, hitRarity } = barRef.current;
      const xStart = (canvas.width - width) / 2;
      ctx.save();
      const waveCount = 5;
      for (let j = 0; j < waveCount; j++) {
        ctx.beginPath();
        if (frozen) {
          const color = hitRarity === 'SSR' ? '#fbbf24' : hitRarity === 'SR' ? '#a855f7' : '#3b82f6';
          ctx.strokeStyle = color; ctx.lineWidth = 3 + Math.random() * 3 * shakeIntensity;
          if (flash > 0) { ctx.shadowBlur = 60 * flash; ctx.shadowColor = color; }
        } else {
          const h = (j % 2 === 0 ? WAVE_COLORS.blue.h : WAVE_COLORS.purple.h) + Math.sin(motionTime * 0.0004 + j) * 15;
          const s = 80 + Math.sin(motionTime * 0.0012 + j) * 15;
          ctx.strokeStyle = `hsl(${h}, ${s}%, 60%)`; ctx.lineWidth = 1.2 + j * 0.4;
          ctx.globalAlpha = 0.3 + Math.sin(motionTime * 0.001 + j) * 0.2;
        }
        for (let i = 0; i <= width; i += 6) {
          let waveY = frozen 
            ? y + height / 2 + (Math.random() - 0.5) * 16 * shakeIntensity
            : y + height / 2 + Math.sin(i * (0.008 + j * 0.005) + (j * 0.7 + motionTime * 0.0025)) * ((6 + j * 4) * (0.7 + Math.sin(motionTime * 0.0006 + j * 1.5) * 0.5));
          if (i === 0) ctx.moveTo(xStart + i, waveY); else ctx.lineTo(xStart + i, waveY);
        }
        ctx.stroke();
      }
      if (flash > 0) barRef.current.flash -= 0.02;
      if (barRef.current.shakeIntensity > 0) barRef.current.shakeIntensity -= 0.015;
      ctx.restore();

      if (ballRef.current.active) {
        const ball = ballRef.current;
        ball.pos.x += ball.vel.x; ball.pos.y += ball.vel.y;
        if (state === GachaState.IN_FLIGHT && ball.pos.y <= y + height / 2) handleHit();
        else drawBall(ctx, { pos: ball.pos, vel: ball.vel, radius: 11 }, time, reduceMotion.matches);
        if (!reduceMotion.matches) createParticles(ball.pos.x, ball.pos.y, 'rgba(255,255,255,0.4)', 1, 5);
      } else if (state === GachaState.READY) {
        const pos = { x: centerX, y: canvas.height - 100 };
        drawBall(ctx, { pos, vel: { x: 0, y: 0 }, radius: 11 }, time, reduceMotion.matches);
        if (isCharging) {
          ctx.save();
          ctx.strokeStyle = '#a7e9ff';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(pos.x, pos.y, 19, -Math.PI / 2, -Math.PI / 2 + chargeProgress * Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
      }
      requestRef.current = requestAnimationFrame(update);
    };
    requestRef.current = requestAnimationFrame(update);
    return () => {
      if (requestRef.current) cancelAnimationFrame(requestRef.current);
      observer.disconnect();
    };
  }, [state, handleHit, isCharging, fireBall, reduceMotion]);

  const startSummon = (count: number) => {
    if (pullStarted.current) return;
    pullStarted.current = true;
    const res = onSummonTrigger(count);
    if (!res) pullStarted.current = false;
    if (res) {
      res.forEach(char => {
        if (char.fullArt && !preloadedImages.current[char.id]) {
          const img = new Image();
          img.src = char.fullArt;
          preloadedImages.current[char.id] = img;
        }
      });
      setResultsQueue(res);
      setCurrentIndex(0);
      barRef.current.frozen = false; barRef.current.flash = 0; barRef.current.shakeIntensity = 0; ballRef.current.active = false;
      setState(GachaState.READY);
    }
  };

  const currentChar = resultsQueue[currentIndex];
  const featured = upCharacters[upCharIdx];
  const eventPool = activePool === PoolType.EVENT;

  return (
    <div className="summon-engine" data-state={state} ref={stageRef} tabIndex={state === GachaState.IDLE ? undefined : 0}
      aria-label={state === GachaState.SHOWCASE ? '按 Enter 或空白鍵繼續揭曉' : '長按空白鍵啟動量子觀測'}
      onPointerDown={handlePointerDown} onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp} onPointerLeave={handlePointerUp}
      onClick={() => {
        if (revealPressed.current) handleShowcaseNext();
        revealPressed.current = false;
      }}
      onKeyDown={event => {
        if (event.target !== event.currentTarget || (event.key !== ' ' && event.key !== 'Enter')) return;
        event.preventDefault();
        if (event.repeat) return;
        if (state === GachaState.READY) {
          setIsCharging(true);
          chargeStartRef.current = performance.now();
        } else {
          handleShowcaseNext();
        }
      }}
      onKeyUp={event => { if (event.target === event.currentTarget && (event.key === ' ' || event.key === 'Enter')) handlePointerUp(); }}
      onBlur={handlePointerUp}>
      <canvas ref={canvasRef} className="summon-canvas" aria-hidden="true" />

      {state === GachaState.IDLE && (
        <div className="summon-idle allow-scroll-y">
          <div className="summon-idle-scene">
            {eventPool && featured.fullArt && <img key={featured.id} className="summon-featured-art" src={featured.fullArt} alt="" />}
            <h2>{eventPool ? '特異點觀測' : '全域觀測'}</h2>
            {eventPool && (
              <div className="summon-featured-copy">
                <span>UP</span>
                <strong>{featured.name}</strong>
                <small>一般抽位每位 UP SSR 機率 1.5%</small>
              </div>
            )}
          </div>
          <div className="summon-actions">
            <button type="button" disabled={diamonds < SUMMON_COST_SINGLE}
              className="archive-action menu-raster-control menu-control menu-secondary"
              onClick={() => startSummon(1)}>單次觀測 <span>💎 {SUMMON_COST_SINGLE.toLocaleString()}</span></button>
            <button type="button" disabled={diamonds < SUMMON_COST_TEN}
              className="archive-action menu-raster-control menu-control menu-secondary"
              onClick={() => startSummon(10)}>十連觀測 <span>💎 {SUMMON_COST_TEN.toLocaleString()}</span></button>
            {diamonds < SUMMON_COST_SINGLE && <p>鑽石不足</p>}
          </div>
        </div>
      )}

      {state === GachaState.READY && !isCharging && (
        <p className="summon-hold">長按畫面啟動量子觀測</p>
      )}

      {state === GachaState.SHOWCASE && currentChar && (
        <div className="summon-reveal allow-scroll-y" data-rarity={currentChar.rarity} data-transition={isGlitching}>
          <div className="summon-reveal-art">
            <span aria-hidden="true">{currentChar.emoji}</span>
            {currentChar.fullArt && <img key={currentChar.id} src={currentChar.fullArt} alt="" onError={event => { event.currentTarget.hidden = true; }} />}
          </div>
          <div className="summon-reveal-copy">
            <span className="archive-rarity">{currentChar.rarity}</span>
            <h2>{currentChar.name}</h2>
            <p>點擊畫面繼續</p>
          </div>
          <div className="summon-reveal-actions">
            <p>{currentIndex + 1} / {resultsQueue.length}</p>
            <button type="button" className="archive-action menu-raster-control menu-control menu-secondary"
              onClick={event => { event.stopPropagation(); finish(); }}>跳過揭曉</button>
          </div>
        </div>
      )}
    </div>
  );
};

export default GachaSystem;
