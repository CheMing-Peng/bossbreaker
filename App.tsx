
import { LoadingStatus, prepareImages } from './LoadingStatus';
import { firstFeaturedPortrait } from './GachaSystem';
import { LoadingImage } from './LoadingImage';
import React, { useState, useCallback, useRef, useEffect, useLayoutEffect, useMemo } from 'react';
import GameContainer, { type BattleGameControls } from './GameContainer';
import GMPanel from './GMPanel';
import SpaceBackground from './SpaceBackground';
import TutorialSequence from './TutorialSequence';
import SaveCodePanel from './SaveCodePanel';
import type { PortableSave } from './saveCode';
import { GameStatus, Player, PowerUp, SaveData, CharacterCollection, CharacterRecord, BackgroundMode, PoolType } from './types';
import { CHARACTERS, Character } from './registryCharacters';
import type { SummonResult } from './registryCharacters';
import { ALL_POWERUPS } from './registryPowerups';
import { INITIAL_ATTRS, DIAMOND_PER_SCORE, SUMMON_COST_SINGLE, SUMMON_COST_TEN, MAX_BREAKTHROUGH_CARDS, DUPLICATE_REFUND_DIAMONDS } from './constants';
import { CharacterCard, UpgradeCard, SummonOverlay, RosterOverlay } from './UIComponents';

const isMobileTestSite = import.meta.env.MODE === 'mobile-test'
  && [
    'dimensional-war-mobile-261126.toastytarragon32.chatgpt.site',
    'dimensional-war-mobile-boss-261201.pkgo-5188.chatgpt.site',
  ].includes(window.location.hostname);
const isGMMode = (import.meta.env.DEV || isMobileTestSite)
  && new URLSearchParams(window.location.search).get('gm') === '1';
const SAVE_KEY = isGMMode ? 'boss_breaker_save_v1_gm' : 'boss_breaker_save_v1';
const menuWordmark = new URL('./img/menu-wordmark.png', import.meta.url).href;
const openingBackground = new URL('./ui-proposal/assets/story/world-overlap-background.png', import.meta.url).href;
const upgradeBackground = new URL('./img/quantum-upgrade-terminal.png', import.meta.url).href;
const upgradeCardFrame = new URL('./img/quantum-upgrade-card-frame.webp', import.meta.url).href;
const menuBackground = new URL('./img/space-nebula-middle.png', import.meta.url).href;
const menuDeployFrame = new URL('./img/menu-button-red.png', import.meta.url).href;
const menuSecondaryFrame = new URL('./img/menu-button-blue.png', import.meta.url).href;
const summonBackground = new URL('./img/summon-observatory.webp', import.meta.url).href;
const menuWarpFrame = new URL('./img/menu-button-silver.png', import.meta.url).href;
type MenuOverlay = 'review' | 'roster' | 'summon' | 'save';

const menuOverlayTitles: Record<MenuOverlay, string> = {
  review: '重看初始劇情？',
  roster: '代理人檔案庫',
  summon: '進行召喚',
  save: '存檔碼',
};

