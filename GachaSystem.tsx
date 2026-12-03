
import { LoadingImage } from './LoadingImage';
import React, { useRef, useEffect, useState, useCallback, useMemo } from 'react';
import { Entity, GachaState, PoolType } from './types';
import { CHARACTERS, type SummonResult } from './registryCharacters';
import { SUMMON_COST_SINGLE, SUMMON_COST_TEN } from './constants';
import { drawWaveObservation, loadObservationArt, SINGLE_FLIGHT_TIME, TEN_FLIGHT_TIME, TEN_OVERVIEW_TIME } from './summonTenEffects';
import { CharacterMotionVideo } from './CharacterMotionVideo';
import { SummonCardBadge, SummonPortraitArt, SummonQuoteScreen, SummonRarityBadge, SummonSkipButton, summonQuote, summonScanDuration, SUMMON_QUOTE_FLASH_MS, SUMMON_QUOTE_READ_MS } from './SummonPortraitReveal';

interface GachaSystemProps {
  onSummonTrigger: (count: number) => SummonResult[] | undefined;
  diamonds: number;
  onFinish: (results: SummonResult[], skipped?: boolean) => void;
  activePool: PoolType;
  onStateChange?: (state: GachaState) => void;
  preparing: boolean;
  onOpeningVideoReady: () => void;
}

const GACHA_CHARGE_TIME = 1000; // 1秒蓄力
const IMPACT_TIME = { R: 650, SR: 790, SSR: 980 };
const STATIC_IMPACT_TIME = 300;
const FEATURED_DURATION = 6000;
const FEATURED_CROSSFADE = 300;
const upCharacterIds = ['schrodinger_ssr', 'bohr_ssr', 'heisenberg_ssr'];
const upCharacters = upCharacterIds.map(id => CHARACTERS.find(character => character.id === id)!);

export const firstFeaturedPortrait = upCharacters[0].fullArt;

