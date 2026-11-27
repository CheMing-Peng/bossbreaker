
import React, { useRef, useEffect, useState, useCallback, useMemo } from 'react';
import { GachaState, Vector2D, Rarity, Effect, PoolType } from './types';
import { Character, CHARACTERS } from './registryCharacters';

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
    barRef.current.shakeIntensity = 1.0;
    barRef.current.hitRarity = maxRarityInPull;

    const hitX = ballRef.current.pos.x;
    const hitY = barRef.current.y + barRef.current.height / 2;
    const impactColor = maxRarityInPull === 'SSR' ? '#fbbf24' : maxRarityInPull === 'SR' ? '#a855f7' : '#3b82f6';
    
    createParticles(hitX, hitY, '#fff', 40, 30);
    createParticles(hitX, hitY, impactColor, 60, 25);
    ballRef.current.active = false;

    if (maxRarityInPull === 'SSR') {
      effectsRef.current.push({ pos: { x: hitX, y: hitY }, vel: { x: 0, y: 0 }, life: 2.5, initialLife: 2.5, color: '#fbbf24', size: 200, isRing: true });
    } else if (maxRarityInPull === 'SR') {
      effectsRef.current.push({ pos: { x: hitX, y: hitY }, vel: { x: 0, y: 0 }, life: 1.8, initialLife: 1.8, color: '#a855f7', size: 120, isRing: true });
    } else {
      effectsRef.current.push({ pos: { x: hitX, y: hitY }, vel: { x: 0, y: 0 }, life: 1.0, initialLife: 1.0, color: '#3b82f6', size: 60, isRing: true });
    }

    setTimeout(() => {
      setState(GachaState.SHOWCASE);
      setCurrentIndex(0);
      setIsGlitching(true);
      setTimeout(() => setIsGlitching(false), 300);
    }, 1200);
  }, [maxRarityInPull]);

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

  const handleShowcaseNext = useCallback(() => {
    if (state !== GachaState.SHOWCASE || isGlitching) return;
    if (currentIndex + 1 < resultsQueue.length) {
      setCurrentIndex(prev => prev + 1);
      setIsGlitching(true);
      setTimeout(() => setIsGlitching(false), 300);
    } else {
      onFinish(resultsQueue);
      setState(GachaState.IDLE);
    }
  }, [state, currentIndex, resultsQueue, isGlitching, onFinish]);

  const handlePointerDown = (e: React.PointerEvent) => {
    if (state === GachaState.READY) {
      setIsCharging(true);
      chargeStartRef.current = performance.now();
    } else if (state === GachaState.SHOWCASE) {
      handleShowcaseNext();
    }
  };

  const handlePointerUp = () => {
    if (state === GachaState.READY && isCharging) {
      setIsCharging(false);
      chargeStartRef.current = null;
    }
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const resize = () => {
      canvas.width = canvas.offsetWidth;
      canvas.height = canvas.offsetHeight;
      barRef.current.width = canvas.width;
    };
    window.addEventListener('resize', resize);
    resize();

    const update = (time: number) => {
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const centerX = canvas.width / 2;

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
          const h = (j % 2 === 0 ? WAVE_COLORS.blue.h : WAVE_COLORS.purple.h) + Math.sin(time * 0.0004 + j) * 15;
          const s = 80 + Math.sin(time * 0.0012 + j) * 15;
          ctx.strokeStyle = `hsl(${h}, ${s}%, 60%)`; ctx.lineWidth = 1.2 + j * 0.4;
          ctx.globalAlpha = 0.3 + Math.sin(time * 0.001 + j) * 0.2;
        }
        for (let i = 0; i <= width; i += 6) {
          let waveY = frozen 
            ? y + height / 2 + (Math.random() - 0.5) * 16 * shakeIntensity
            : y + height / 2 + Math.sin(i * (0.008 + j * 0.005) + (j * 0.7 + time * 0.0025)) * ((12 + j * 10) * (0.7 + Math.sin(time * 0.0006 + j * 1.5) * 0.5));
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
        if (state === GachaState.IN_FLIGHT && ball.pos.y <= y + height) handleHit();
        ctx.save(); ctx.shadowBlur = 30; ctx.shadowColor = '#fff'; ctx.fillStyle = '#fff';
        ctx.beginPath(); ctx.arc(ball.pos.x, ball.pos.y, 11, 0, Math.PI * 2); ctx.fill();
        createParticles(ball.pos.x, ball.pos.y, 'rgba(255,255,255,0.4)', 1, 5);
        ctx.restore();
      } else if (state === GachaState.READY || state === GachaState.IDLE) {
        if (state === GachaState.READY) {
          ctx.save(); const baseSize = 11; const chargeExtra = chargeProgress * 15; const currentRadius = baseSize + chargeExtra;
          ctx.shadowBlur = 20 + chargeProgress * 30; ctx.shadowColor = '#3b82f6';
          ctx.fillStyle = `rgba(255, 255, 255, ${0.7 + chargeProgress * 0.3})`;
          ctx.beginPath(); ctx.arc(centerX, canvas.height - 100, currentRadius, 0, Math.PI * 2); ctx.fill();
          if (isCharging) { ctx.strokeStyle = `rgba(255, 255, 255, ${0.4 + chargeProgress * 0.6})`; ctx.lineWidth = 2; ctx.stroke(); }
          ctx.restore();
        }
      }
      requestRef.current = requestAnimationFrame(update);
    };
    requestRef.current = requestAnimationFrame(update);
    return () => {
      if (requestRef.current) cancelAnimationFrame(requestRef.current);
      window.removeEventListener('resize', resize);
    };
  }, [state, resultsQueue, currentIndex, handleHit, maxRarityInPull, isCharging, fireBall]);

  const startSummon = (count: number) => {
    const res = onSummonTrigger(count);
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
  const isSSR = currentChar?.rarity === 'SSR';
  const hasFullArt = currentChar?.fullArt && preloadedImages.current[currentChar.id]?.complete;

  return (
    <div className="absolute inset-0 flex flex-col pointer-events-none" onPointerDown={handlePointerDown} onPointerUp={handlePointerUp} onPointerLeave={handlePointerUp} style={{ touchAction: 'none' }}>
      
      <canvas ref={canvasRef} className="flex-1 w-full h-full pointer-events-auto" />

      {state === GachaState.IDLE && (
        <div className="absolute inset-0 z-10 flex flex-col pointer-events-none">
           <div className="flex-1 flex flex-col items-center justify-center px-8 relative overflow-hidden">
             {/* 橫幅動態展示 */}
             <div className={`absolute inset-0 z-0 transition-all duration-1000 ${activePool === PoolType.EVENT ? 'bg-[#1a0b2e]' : 'bg-slate-900/40'}`}>
                {activePool === PoolType.EVENT && (
                    <div className="absolute inset-0 opacity-50 bg-[radial-gradient(circle_at_center,_#4a1d96_0%,_transparent_70%)]"></div>
                )}
                
                {/* UP 角色輪播 */}
                {activePool === PoolType.EVENT && (
                   <div className="absolute inset-0 flex items-center justify-center pointer-events-none overflow-hidden">
                      {upCharacters.map((char, i) => (
                        <div key={char.id} className={`absolute inset-0 flex items-center justify-center transition-opacity duration-1000 ${i === upCharIdx ? 'opacity-80' : 'opacity-0'}`}>
                            <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-transparent to-transparent z-10"></div>
                            <img 
                              src={char.fullArt} 
                              className="w-full h-full object-contain md:object-cover scale-110 animate-ken-burns blur-[2px]" 
                              alt="" 
                            />
                            <div className="absolute bottom-40 left-0 right-0 z-20 flex flex-col items-center">
                               <div className="bg-amber-500 text-white px-4 py-0.5 rounded-sm font-black text-[9px] mb-1 shadow-lg shadow-amber-500/20">EVENT UP</div>
                               <h4 className="text-white font-black text-4xl uppercase tracking-tighter italic drop-shadow-[0_0_20px_rgba(255,255,255,0.5)]">{char.name}</h4>
                            </div>
                        </div>
                      ))}
                   </div>
                )}

                {activePool === PoolType.STANDARD && (
                   <div className="absolute inset-0 flex flex-col items-center justify-center opacity-30">
                      <span className="text-9xl">🌀</span>
                      <p className="mt-4 text-cyan-400 font-mono text-[9px] uppercase tracking-[1em] font-black">STANDARD_POOL</p>
                   </div>
                )}
             </div>

             <div className="relative z-20 flex flex-col items-center text-center">
                <h2 className="text-5xl font-black text-transparent bg-clip-text bg-[linear-gradient(110deg,#00f2ff,45%,#fff,55%,#00f2ff)] bg-[length:200%_100%] animate-shimmer mb-1 uppercase tracking-tighter italic px-2 py-1 overflow-visible whitespace-nowrap">
                  {activePool === PoolType.EVENT ? '量子坍縮：特異點觀測' : '全域觀測'}
                </h2>
                <div className={`${activePool === PoolType.EVENT ? 'text-purple-400/80' : 'text-blue-500/60'} text-[9px] font-black uppercase tracking-[0.5em] mono mb-8`}>
                   {activePool === PoolType.EVENT ? 'SINGULARITY_OBSERVATION_PROJECT' : 'QUANTUM_OBSERVATION_TERMINAL_v1.0'}
                </div>
                
                {activePool === PoolType.EVENT && (
                   <div className="bg-slate-950/60 backdrop-blur-md p-4 scifi-border scifi-clip mb-4 max-w-[320px]">
                      <p className="text-white text-[11px] font-bold tracking-wider leading-relaxed">觀測目標：量子實體 A, B, C</p>
                      <div className="h-px bg-slate-700 w-full my-2"></div>
                      <p className="text-amber-400 text-[10px] font-black uppercase tracking-widest animate-pulse">1.5% 獲取率大幅提升</p>
                   </div>
                )}
             </div>
           </div>

           <div className="h-64 flex flex-col items-center gap-4 px-12 pointer-events-auto bg-slate-950/80 backdrop-blur-xl border-t border-slate-800/60 pt-6 pb-12">
              <button 
                disabled={diamonds < 100}
                onClick={(e) => { e.stopPropagation(); startSummon(1); }} 
                className="w-full py-4 bg-slate-900/80 scifi-clip scifi-border text-white font-black transition-all active:scale-95 shadow-xl group relative overflow-hidden disabled:opacity-40 disabled:grayscale disabled:cursor-not-allowed"
              >
                 <div className="absolute inset-0 bg-[linear-gradient(110deg,transparent,45%,rgba(255,255,255,0.1),55%,transparent)] bg-[length:200%_100%] animate-shimmer opacity-0 group-hover:opacity-100"></div>
                 單次觀測 (💎 100)
              </button>
              <button 
                disabled={diamonds < 1000}
                onClick={(e) => { e.stopPropagation(); startSummon(10); }} 
                className={`w-full py-4 scifi-clip scifi-border text-white font-black transition-all shadow-2xl active:scale-95 group relative overflow-hidden disabled:opacity-40 disabled:grayscale disabled:cursor-not-allowed ${
                  activePool === PoolType.EVENT ? 'bg-purple-600/80' : 'bg-indigo-600/80'
                }`}
              >
                 <div className="absolute inset-0 bg-[linear-gradient(110deg,transparent,45%,rgba(255,255,255,0.4),55%,transparent)] bg-[length:200%_100%] animate-shimmer opacity-30"></div>
                 十連觀測 (💎 1000)
              </button>
              <div className="text-[8px] font-mono text-slate-500 uppercase tracking-widest text-center mt-1">
                {diamonds < 100 ? '// CRITICAL_ERROR: INSUFFICIENT_ENERGY' : '// CAUTION: OBSERVATION MAY COLLAPSE STABLE REALITY'}
              </div>
           </div>
        </div>
      )}

      {state === GachaState.READY && (
        <div className={`absolute inset-x-0 bottom-32 flex flex-col items-center transition-opacity duration-300 pointer-events-none ${isCharging ? 'opacity-0' : 'opacity-100'}`}>
          <div className="flex flex-col items-center gap-3">
            <div className="w-1 h-12 bg-gradient-to-b from-transparent via-cyan-500 to-transparent animate-pulse"></div>
            <p className="text-blue-400 font-black tracking-[0.4em] uppercase text-[10px] drop-shadow-[0_0_10px_#00f2ff]">長按畫面啟動量子觀測</p>
          </div>
        </div>
      )}

      {state === GachaState.SHOWCASE && currentChar && (
        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none bg-slate-950/95 animate-in fade-in duration-500 overflow-hidden scanline-overlay">
           
           {/* 背景裝飾層 (最底層) */}
           <div className="absolute inset-0 pointer-events-none">
              <div className={`absolute inset-0 opacity-40 blur-3xl ${
                currentChar.rarity === 'SSR' ? 'bg-amber-900/40' :
                currentChar.rarity === 'SR' ? 'bg-purple-900/40' : 'bg-blue-900/40'
              }`} />
              
              {/* Scrolling Matrix Decor */}
              <div className="absolute inset-0 opacity-10 font-mono text-[8px] text-cyan-500 flex flex-wrap gap-4 p-4 overflow-hidden">
                {Array.from({length: 40}).map((_, i) => (
                    <div key={i} className="animate-pulse" style={{ animationDelay: `${i*100}ms` }}>
                        {Math.random().toString(16).substring(2, 10).toUpperCase()}
                    </div>
                ))}
              </div>

              {isSSR && (
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[200%] aspect-square bg-[conic-gradient(from_0deg,transparent_0deg,#fbbf2415_20deg,transparent_40deg)] animate-rotate-slow"></div>
              )}
           </div>

           {/* 立繪層 (中間層) */}
           <div className={`absolute inset-0 z-0 flex items-center justify-center transition-all duration-700 ${isGlitching ? 'scale-110 opacity-40 blur-lg' : 'scale-100 opacity-100'}`}>
              <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_0%,#020617_90%)] z-10"></div>
              {hasFullArt ? (
                <img 
                  src={currentChar.fullArt} 
                  alt={currentChar.name}
                  className="w-full h-full object-contain md:object-cover scale-100 animate-ken-burns drop-shadow-[0_0_80px_rgba(0,0,0,0.9)] opacity-80"
                />
              ) : (
                <div className="flex flex-col items-center gap-8">
                  <span className="text-[120px] drop-shadow-[0_0_60px_rgba(255,255,255,0.7)] animate-bounce">{currentChar.emoji}</span>
                  <div className="w-64 h-1 bg-cyan-500/20 relative overflow-hidden">
                     <div className="absolute inset-0 bg-cyan-500/60 animate-shimmer"></div>
                  </div>
                </div>
              )}
           </div>

           {/* 文字資訊與 UI (最前端) */}
           <div className={`relative z-20 w-full h-full flex flex-col items-center justify-end pb-32 transition-all duration-500 ${isGlitching ? 'opacity-0 scale-95' : 'opacity-100 scale-100'}`}>
              <div className="flex flex-col items-center gap-4 text-center px-6">
                <div className={`px-8 py-2 scifi-clip scifi-border text-[11px] font-black text-white uppercase tracking-[0.5em] shadow-2xl animate-in slide-in-from-bottom duration-700 delay-100 overflow-hidden relative ${
                  currentChar.rarity === 'SSR' ? 'bg-amber-600/40 border-amber-500' :
                  currentChar.rarity === 'SR' ? 'bg-purple-600/40 border-purple-500' : 'bg-blue-600/40'
                }`}>
                  <div className="absolute inset-0 bg-[linear-gradient(110deg,transparent,45%,rgba(255,255,255,0.6),55%,transparent)] bg-[length:200%_100%] animate-shimmer opacity-40"></div>
                  {currentChar.rarity} CLASS
                </div>
                
                <h2 className={`text-6xl font-black text-white tracking-tighter italic uppercase drop-shadow-[0_0_30px_rgba(255,255,255,0.3)] animate-in slide-in-from-bottom duration-700 delay-200 ${isSSR ? 'text-amber-400' : ''}`}>
                  {currentChar.name}
                </h2>

                <div className="mt-8 flex flex-col items-center gap-2 animate-in fade-in duration-1000 delay-500">
                   <div className="w-1 h-12 bg-gradient-to-b from-cyan-500/50 to-transparent"></div>
                   <p className="text-cyan-400/80 text-[10px] font-black uppercase tracking-[0.6em] animate-pulse mono">OBSERVATION_CONTINUE_READY</p>
                </div>
              </div>
           </div>
           
           {/* 底部操作與進度資訊 */}
           <div className="absolute bottom-10 inset-x-0 z-30 flex flex-col items-center gap-4 px-8">
              <div className="w-full flex items-center justify-between mb-2">
                <div className="h-[1px] flex-1 bg-gradient-to-r from-transparent to-cyan-500/30"></div>
                <span className="text-[9px] font-mono text-slate-500 uppercase tracking-[0.5em] font-black mx-4">
                  DATA_FRAGMENT {currentIndex + 1} / {resultsQueue.length}
                </span>
                <div className="h-[1px] flex-1 bg-gradient-to-l from-transparent to-cyan-500/30"></div>
              </div>
              
              <button 
                onClick={(e) => { e.stopPropagation(); onFinish(resultsQueue); }}
                className="pointer-events-auto px-8 py-2 bg-white/5 hover:bg-white/10 text-slate-500 hover:text-white text-[9px] font-black rounded-sm scifi-border uppercase tracking-widest transition-all active:scale-95 backdrop-blur-sm mono"
              >
                // TERMINATE_OBSERVATION_SKIP
              </button>
           </div>
        </div>
      )}
    </div>
  );
};

export default GachaSystem;