const App: React.FC = () => {
  const [isLoaded, setIsLoaded] = useState(false);
  const [hasCompletedTutorial, setHasCompletedTutorial] = useState<boolean | null>(null);
  const [isReplayingStory, setIsReplayingStory] = useState(false);
  const showTutorial = hasCompletedTutorial === false || isReplayingStory;
  const [status, setStatus] = useState<GameStatus>(GameStatus.MENU);
  const [showDefeatResult, setShowDefeatResult] = useState(false);
  const [bgMode, setBgMode] = useState<BackgroundMode>(BackgroundMode.IDLE);
  const [warpAlpha, setWarpAlpha] = useState(0);
  const [level, setLevel] = useState(1);
  const [score, setScore] = useState(0);
  const finalScore = useRef(0);
  const settled = useRef(false);
  const upgradeSelected = useRef(false);
  const [deployment, setDeployment] = useState(0);
  const leaveButton = useRef<HTMLButtonElement>(null);
  const [playerState, setPlayerState] = useState<Player | null>(null);
  const [powerUpOptions, setPowerUpOptions] = useState<PowerUp[]>([]);
  const [selectedPowerUp, setSelectedPowerUp] = useState<PowerUp | null>(null);
  const [selectedCharIdx, setSelectedCharIdx] = useState(0);
  const [battleMenu, setBattleMenu] = useState<'options' | 'confirmExit' | null>(null);
  const showConfirmMenu = battleMenu !== null;
  const [startupReady, setStartupReady] = useState(false);
  const [overlayPending, setOverlayPending] = useState(false);
  const [summonVideoReady, setSummonVideoReady] = useState(false);
  const [summonImagesReady, setSummonImagesReady] = useState(false);
  const overlayLoadingRef = useRef<HTMLDivElement>(null);
  const [rosterEntry, setRosterEntry] = useState<Character | null>(null);
  const [menuOverlay, setMenuOverlay] = useState<MenuOverlay | null>(null);
  const [powerUpCounts, setPowerUpCounts] = useState<Record<string, number>>({});
  
  // 核心進入動畫鎖：控制主選單的淡入
  const [hasPlayedEnterAnim, setHasPlayedEnterAnim] = useState(true);

  const [breakthroughs, setBreakthroughs] = useState<Record<string, number>>({});
  const [records, setRecords] = useState<Record<string, CharacterRecord>>({});
  const [diamonds, setDiamonds] = useState(100); 
  const [collection, setCollection] = useState<CharacterCollection>(() => {
    const initial: CharacterCollection = {};
    CHARACTERS.forEach(c => {
      initial[c.id] = c.rarity === 'R' ? 1 : 0;
    });
    return initial;
  });

  const gameRef = useRef<BattleGameControls | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const menuOverlayRef = useRef<HTMLDivElement>(null);
  const menuOverlayTrigger = useRef<HTMLButtonElement>(null);
  const warpTimers = useRef<number[]>([]);
  const isDraggingMenu = useRef(false);
  const startXMenu = useRef(0);
  const scrollLeftStartMenu = useRef(0);

  useEffect(() => () => warpTimers.current.forEach(timer => window.clearTimeout(timer)), []);

  useEffect(() => {
    if (status !== GameStatus.GAMEOVER) {
      setShowDefeatResult(false);
      return;
    }
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const timer = window.setTimeout(() => setShowDefeatResult(true), reduced ? 160 : 320);
    return () => window.clearTimeout(timer);
  }, [status]);

  useLayoutEffect(() => {
    const carousel = scrollRef.current;
    const cardWidth = carousel?.firstElementChild?.clientWidth;
    if (carousel && cardWidth) carousel.scrollLeft = selectedCharIdx * cardWidth;
    // Align after the menu mounts. While it is open, the user controls the scroll position.
  }, [hasCompletedTutorial, showTutorial, status, startupReady]);

  useLayoutEffect(() => {
    if (overlayPending) overlayLoadingRef.current?.focus({ preventScroll: true });
    else if (menuOverlay && menuOverlay !== 'review' && !rosterEntry) menuOverlayRef.current?.focus();
  }, [menuOverlay, overlayPending, rosterEntry]);

  useEffect(() => {
    const handleWheel = (e: WheelEvent) => {
      if (e.ctrlKey) return;
      const target = e.target as HTMLElement;
      if (target.closest('.allow-scroll') || target.closest('.allow-scroll-y')) return;
      e.preventDefault();
    };
    const handleTouchMove = (e: TouchEvent) => {
      if (e.touches.length > 1) return;
      const target = e.target as HTMLElement;
      if (target.closest('.allow-scroll') || target.closest('.allow-scroll-y')) return;
      e.preventDefault();
    };
    window.addEventListener('wheel', handleWheel, { passive: false });
    window.addEventListener('touchmove', handleTouchMove, { passive: false });
    return () => {
      window.removeEventListener('wheel', handleWheel);
      window.removeEventListener('touchmove', handleTouchMove);
    };
  }, []);

  useEffect(() => {
    const saved = localStorage.getItem(SAVE_KEY);
    if (saved) {
      try {
        const data: SaveData = JSON.parse(saved);
        setDiamonds(data.diamonds);
        setCollection(data.collection);
        if (data.breakthroughs) setBreakthroughs(data.breakthroughs);
        if (data.records) setRecords(data.records);
        const completed = data.hasCompletedTutorial === true;
        setHasCompletedTutorial(completed);
        setHasPlayedEnterAnim(completed);
      } catch (e) { 
        console.error("Failed to load save", e); 
        setHasCompletedTutorial(false);
        setHasPlayedEnterAnim(false);
      }
    } else {
      setHasCompletedTutorial(false);
      setHasPlayedEnterAnim(false);
    }
    setIsLoaded(true);
  }, []);

  useEffect(() => {
    if (!isLoaded || hasCompletedTutorial === null) return;
    const data: SaveData = { diamonds, collection, breakthroughs, records, hasCompletedTutorial };
    localStorage.setItem(SAVE_KEY, JSON.stringify(data));
  }, [diamonds, collection, breakthroughs, records, hasCompletedTutorial, isLoaded]);

  const unlockedCharacters = CHARACTERS.filter(c => collection[c.id] > 0);
  const currentChar = unlockedCharacters[selectedCharIdx];

  useEffect(() => {
    if (!isLoaded || hasCompletedTutorial === null || startupReady) return;
    const assets = hasCompletedTutorial
      ? [menuBackground, menuWordmark, currentChar?.fullArt, menuDeployFrame, menuSecondaryFrame]
      : [openingBackground];
    return prepareImages(assets, () => setStartupReady(true), 3000);
  }, [isLoaded, hasCompletedTutorial, startupReady, currentChar?.fullArt]);

  useEffect(() => {
    if (menuOverlay === 'review') return prepareImages([openingBackground]);
  }, [menuOverlay]);

  useEffect(() => {
    if (deployment > 0) return prepareImages([upgradeBackground, upgradeCardFrame]);
  }, [deployment]);

  useEffect(() => {
    if (!overlayPending || menuOverlay !== 'summon') return;
    const cancelImages = prepareImages([summonBackground, firstFeaturedPortrait], () => setSummonImagesReady(true));
    const timer = window.setTimeout(() => setOverlayPending(false), 4000);
    return () => {
      cancelImages();
      window.clearTimeout(timer);
    };
  }, [overlayPending, menuOverlay]);

  useLayoutEffect(() => {
    if (overlayPending && menuOverlay === 'summon' && summonImagesReady && summonVideoReady) setOverlayPending(false);
  }, [overlayPending, menuOverlay, summonImagesReady, summonVideoReady]);

  const onSummonVideoReady = useCallback(() => setSummonVideoReady(true), []);
  const onRosterReady = useCallback(() => setOverlayPending(false), []);
  
  const hasAnyBreakthrough = unlockedCharacters.some(char => {
    const owned = collection[char.id] || 0;
    const stars = breakthroughs[char.id] || 0;
    return owned > (stars + 1) && stars < 3;
  });

  const getRandomPowerUps = useCallback((currentCounts: Record<string, number>) => {
    const available = ALL_POWERUPS.filter(pu => {
      if (!pu.maxSelection) return true;
      const count = currentCounts[pu.id] || 0;
      return count < pu.maxSelection;
    });
    const shuffled = [...available].sort(() => 0.5 - Math.random());
    return shuffled.slice(0, 3);
  }, []);

  const startGame = useCallback(() => {
    if (warpTimers.current.length) return;
    setBgMode(BackgroundMode.WARP);
    const flashTimer = window.setTimeout(() => {
      setWarpAlpha(1);
    }, 1200);

    const battleTimer = window.setTimeout(() => {
      finalScore.current = 0;
      settled.current = false;
      setScore(0);
      setDeployment(previous => previous + 1);
      setLevel(1);
      const char = unlockedCharacters[selectedCharIdx] || unlockedCharacters[0];
      const initialCounts: Record<string, number> = { ...char.startingUpgrades };
      setPowerUpCounts(initialCounts);

      const initialPlayer: Player = {
        pos: { x: 250, y: 0 },
        hp: 100,
        maxHp: 100,
        ballCooldowns: [],
        chargeLevel: 0,
        burstEnergy: 0, 
        invincibilityTimer: 0,
        healFlashTimer: 0,
        attrs: { ...INITIAL_ATTRS, burstType: char.burstType, collisionHeal: 0, burstEfficiency: 0 }
      };
      
      const stars = breakthroughs[char.id] || 0;
      char.init(initialPlayer, stars);
      setPlayerState(initialPlayer);
      
      setBgMode(BackgroundMode.BATTLE);
      setStatus(GameStatus.PLAYING);
      setBattleMenu(null);
      
      warpTimers.current = [window.setTimeout(() => {
        setWarpAlpha(0);
        warpTimers.current = [];
      }, 100)];
    }, 1700);
    warpTimers.current = [flashTimer, battleTimer];
  }, [selectedCharIdx, unlockedCharacters, breakthroughs]);

  const backToMenu = useCallback(() => {
    setBgMode(BackgroundMode.IDLE);
    setStatus(GameStatus.MENU);
    setPlayerState(null);
    setBattleMenu(null);
    setPowerUpCounts({});
  }, []);

  const handleLevelWin = useCallback((finalPlayer: Player) => {
    if (settled.current) return;
    upgradeSelected.current = false;
    setPlayerState(finalPlayer);
    setPowerUpOptions(getRandomPowerUps(powerUpCounts));
    setStatus(GameStatus.SELECTING_POWERUP);
  }, [getRandomPowerUps, powerUpCounts]);

  const handleGameOver = useCallback(() => {
    if (settled.current) return;
    settled.current = true;
    const score = finalScore.current;
    const earnedDiamonds = Math.floor(score / DIAMOND_PER_SCORE);
    setDiamonds(prev => prev + earnedDiamonds);
    
    if (currentChar) {
      setRecords(prev => {
        const existing = prev[currentChar.id] || { highScore: 0, highLevel: 0 };
        return {
          ...prev,
          [currentChar.id]: {
            highScore: Math.max(existing.highScore, score),
            highLevel: Math.max(existing.highLevel, level)
          }
        };
      });
    }

    setStatus(GameStatus.GAMEOVER);
  }, [level, currentChar]);

  const selectPowerUp = (pu: PowerUp) => {
    if (status !== GameStatus.SELECTING_POWERUP || !playerState || upgradeSelected.current) return;
    upgradeSelected.current = true;
    setSelectedPowerUp(pu);
  };

  useEffect(() => {
    if (status !== GameStatus.SELECTING_POWERUP || !playerState || !selectedPowerUp) return;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const timer = window.setTimeout(() => {
      const newState = { ...playerState, attrs: { ...playerState.attrs } };
      selectedPowerUp.effect(newState);
      setPowerUpCounts(prev => ({ ...prev, [selectedPowerUp.id]: (prev[selectedPowerUp.id] || 0) + 1 }));
      setPlayerState(newState);
      setLevel(prev => prev + 1);
      setSelectedPowerUp(null);
      setStatus(GameStatus.PLAYING);
    }, reducedMotion ? 120 : 380);
    return () => window.clearTimeout(timer);
  }, [playerState, selectedPowerUp, status]);

  const handleSummon = (count: number, poolType: PoolType = PoolType.STANDARD) => {
    const cost = count === 1 ? SUMMON_COST_SINGLE : SUMMON_COST_TEN;
    if (diamonds < cost) return;
    const results: Character[] = [];
    let refundTotal = 0;

    const upIds = ['schrodinger_ssr', 'bohr_ssr', 'heisenberg_ssr'];

    for (let i = 0; i < count; i++) {
      let rarity: 'R' | 'SR' | 'SSR' = 'R';
      const rand = Math.random() * 100;
      
      if (count === 10 && i === 9 && results.every(r => r.rarity === 'R')) {
        rarity = 'SR';
      } else {
        if (rand < 5) rarity = 'SSR';
        else if (rand < 25) rarity = 'SR';
      }

      const pool = CHARACTERS.filter(c => c.rarity === rarity);
      let character: Character;

      if (rarity === 'SSR' && poolType === PoolType.EVENT) {
        const subRand = Math.random() * 5.0; 
        if (subRand < 4.5) {
          const upIdx = Math.floor(Math.random() * upIds.length);
          character = CHARACTERS.find(c => c.id === upIds[upIdx])!;
        } else {
          const nonUpPool = pool.filter(c => !upIds.includes(c.id));
          character = nonUpPool.length > 0 
            ? nonUpPool[Math.floor(Math.random() * nonUpPool.length)]
            : pool[Math.floor(Math.random() * pool.length)];
        }
      } else {
        character = pool[Math.floor(Math.random() * pool.length)];
      }
      
      results.push(character);
    }

    const next = { ...collection };
    const awarded: SummonResult[] = results.map(character => {
      const owned = next[character.id] || 0;
      const refundDiamonds = owned >= MAX_BREAKTHROUGH_CARDS ? DUPLICATE_REFUND_DIAMONDS : 0;
      if (refundDiamonds) refundTotal += refundDiamonds;
      else next[character.id] = owned + 1;
      return { ...character, isNew: owned === 0, refundDiamonds };
    });
    setCollection(next);
    setDiamonds(prev => prev - cost + refundTotal);
    return awarded;
  };

  const performBreakthrough = (id: string) => {
    const cardsOwned = collection[id] || 0;
    const currentStars = breakthroughs[id] || 0;
    if (cardsOwned > currentStars + 1 && currentStars < 3) {
      setBreakthroughs(prev => ({ ...prev, [id]: currentStars + 1 }));
      return true;
    }
    return false;
  };

  const handleScroll = () => {
    if (!scrollRef.current || bgMode === BackgroundMode.WARP) return;
    const container = scrollRef.current;
    const cardWidth = container.firstElementChild?.clientWidth;
    if (!cardWidth) return;
    const centerIdx = Math.round(container.scrollLeft / cardWidth);
    if (centerIdx !== selectedCharIdx && centerIdx >= 0 && centerIdx < unlockedCharacters.length) {
      setSelectedCharIdx(centerIdx);
    }
  };

  const onMouseDownMenu = (e: React.MouseEvent) => {
    if (!scrollRef.current) return;
    isDraggingMenu.current = true;
    startXMenu.current = e.pageX - scrollRef.current.offsetLeft;
    scrollLeftStartMenu.current = scrollRef.current.scrollLeft;
  };

  const onMouseMoveMenu = (e: React.MouseEvent) => {
    if (!isDraggingMenu.current || !scrollRef.current) return;
    e.preventDefault();
    const x = e.pageX - scrollRef.current.offsetLeft;
    const walk = (x - startXMenu.current) * 2;
    scrollRef.current.scrollLeft = scrollLeftStartMenu.current - walk;
  };

  const stopDraggingMenu = () => {
    isDraggingMenu.current = false;
  };

  const onTutorialComplete = useCallback(() => {
    setBgMode(BackgroundMode.IDLE);
    setHasCompletedTutorial(true);
    setIsReplayingStory(false);
    setHasPlayedEnterAnim(false);
    setTimeout(() => {
      setHasPlayedEnterAnim(true);
    }, 3000);
  }, []);

  const triggerReviewStory = useCallback(() => {
    setMenuOverlay(null);
    setIsReplayingStory(true);
    setHasPlayedEnterAnim(false);
  }, []);

  const openMenuOverlay = (overlay: MenuOverlay, trigger: HTMLButtonElement, character: Character | null = null) => {
    menuOverlayTrigger.current = trigger;
    setRosterEntry(character);
    if (overlay === 'summon') {
      setSummonImagesReady(false);
      setSummonVideoReady(false);
    }
    if (overlay === 'summon' || overlay === 'roster') setOverlayPending(true);
    setMenuOverlay(overlay);
  };

  const closeMenuOverlay = () => {
    setOverlayPending(false);
    setMenuOverlay(null);
    setRosterEntry(null);
    requestAnimationFrame(() => menuOverlayTrigger.current?.focus({ preventScroll: true }));
  };

  const restoreSaveCode = (save: PortableSave) => {
    const restored: SaveData = { ...save, records };
    localStorage.setItem(SAVE_KEY, JSON.stringify(restored));
    setDiamonds(save.diamonds);
    setCollection(save.collection);
    setBreakthroughs(save.breakthroughs);
    setSelectedCharIdx(0);
    if (scrollRef.current) scrollRef.current.scrollLeft = 0;
    setHasCompletedTutorial(save.hasCompletedTutorial === true);
    if (!save.hasCompletedTutorial) {
      setHasPlayedEnterAnim(false);
      closeMenuOverlay();
    }
  };

  const resetGMSave = () => {
    if (!isGMMode || !window.confirm('確定重置 GM 進度？這會清除 GM 的觀測粒子、角色、突破、戰績及教學進度，並結束目前的戰局。')) return;
    try {
      localStorage.removeItem(SAVE_KEY);
    } catch {
      window.alert('重置失敗。請確認瀏覽器允許此網站儲存資料。');
      return;
    }
    window.location.reload();
  };

  const resumeBattle = () => {
    setBattleMenu(null);
    requestAnimationFrame(() => leaveButton.current?.focus());
  };

  const onMenuOverlayKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape' && battleMenu === 'confirmExit') setBattleMenu('options');
    if (event.key === 'Escape' && battleMenu === 'options') resumeBattle();
    if (event.key === 'Escape' && (menuOverlay === 'review' || menuOverlay === 'save')) closeMenuOverlay();
    if (event.key !== 'Tab') return;
    const controls = [...event.currentTarget.querySelectorAll<HTMLElement>('button:not(:disabled), input:not(:disabled), textarea:not(:disabled), [href], [tabindex="0"]')]
      .filter(element => !element.closest('[inert]') && element.getClientRects().length > 0);
    const first = controls[0];
    const last = controls.at(-1);
    if (!first || !last) {
      event.preventDefault();
    } else if (event.shiftKey && (document.activeElement === first || document.activeElement === event.currentTarget)) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  };

  useLayoutEffect(() => {
    if (startupReady) document.getElementById("startup-loading")?.remove();
  }, [startupReady]);

  if (!isLoaded || hasCompletedTutorial === null || !startupReady) return null;

  return (
    <div className="fixed inset-0 bg-slate-900 flex justify-center items-center overflow-hidden font-sans select-none">
      <div className="relative w-full h-full max-w-[500px] bg-slate-950 shadow-2xl overflow-hidden flex flex-col border-x border-slate-800">
        
        <SpaceBackground mode={bgMode} paused={status === GameStatus.PLAYING && showConfirmMenu} />

        <div 
          className="warp-flash absolute inset-0 pointer-events-none z-[250]"
          data-active={warpAlpha > 0}
        />

        {/* 教學層 (絕對定位覆蓋) */}
        {showTutorial && (
          <div className="absolute inset-0 z-[100]">
            <TutorialSequence 
              bgMode={bgMode}
              onComplete={onTutorialComplete} 
              onSetBgMode={setBgMode}
            />
          </div>
        )}

        {/* 遊戲/主選單層 */}
        {!showTutorial && status === GameStatus.MENU && (
          <div className={`main-menu relative z-10 flex-1 text-center ${!hasPlayedEnterAnim ? 'animate-menu-enter' : ''}`}>
            <link rel="preload" as="image" href={menuWarpFrame} />
            
            <div className="menu-scroll allow-scroll-y" inert={menuOverlay !== null}>
              <div className="menu-content">
                {menuOverlay !== 'summon' && menuOverlay !== 'roster' && (
                  <div className="menu-utility">
                    <div className="menu-diamonds menu-frame" aria-label={`觀測粒子餘額 ${diamonds.toLocaleString()}`}><span className="menu-icon menu-icon--particle" aria-hidden="true" />{diamonds.toLocaleString()}</div>
                    <div className="menu-utility-actions">
                      <button
                        type="button"
                        onClick={event => openMenuOverlay('review', event.currentTarget)}
                        disabled={bgMode === BackgroundMode.WARP}
                        className="menu-target menu-utility-button"
                      >
                        <span className="menu-icon menu-icon--film" aria-hidden="true" />
                        回顧劇情
                      </button>
                      <button
                        type="button"
                        aria-label="存檔碼"
                        title="存檔碼"
                        onClick={event => openMenuOverlay('save', event.currentTarget)}
                        disabled={bgMode === BackgroundMode.WARP}
                        className="menu-target menu-utility-button"
                      >
                        <span className="menu-icon menu-icon--save" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                )}

                <div className="menu-brand">
                  <h1 className="menu-title">
                    <LoadingImage src={menuWordmark} alt="" aria-hidden="true" />
                    <span>降維戰爭</span>
                  </h1>
                  <p className="menu-subtitle">DIMENSIONAL WAR</p>
                </div>

                <div className="menu-picker w-full flex flex-col items-center z-10">
                  <h3 className="menu-selector-title menu-frame">選擇特務</h3>
                  <div className="relative w-full overflow-hidden group">
                    <div
                      ref={scrollRef}
                      onScroll={handleScroll}
                      onMouseDown={onMouseDownMenu}
                      onMouseMove={onMouseMoveMenu}
                      onMouseUp={stopDraggingMenu}
                      onMouseLeave={stopDraggingMenu}
                      inert={bgMode === BackgroundMode.WARP}
                      tabIndex={0}
                      role="region"
                      aria-label="選擇特務，使用左右方向鍵切換"
                      onKeyDown={event => {
                        if (event.target !== event.currentTarget || (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight')) return;
                        const cardWidth = event.currentTarget.firstElementChild?.clientWidth;
                        if (!cardWidth) return;
                        event.preventDefault();
                        const next = selectedCharIdx + (event.key === 'ArrowRight' ? 1 : -1);
                        if (next < 0 || next >= unlockedCharacters.length) return;
                        event.currentTarget.scrollLeft = next * cardWidth;
                        setSelectedCharIdx(next);
                      }}
                      className="menu-carousel flex overflow-x-auto snap-x snap-mandatory no-scrollbar cursor-grab active:cursor-grabbing allow-scroll"
                    >
                      {unlockedCharacters.map((char, idx) => (
                        <CharacterCard key={char.id} char={char} isActive={selectedCharIdx === idx}
                          onOpenDetails={trigger => openMenuOverlay('roster', trigger, char)} />
                      ))}
                    </div>
                  </div>
                </div>

                <div className="menu-actions flex flex-col gap-2 w-full z-10">
                  <button
                    onClick={startGame}
                    disabled={bgMode === BackgroundMode.WARP}
                    className="menu-target menu-raster-control menu-control menu-deploy"
                  >
                    {bgMode === BackgroundMode.WARP ? '超光速躍遷中...' : '出擊'}
                  </button>

                  <div className="grid grid-cols-2 gap-2">
                    <button disabled={bgMode === BackgroundMode.WARP} onClick={event => openMenuOverlay('roster', event.currentTarget)} className="menu-target menu-raster-control menu-control menu-secondary">
                      <span className="menu-icon menu-icon--archive" aria-hidden="true" />
                      角色檔案
                      {hasAnyBreakthrough && <span className="menu-breakthrough" />}
                    </button>
                    <button disabled={bgMode === BackgroundMode.WARP} onClick={event => openMenuOverlay('summon', event.currentTarget)} className="menu-target menu-raster-control menu-control menu-secondary">
                      <span className="menu-icon menu-icon--summon" aria-hidden="true" />
                      進行召喚
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {overlayPending && (
              <div className="overlay-loading" ref={overlayLoadingRef} tabIndex={-1}
                onKeyDown={event => { if (event.key === 'Escape') closeMenuOverlay(); }}>
                <LoadingStatus />
              </div>
            )}
            {menuOverlay && (
              <div ref={menuOverlayRef} role="dialog" aria-modal={overlayPending ? undefined : true} aria-label={menuOverlayTitles[menuOverlay]}
                aria-hidden={overlayPending || undefined} inert={overlayPending} tabIndex={-1}
                className={`absolute inset-0 z-[110]${overlayPending ? ' overlay-preparing' : ''}`} onKeyDown={onMenuOverlayKeyDown}>
                {menuOverlay === 'summon' && <SummonOverlay diamonds={diamonds} onSummon={handleSummon} onClose={closeMenuOverlay}
                  preparing={overlayPending} onOpeningVideoReady={onSummonVideoReady} />}
                {menuOverlay === 'roster' && <RosterOverlay collection={collection} breakthroughs={breakthroughs} records={records} onBreakthrough={performBreakthrough} onClose={closeMenuOverlay} onOpeningReady={onRosterReady}
                  initialCharacter={rosterEntry} preparing={overlayPending} />}
                {menuOverlay === 'save' && (
                  <SaveCodePanel save={{ diamonds, collection, breakthroughs, hasCompletedTutorial }}
                    isGM={isGMMode} onRestore={restoreSaveCode} onClose={closeMenuOverlay} />
                )}
                {menuOverlay === 'review' && (
                  <div className="menu-dialog-overlay absolute inset-0 bg-slate-950/80 backdrop-blur-md allow-scroll-y">
                    <div className="menu-frame story-review-panel w-full max-w-[320px] text-center space-y-5">
                      <h3 className="text-xl font-bold text-white uppercase tracking-wider">{menuOverlayTitles.review}</h3>
                      <p className="text-slate-400 text-sm">將重新體驗代理人計畫的啟動過程。</p>
                      <div className="flex flex-col gap-3">
                        <button onClick={triggerReviewStory} className="menu-target w-full py-3 bg-[#203b59] hover:bg-[#2d4b6c] text-white font-bold rounded-lg">確認重看</button>
                        <button autoFocus onClick={closeMenuOverlay} className="menu-target w-full py-3 bg-[#142437] hover:bg-[#1d3148] text-slate-200 font-bold rounded-lg">取消</button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {hasCompletedTutorial && (status === GameStatus.PLAYING || status === GameStatus.GAMEOVER) && playerState && (
          <div className="relative z-10 flex flex-col h-full">
            <GameContainer 
              key={deployment}
              ref={gameRef} 
              level={level} 
              score={score} 
              initialPlayer={playerState} 
              character={currentChar}
              onGameOver={handleGameOver} 
              paused={showConfirmMenu}
              defeated={status === GameStatus.GAMEOVER}
              onWin={handleLevelWin} 
              updateScore={points => {
                if (settled.current) return;
                finalScore.current += points;
                setScore(finalScore.current);
              }}
            />
            {status === GameStatus.PLAYING && (
              <button ref={leaveButton} type="button" disabled={showConfirmMenu} onClick={() => setBattleMenu('options')}
                aria-label="戰鬥選單" aria-haspopup="dialog" aria-expanded={showConfirmMenu}
                className="battle-menu-button absolute z-20 flex w-11 items-center justify-center rounded-xl border border-white/10 bg-slate-800/60 text-white shadow-lg backdrop-blur-sm transition-colors hover:bg-slate-700/80">
                <span aria-hidden="true" className="flex w-4 flex-col gap-1">
                  <span className="h-0.5 rounded-full bg-current" />
                  <span className="h-0.5 rounded-full bg-current" />
                  <span className="h-0.5 rounded-full bg-current" />
                </span>
              </button>
            )}
            {showConfirmMenu && (
              <div className="battle-dialog absolute inset-0 z-[110] allow-scroll-y">
                <div key={battleMenu} role="dialog" aria-modal="true" aria-labelledby="interrupt-title" onKeyDown={onMenuOverlayKeyDown} className="menu-frame battle-dialog-panel text-center space-y-6">
                  <h3 id="interrupt-title" className="text-xl font-bold text-white uppercase tracking-wider">
                    {battleMenu === 'confirmExit' ? '確定中止任務？' : '戰鬥選單'}
                  </h3>
                  <div className="flex flex-col gap-3">
                    {battleMenu === 'confirmExit' ? (
                      <>
                        <button onClick={backToMenu} className="battle-dialog-action menu-raster-control menu-control menu-deploy">中止並退出</button>
                        <button autoFocus onClick={() => setBattleMenu('options')} className="battle-dialog-action menu-raster-control menu-control menu-secondary">返回戰鬥選單</button>
                      </>
                    ) : (
                      <>
                        <section aria-labelledby="battle-upgrades-title" className="rounded-xl border border-white/10 bg-slate-950/60 p-3 text-left">
                          <h4 id="battle-upgrades-title" className="mb-2 text-xs font-semibold text-slate-200">本局強化等級</h4>
                          <dl className="grid grid-cols-2 gap-x-3 gap-y-2 text-xs">
                            {ALL_POWERUPS.filter(upgrade => upgrade.id !== 'heal').map(upgrade => (
                              <div key={upgrade.id} className="flex flex-wrap items-baseline justify-between gap-x-1">
                                <dt className="text-slate-300">{upgrade.name}</dt>
                                <dd className="whitespace-nowrap font-mono text-cyan-200">
                                  Lv.{powerUpCounts[upgrade.id] ?? 0}{upgrade.maxSelection ? `/${upgrade.maxSelection}` : ''}
                                </dd>
                              </div>
                            ))}
                          </dl>
                        </section>
                        <button autoFocus onClick={resumeBattle} className="battle-dialog-action menu-raster-control menu-control menu-secondary">繼續戰鬥</button>
                        <button disabled={!gameRef.current?.getBallCount()} onClick={() => {
                          gameRef.current?.resetBalls();
                          resumeBattle();
                        }} className="battle-dialog-action menu-raster-control menu-control menu-secondary disabled:opacity-50">重置球</button>
                        <button onClick={() => setBattleMenu('confirmExit')} className="battle-dialog-action menu-raster-control menu-control menu-deploy">離開戰鬥</button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {hasCompletedTutorial && status === GameStatus.SELECTING_POWERUP && (
          <div role="dialog" aria-modal="true" aria-labelledby="upgrade-title" onKeyDown={onMenuOverlayKeyDown} tabIndex={-1} ref={node => { if (node && !node.contains(document.activeElement)) node.focus(); }} className="battle-dialog battle-dialog--upgrade allow-scroll-y"><div className="battle-dialog-panel battle-upgrade-panel">
            <h2 id="upgrade-title" className="battle-upgrade-title">量子強化</h2>
            <div className="battle-upgrade-options" data-confirming={selectedPowerUp !== null}>
              {powerUpOptions.map((pu, index) => (
                <UpgradeCard key={pu.id} pu={pu} count={powerUpCounts[pu.id] || 0} index={index}
                  locked={selectedPowerUp !== null} selected={selectedPowerUp?.id === pu.id} onSelect={() => selectPowerUp(pu)} />
              ))}
            </div>
          </div></div>
        )}

        {hasCompletedTutorial && status === GameStatus.GAMEOVER && showDefeatResult && (
          <div role="dialog" aria-modal="true" aria-labelledby="result-title" onKeyDown={onMenuOverlayKeyDown} tabIndex={-1} ref={node => { if (node && !node.contains(document.activeElement)) node.focus(); }} className="battle-dialog absolute inset-0 z-[110] allow-scroll-y"><div className="menu-frame battle-dialog-panel text-center">
            <h2 id="result-title" className="text-4xl font-black mb-3 text-red-500 italic uppercase">任務失敗</h2>
            <div className="bg-slate-900/50 p-6 rounded-3xl border border-slate-800 w-full mb-5 scifi-border">
              <p className="text-slate-500 text-xs font-bold uppercase tracking-widest mb-1">最終得分</p>
              <p className="text-white text-3xl font-mono mb-4">{score.toLocaleString()}</p>
              <div className="h-px bg-slate-800 w-full mb-4"></div>
              <p className="text-slate-500 text-xs font-bold uppercase tracking-widest mb-2">獲得獎勵</p>
              <div className="flex items-center justify-center gap-2 text-cyan-400 font-black text-2xl"><span className="menu-icon menu-icon--particle" role="img" aria-label="觀測粒子" /><span>+{Math.floor(score / DIAMOND_PER_SCORE)}</span></div>
            </div>
            <div className="flex flex-col gap-3 w-full">
              <button disabled={bgMode === BackgroundMode.WARP} onClick={startGame} className="battle-dialog-action menu-raster-control menu-control menu-deploy">重新部署</button>
              <button disabled={bgMode === BackgroundMode.WARP} onClick={backToMenu} className="battle-dialog-action menu-raster-control menu-control menu-secondary">返回指揮中心</button>
            </div>
          </div></div>
        )}
        {isGMMode && hasCompletedTutorial && !showTutorial && (
          <div inert={menuOverlay !== null} hidden={showConfirmMenu || status === GameStatus.SELECTING_POWERUP || status === GameStatus.GAMEOVER}>
            <GMPanel
              gameRef={gameRef}
              isSessionActive={status === GameStatus.PLAYING && !showConfirmMenu}
              level={level}
              onAddDiamonds={amount => setDiamonds(prev => prev + amount)}
              onResetSave={resetGMSave}
              onMasterUnlock={() => {
                setCollection(prev => ({ ...prev, ...Object.fromEntries(CHARACTERS.map(char => [char.id, Math.max(1, prev[char.id] || 0)])) }));
                if (currentChar) setSelectedCharIdx(CHARACTERS.indexOf(currentChar));
              }}
            />
          </div>
        )}
      </div>
    </div>
  );
};

export default App;
