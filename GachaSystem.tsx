
import React, { useRef, useEffect, useState, useCallback, useMemo } from 'react';
import { Entity, GachaState, PoolType } from './types';
import { Character, CHARACTERS } from './registryCharacters';
import { SUMMON_COST_SINGLE, SUMMON_COST_TEN } from './constants';
import { drawObservation } from './summonEffects';
import { drawTenObservation, loadTenObservationArt, TEN_FLIGHT_TIME, TEN_OVERVIEW_TIME } from './summonTenEffects';
import { CharacterMotionVideo } from './CharacterMotionVideo';

interface GachaSystemProps {
  onSummonTrigger: (count: number) => Character[] | undefined;
  diamonds: number;
  onFinish: (results: Character[]) => void;
  activePool: PoolType;
  onStateChange?: (state: GachaState) => void;
}

const GACHA_CHARGE_TIME = 1000; // 1秒蓄力
const FLIGHT_TIME = 350;
const IMPACT_TIME = { R: 650, SR: 790, SSR: 980 };
const STATIC_IMPACT_TIME = 300;
const FEATURED_DURATION = 6000;
const FEATURED_CROSSFADE = 300;
const upCharacterIds = ['schrodinger_ssr', 'bohr_ssr', 'heisenberg_ssr'];
const upCharacters = upCharacterIds.map(id => CHARACTERS.find(character => character.id === id)!);