const GachaSystem: React.FC<GachaSystemProps> = ({ onSummonTrigger, diamonds, onFinish, activePool, onStateChange, preparing, onOpeningVideoReady }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const observationBall = useRef<Entity>({ pos: { x: 0, y: 0 }, vel: { x: 0, y: 0 }, radius: 11 });
  const stageRef = useRef<HTMLDivElement>(null);
  const transitionTimer = useRef<number | null>(null);
  const pullStarted = useRef(false);
  const finished = useRef(false);
  const usedFirstSkip = useRef(false);
  const revealPressed = useRef(false);
  const reduceMotion = useMemo(() => window.matchMedia('(prefers-reduced-motion: reduce)'), []);
  const [state, setState] = useState<GachaState>(GachaState.IDLE);
  const [resultsQueue, setResultsQueue] = useState<SummonResult[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [quote, setQuote] = useState<string>();
  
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
  const observing = state !== GachaState.IDLE && state !== GachaState.SHOWCASE;
  const impactDuration = tenPull ? TEN_OVERVIEW_TIME : IMPACT_TIME[maxRarityInPull];
  const observationArt = useRef<HTMLImageElement[]>([]);

  // 通知狀態變化
  useEffect(() => {
    onStateChange?.(state);
  }, [state, onStateChange]);

  // 活動池輪播定時器
  useEffect(() => {
    if (preparing || state !== GachaState.IDLE || activePool !== PoolType.EVENT) return;
    const timer = window.setTimeout(() => {
      setCrossfading(true);
      setOutgoingIndex(featuredIndex);
      setFeaturedIndex((featuredIndex + 1) % upCharacters.length);
    }, FEATURED_DURATION - FEATURED_CROSSFADE);
    return () => window.clearTimeout(timer);
  }, [state, activePool, featuredIndex, preparing]);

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

  const finish = useCallback((skipped = false) => {
    if (finished.current) return;
    finished.current = true;
    if (transitionTimer.current !== null) {
      window.clearTimeout(transitionTimer.current);
      transitionTimer.current = null;
    }
    onFinish(resultsQueue, skipped);
  }, [onFinish, resultsQueue]);

  const beginShowcase = useCallback((index: number) => {
    const character = resultsQueue[index];
    const quoteText = summonQuote(character);
    const single = resultsQueue.length === 1;
    const reduced = reduceMotion.matches;
    if (single && !quoteText) {
      finish();
      return;
    }
    setCurrentIndex(index);
    setQuote(quoteText);
    setState(GachaState.SHOWCASE);
    const startPortrait = () => {
      if (single) {
        finish();
        return;
      }
      setQuote(undefined);
      stageRef.current?.focus({ preventScroll: true });
      transitionTimer.current = window.setTimeout(() => {
        transitionTimer.current = null;
      }, reduced ? 80 : summonScanDuration[character.rarity]);
    };
    if (quoteText) {
      transitionTimer.current = window.setTimeout(startPortrait,
        SUMMON_QUOTE_READ_MS + (reduced ? 0 : SUMMON_QUOTE_FLASH_MS));
    } else {
      startPortrait();
    }
  }, [finish, reduceMotion, resultsQueue]);

  const skip = () => {
    if (finished.current) return;
    const newSsrIndex = resultsQueue.findIndex(result => result.isNew && result.rarity === 'SSR');
    const passedNewSsrQuote = state === GachaState.SHOWCASE &&
      (currentIndex > newSsrIndex || (currentIndex === newSsrIndex && !quote));
    if (usedFirstSkip.current || newSsrIndex === -1 || passedNewSsrQuote) {
      finish(true);
      return;
    }
    usedFirstSkip.current = true;
    if (state === GachaState.SHOWCASE && currentIndex === newSsrIndex && quote) return;
    if (transitionTimer.current !== null) {
      window.clearTimeout(transitionTimer.current);
      transitionTimer.current = null;
    }
    impactStartedAt.current ??= performance.now();
    beginShowcase(newSsrIndex);
  };

  const handleHit = useCallback((time: number) => {
    if (impactStartedAt.current !== null) return;
    impactStartedAt.current = time;
    setState(GachaState.HIT);
    transitionTimer.current = window.setTimeout(() => {
      transitionTimer.current = null;
      beginShowcase(0);
    }, reduceMotion.matches && !tenPull ? STATIC_IMPACT_TIME : impactDuration);
  }, [beginShowcase, impactDuration, reduceMotion, tenPull]);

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
    beginShowcase(currentIndex + 1);
  }, [state, currentIndex, resultsQueue.length, finish, beginShowcase]);
  const handlePointerDown = () => {
    revealPressed.current = state === GachaState.SHOWCASE && transitionTimer.current === null;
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
    if (!observing) return;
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
      const pixelWidth = Math.round(width * ratio);
      const pixelHeight = Math.round(height * ratio);
      // Assigning canvas dimensions clears its backing surface, even at the same size.
      if (canvas.width !== pixelWidth) canvas.width = pixelWidth;
      if (canvas.height !== pixelHeight) canvas.height = pixelHeight;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    };
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    resize();

    const update = (time: number) => {
      const reduced = reduceMotion.matches;
      const charge = chargeStartRef.current === null ? 0 : Math.min(1, (time - chargeStartRef.current) / GACHA_CHARGE_TIME);
      const flight = flightStartedAt.current === null ? null :
        Math.min(1, (time - flightStartedAt.current) / (reduced ? 120 : tenPull ? TEN_FLIGHT_TIME : SINGLE_FLIGHT_TIME));
      const impact = impactStartedAt.current === null ? null : time - impactStartedAt.current;

      drawWaveObservation(ctx, width, height, observationArt.current, resultsQueue, time, Math.max(0, charge),
        reduced && impact === null ? null : flight, impact, reduced, maxRarityInPull, observationBall.current);
      if (flight === null && charge >= 1) fireBall(time);
      if (flight === 1 && impact === null) handleHit(time);
      animation = requestAnimationFrame(update);
    };
    animation = requestAnimationFrame(update);
    return () => {
      cancelAnimationFrame(animation);
      observer.disconnect();
    };
  }, [observing, handleHit, fireBall, reduceMotion, maxRarityInPull, resultsQueue, tenPull]);

  const startSummon = (count: number) => {
    if (pullStarted.current) return;
    pullStarted.current = true;
    const res = onSummonTrigger(count);
    if (!res) pullStarted.current = false;
    if (res) {
      if (observationArt.current.length === 0) observationArt.current = loadObservationArt();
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
      aria-label={quote ? 'SSR 台詞前導' : state === GachaState.SHOWCASE ? '按 Enter 或空白鍵繼續揭曉' : '長按空白鍵啟動量子觀測'}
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
                  {character.fullArt && <LoadingImage className="summon-featured-art" src={character.fullArt} alt="" />}
                  {(!preparing || role === 'current') && (role !== 'outgoing' || crossfading) && (
                    <CharacterMotionVideo id={character.id} active={!preparing && role !== 'next'} bufferBeforeShowing
                      onPrepared={preparing && role === 'current' ? onOpeningVideoReady : undefined} />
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
              onClick={() => startSummon(1)}>單次觀測 <span className="summon-cost"><span className="menu-icon menu-icon--particle" aria-hidden="true" />{SUMMON_COST_SINGLE.toLocaleString()}<span className="sr-only">觀測粒子</span></span></button>
            <button type="button" disabled={diamonds < SUMMON_COST_TEN}
              className="archive-action menu-raster-control menu-control menu-secondary"
              onClick={() => startSummon(10)}>十連觀測 <span className="summon-cost"><span className="menu-icon menu-icon--particle" aria-hidden="true" />{SUMMON_COST_TEN.toLocaleString()}<span className="sr-only">觀測粒子</span></span></button>
            {diamonds < SUMMON_COST_SINGLE && <p>觀測粒子不足</p>}
          </div>
        </div>
      )}

      {state === GachaState.READY && !isCharging && (
        <p className="summon-hold">長按畫面啟動量子觀測</p>
      )}

      {(state === GachaState.IN_FLIGHT || state === GachaState.HIT) && <SummonSkipButton onSkip={skip} floating />}
      {quote && <SummonQuoteScreen key={currentIndex} quote={quote} onSkip={skip} />}

      {state === GachaState.SHOWCASE && currentChar && !quote && (
        <div key={currentIndex} className="summon-reveal" data-rarity={currentChar.rarity}>
          <SummonPortraitArt character={currentChar} />
          {currentChar.isNew && <SummonCardBadge />}
          <div className="summon-portrait-footer allow-scroll-y">
            <div className="summon-portrait-copy" aria-live="polite">
              <SummonRarityBadge rarity={currentChar.rarity} />
              <strong>{currentChar.name}</strong>
              <span className="summon-portrait-description"><span>能力</span> {currentChar.description}</span>
            </div>
            <div className="summon-reveal-actions">
              <p>{currentIndex + 1} / {resultsQueue.length}</p>
              <SummonSkipButton onSkip={skip} />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default GachaSystem;