const GachaSystem: React.FC<GachaSystemProps> = ({ onSummonTrigger, diamonds, onFinish, activePool, onStateChange }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const observationBall = useRef<Entity>({ pos: { x: 0, y: 0 }, vel: { x: 0, y: 0 }, radius: 11 });
  const stageRef = useRef<HTMLDivElement>(null);
  const transitionTimer = useRef<number | null>(null);
  const pullStarted = useRef(false);
  const finished = useRef(false);
  const revealPressed = useRef(false);
  const reduceMotion = useMemo(() => window.matchMedia('(prefers-reduced-motion: reduce)'), []);
  const [state, setState] = useState<GachaState>(GachaState.IDLE);
  const [resultsQueue, setResultsQueue] = useState<Character[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  
  // 活動池輪播相關
  const [featuredIndex, setFeaturedIndex] = useState(0);
  const [outgoingIndex, setOutgoingIndex] = useState<number | null>(null);
  const [crossfading, setCrossfading] = useState(false);

  const [isCharging, setIsCharging] = useState(false);
  const chargeStartRef = useRef<number | null>(null);

  const flightStartedAt = useRef<number | null>(null);
  const impactStartedAt = useRef<number | null>(null);
  const preloadedImages = useRef<Record<string, HTMLImageElement>>({});

  const maxRarityInPull = useMemo(() => {
    if (resultsQueue.length === 0) return 'R';
    if (resultsQueue.some(r => r.rarity === 'SSR')) return 'SSR';
    if (resultsQueue.some(r => r.rarity === 'SR')) return 'SR';
    return 'R';
  }, [resultsQueue]);
  const tenPull = resultsQueue.length === 10;
  const impactDuration = tenPull ? TEN_OVERVIEW_TIME : IMPACT_TIME[maxRarityInPull];
  const tenArt = useRef<HTMLImageElement[]>([]);

  // 通知狀態變化
  useEffect(() => {
    onStateChange?.(state);
  }, [state, onStateChange]);

  // 活動池輪播定時器
  useEffect(() => {
    if (state !== GachaState.IDLE || activePool !== PoolType.EVENT) return;
    const timer = window.setTimeout(() => {
      setCrossfading(true);
      setOutgoingIndex(featuredIndex);
      setFeaturedIndex((featuredIndex + 1) % upCharacters.length);
    }, FEATURED_DURATION - FEATURED_CROSSFADE);
    return () => window.clearTimeout(timer);
  }, [state, activePool, featuredIndex]);

  useEffect(() => {
    if (outgoingIndex === null) return;
    const timer = window.setTimeout(() => setCrossfading(false), FEATURED_CROSSFADE);
    return () => window.clearTimeout(timer);
  }, [outgoingIndex]);

  useEffect(() => () => {
    if (transitionTimer.current !== null) window.clearTimeout(transitionTimer.current);
  }, []);

  useEffect(() => {
    if (state === GachaState.READY || state === GachaState.SHOWCASE) {
      stageRef.current?.focus({ preventScroll: true });
    }
  }, [state]);

  const finish = useCallback(() => {
    if (finished.current) return;
    finished.current = true;
    onFinish(resultsQueue);
  }, [onFinish, resultsQueue]);

  const handleHit = useCallback((time: number) => {
    if (impactStartedAt.current !== null) return;
    impactStartedAt.current = time;
    setState(GachaState.HIT);
    transitionTimer.current = window.setTimeout(() => {
      transitionTimer.current = null;
      if (resultsQueue.length === 1) finish();
      else setState(GachaState.SHOWCASE);
    }, reduceMotion.matches && !tenPull ? STATIC_IMPACT_TIME : impactDuration);
  }, [finish, impactDuration, reduceMotion, resultsQueue.length, tenPull]);

  const fireBall = useCallback((time: number) => {
    if (flightStartedAt.current !== null) return;
    flightStartedAt.current = time;
    setIsCharging(false);
    chargeStartRef.current = null;
    setState(GachaState.IN_FLIGHT);
  }, []);

  const handleShowcaseNext = useCallback(() => {
    if (state !== GachaState.SHOWCASE || transitionTimer.current !== null || finished.current) return;
    if (currentIndex + 1 >= resultsQueue.length) {
      finish();
      return;
    }
    setCurrentIndex(prev => prev + 1);
    transitionTimer.current = window.setTimeout(() => {
      transitionTimer.current = null;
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
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    let width = 0;
    let height = 0;
    let animation = 0;
    const resize = () => {
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      const ratio = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    };
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    resize();

    const update = (time: number) => {
      const reduced = reduceMotion.matches;
      const charge = chargeStartRef.current === null ? 0 : Math.min(1, (time - chargeStartRef.current) / GACHA_CHARGE_TIME);
      const flight = flightStartedAt.current === null ? null :
        Math.min(1, (time - flightStartedAt.current) / (tenPull ? (reduced ? 120 : TEN_FLIGHT_TIME) : (reduced ? 260 : FLIGHT_TIME)));
      const impact = impactStartedAt.current === null ? null :
        Math.min(1, (time - impactStartedAt.current) / (reduced && !tenPull ? STATIC_IMPACT_TIME : impactDuration));

      if (tenPull) {
        drawTenObservation(ctx, width, height, tenArt.current, resultsQueue, time, Math.max(0, charge),
          reduced && impact === null ? null : flight, impact, reduced, maxRarityInPull, observationBall.current);
      } else {
        drawObservation(ctx, width, height, { time, charge: Math.max(0, charge), flight, impact,
          rarity: maxRarityInPull, eventPool: activePool === PoolType.EVENT, reduced }, observationBall.current);
      }
      if (state === GachaState.READY && charge >= 1) fireBall(time);
      if (state === GachaState.IN_FLIGHT && flight === 1) handleHit(time);
      animation = requestAnimationFrame(update);
    };
    animation = requestAnimationFrame(update);
    return () => {
      cancelAnimationFrame(animation);
      observer.disconnect();
    };
  }, [state, handleHit, fireBall, reduceMotion, maxRarityInPull, activePool, impactDuration, resultsQueue, tenPull]);

  const startSummon = (count: number) => {
    if (pullStarted.current) return;
    pullStarted.current = true;
    const res = onSummonTrigger(count);
    if (!res) pullStarted.current = false;
    if (res) {
      if (res.length === 10 && tenArt.current.length === 0) tenArt.current = loadTenObservationArt();
      res.forEach(char => {
        if (char.fullArt && !preloadedImages.current[char.id]) {
          const img = new Image();
          img.src = char.fullArt;
          preloadedImages.current[char.id] = img;
        }
      });
      setResultsQueue(res);
      setCurrentIndex(0);
      flightStartedAt.current = null;
      impactStartedAt.current = null;
      setState(GachaState.READY);
    }
  };

  const currentChar = resultsQueue[currentIndex];
  const nextFeaturedIndex = (featuredIndex + 1) % upCharacters.length;
  const featuredLayers = upCharacters.flatMap((character, index) => {
    if (index === featuredIndex) return [{ character, role: 'current' }];
    if (index === outgoingIndex) return [{ character, role: 'outgoing' }];
    if (index === nextFeaturedIndex) return [{ character, role: 'next' }];
    return [];
  });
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
        <div className="summon-idle allow-scroll-y"
          style={{ '--featured-crossfade': `${FEATURED_CROSSFADE}ms` } as React.CSSProperties}>
          {eventPool && (
            <div className="summon-featured-background" aria-hidden="true">
              {featuredLayers.map(({ character, role }) => (
                <div key={character.id} className="summon-featured-layer" data-role={role}>
                  {character.fullArt && <img className="summon-featured-art" src={character.fullArt} alt="" />}
                  {(role !== 'outgoing' || crossfading) && (
                    <CharacterMotionVideo id={character.id} active={role !== 'next'} bufferBeforeShowing />
                  )}
                </div>
              ))}
            </div>
          )}
          <div className="summon-idle-scene">
            <h2>{eventPool ? '特異點觀測' : '全域觀測'}</h2>
            {eventPool && (
              <div className="summon-featured-copy">
                <div className="summon-featured-intros">
                  {featuredLayers.map(({ character, role }) => (
                    <div key={character.id} className="summon-featured-intro" data-role={role} aria-hidden={role !== 'current'}>
                      <span>UP</span>
                      <strong>{character.name}</strong>
                      <p>{character.description}</p>
                    </div>
                  ))}
                </div>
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
        <div className="summon-reveal" data-rarity={currentChar.rarity}>
          <div className="summon-reveal-art">
            <span aria-hidden="true">{currentChar.emoji}</span>
            {currentChar.fullArt && <img key={currentIndex} src={currentChar.fullArt} alt="" onError={event => { event.currentTarget.hidden = true; }} />}
          </div>
          <div className="summon-portrait-footer allow-scroll-y">
            <div className="summon-portrait-copy" aria-live="polite">
              <span className="summon-portrait-rank">{currentChar.rarity} CLASS</span>
              <strong>{currentChar.name}</strong>
              <span className="summon-portrait-description"><span>能力</span> {currentChar.description}</span>
            </div>
            <div className="summon-reveal-actions">
              <p>{currentIndex + 1} / {resultsQueue.length}</p>
              <button type="button" className="summon-reveal-skip menu-raster-control menu-control menu-secondary"
                onClick={event => { event.stopPropagation(); finish(); }}>跳過揭曉</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default GachaSystem;
