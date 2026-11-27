
import React, { useState, useCallback, useRef, useEffect, useMemo } from 'react';
import GameContainer, { type GMGameControls } from './GameContainer';
import GMPanel from './GMPanel';
import SpaceBackground from './SpaceBackground';
import TutorialSequence from './TutorialSequence';
import { GameStatus, Player, PowerUp, SaveData, CharacterCollection, CharacterRecord, BackgroundMode, PoolType } from './types';
import { CHARACTERS, Character } from './registryCharacters';
import { ALL_POWERUPS } from './registryPowerups';
import { INITIAL_ATTRS, DIAMOND_PER_SCORE, SUMMON_COST_SINGLE, SUMMON_COST_TEN, MAX_BREAKTHROUGH_CARDS, DUPLICATE_REFUND_DIAMONDS } from './constants';
import { CharacterCard, UpgradeCard, SummonOverlay, DiamondBadge, RosterOverlay } from './UIComponents';

const isGMMode = import.meta.env.DEV && new URLSearchParams(window.location.search).get('gm') === '1';
const SAVE_KEY = isGMMode ? 'boss_breaker_save_v1_gm' : 'boss_breaker_save_v1';

const App: React.FC = () => {
  const [isLoaded, setIsLoaded] = useState(false);
  const [hasCompletedTutorial, setHasCompletedTutorial] = useState<boolean | null>(null);
  const [status, setStatus] = useState<GameStatus>(GameStatus.MENU);
  const [bgMode, setBgMode] = useState<BackgroundMode>(BackgroundMode.IDLE);
  const [warpAlpha, setWarpAlpha] = useState(0);
  const [level, setLevel] = useState(1);
  const [score, setScore] = useState(0);
  const [playerState, setPlayerState] = useState<Player | null>(null);
  const [powerUpOptions, setPowerUpOptions] = useState<PowerUp[]>([]);
  const [selectedCharIdx, setSelectedCharIdx] = useState(0);
  const [showConfirmMenu, setShowConfirmMenu] = useState(false);
  const [showSummon, setShowSummon] = useState(false);
  const [showRoster, setShowRoster] = useState(false);
  const [showReviewConfirm, setShowReviewConfirm] = useState(false);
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

  const gameRef = useRef<GMGameControls | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const reviewButtonRef = useRef<HTMLButtonElement>(null);
  const isDraggingMenu = useRef(false);
  const startXMenu = useRef(0);
  const scrollLeftStartMenu = useRef(0);

  useEffect(() => {
    const handleWheel = (e: WheelEvent) => {
      const target = e.target as HTMLElement;
      if (target.closest('.allow-scroll') || target.closest('.allow-scroll-y')) return;
      e.preventDefault();
    };
    const handleTouchMove = (e: TouchEvent) => {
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
    setBgMode(BackgroundMode.WARP);
    setTimeout(() => {
      setWarpAlpha(1);
    }, 1200);

    setTimeout(() => {
      setScore(0);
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
      setShowConfirmMenu(false);
      
      setTimeout(() => setWarpAlpha(0), 100);
    }, 1700);
  }, [selectedCharIdx, unlockedCharacters, breakthroughs]);

  const backToMenu = useCallback(() => {
    setBgMode(BackgroundMode.IDLE);
    setStatus(GameStatus.MENU);
    setPlayerState(null);
    setShowConfirmMenu(false);
    setPowerUpCounts({});
  }, []);

  const handleLevelWin = useCallback((finalPlayer: Player) => {
    setPlayerState(finalPlayer);
    setPowerUpOptions(getRandomPowerUps(powerUpCounts));
    setStatus(GameStatus.SELECTING_POWERUP);
  }, [getRandomPowerUps, powerUpCounts]);

  const handleGameOver = useCallback(() => {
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
  }, [score, level, currentChar]);

  const selectPowerUp = (pu: PowerUp) => {
    if (!playerState) return;
    const newState = { ...playerState };
    pu.effect(newState);
    setPowerUpCounts(prev => ({ ...prev, [pu.id]: (prev[pu.id] || 0) + 1 }));
    setPlayerState(newState);
    setLevel(prev => prev + 1);
    setStatus(GameStatus.PLAYING);
  };

  const handleSummon = (count: number, poolType: PoolType = PoolType.STANDARD) => {
    const cost = count === 1 ? SUMMON_COST_SINGLE : SUMMON_COST_TEN;
    if (diamonds < cost) return;
    setDiamonds(prev => prev - cost);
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

    setCollection(prev => {
      const next = { ...prev };
      results.forEach(char => {
        if (next[char.id] >= MAX_BREAKTHROUGH_CARDS) refundTotal += DUPLICATE_REFUND_DIAMONDS;
        else next[char.id] = (next[char.id] || 0) + 1;
      });
      return next;
    });
    if (refundTotal > 0) setDiamonds(prev => prev + refundTotal);
    return results;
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
    if (!scrollRef.current) return;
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
    setHasCompletedTutorial(true);
    setHasPlayedEnterAnim(false);
    setTimeout(() => {
      setHasPlayedEnterAnim(true);
    }, 3000);
  }, []);

  const triggerReviewStory = useCallback(() => {
    setShowReviewConfirm(false);
    setHasCompletedTutorial(false);
    setHasPlayedEnterAnim(false);
  }, []);

  const closeReviewConfirm = () => {
    setShowReviewConfirm(false);
    requestAnimationFrame(() => reviewButtonRef.current?.focus());
  };

  if (!isLoaded || hasCompletedTutorial === null) return <div className="fixed inset-0 bg-slate-950"></div>;

  return (
    <div className="fixed inset-0 bg-slate-900 flex justify-center items-center overflow-hidden font-sans select-none">
      <div className="relative w-full h-full max-w-[500px] bg-slate-950 shadow-2xl overflow-hidden flex flex-col border-x border-slate-800">
        
        <SpaceBackground mode={bgMode} paused={status === GameStatus.PLAYING && showConfirmMenu} />

        <div 
          className="fixed inset-0 pointer-events-none z-[250] bg-white transition-opacity duration-500 ease-out"
          style={{ opacity: warpAlpha }}
        />

        {/* 教學層 (絕對定位覆蓋) */}
        {!hasCompletedTutorial && (
          <div className="absolute inset-0 z-[100]">
            <TutorialSequence 
              onComplete={onTutorialComplete} 
              onSetBgMode={setBgMode}
            />
          </div>
        )}

        {/* 遊戲/主選單層 */}
        {hasCompletedTutorial && status === GameStatus.MENU && (
          <div className={`main-menu relative z-10 flex-1 text-center ${!hasPlayedEnterAnim ? 'animate-menu-enter' : ''}`}>
            
            {currentChar?.rarity === 'SSR' && currentChar.fullArt && (
              <div className="absolute inset-0 pointer-events-none z-[-1] overflow-hidden">
                <div className="absolute inset-y-0 left-0 w-full bg-gradient-to-r from-slate-950 via-slate-950/95 via-slate-950/60 to-transparent z-10" />
                <div className="absolute inset-x-0 bottom-0 h-[40%] bg-gradient-to-t from-slate-950 via-slate-950/40 to-transparent z-10" />
                <div className="absolute inset-x-0 top-0 h-[20%] bg-gradient-to-b from-slate-950/60 to-transparent z-10" />
                <img 
                  src={currentChar.fullArt} 
                  className="absolute bottom-[-5%] right-[-15%] h-full w-auto object-cover object-bottom-right opacity-80 animate-ken-burns transition-all duration-1000"
                  alt=""
                />
              </div>
            )}

            <div className="menu-scroll allow-scroll-y" inert={showReviewConfirm}>
              <div className="menu-content">
                {!showSummon && !showRoster && (
                  <div className="menu-utility">
                    <DiamondBadge amount={diamonds} className="menu-diamonds" />
                    <button
                      ref={reviewButtonRef}
                      onClick={() => setShowReviewConfirm(true)}
                      className="menu-target flex items-center gap-2 bg-slate-900/60 border border-slate-700/60 hover:bg-slate-800 px-4 py-2 rounded-xl text-xs font-black text-slate-400 backdrop-blur-md transition-all active:scale-95"
                    >
                      回顧劇情
                    </button>
                  </div>
                )}

                <div className="relative px-4 w-full flex flex-col items-center group">
                    <div className="absolute inset-0 blur-[60px] bg-cyan-500/10 rounded-full scale-150 animate-pulse"></div>
                    <div className="absolute top-0 left-4 w-6 h-6 border-t border-l border-cyan-500/40"></div>
                    <div className="absolute top-0 right-4 w-6 h-6 border-t border-r border-cyan-500/40"></div>
                    <div className="absolute bottom-0 left-4 w-6 h-6 border-b border-l border-cyan-500/40"></div>
                    <div className="absolute bottom-0 right-4 w-6 h-6 border-b border-r border-cyan-500/40"></div>
                    <div className="menu-title relative overflow-visible py-2">
                        <div aria-hidden="true" className="absolute inset-0 font-[900] tracking-tighter italic leading-none whitespace-nowrap text-cyan-900/20 blur-sm translate-y-2 select-none skew-x-[-8deg]">降維戰爭</div>
                        <h1 className="brand-title font-[900] relative tracking-tighter italic leading-none whitespace-nowrap py-1 skew-x-[-8deg] animate-chromatic-title select-none">降維戰爭</h1>
                    </div>
                    <div className="mt-2 flex flex-col items-center gap-1">
                        <div className="w-48 h-[1px] bg-gradient-to-r from-transparent via-cyan-500/30 to-transparent"></div>
                        <div className="text-[10px] font-mono font-black text-cyan-500/60 tracking-[0.5em] uppercase flex items-center gap-3">
                          <span className="w-1.5 h-1.5 bg-cyan-500/80 rounded-full animate-pulse"></span>
                          DIMENSIONAL WAR
                          <span className="w-1.5 h-1.5 bg-cyan-500/80 rounded-full animate-pulse"></span>
                        </div>
                    </div>
                </div>

                <div className="w-full flex flex-col items-center z-10">
                  <h3 className="text-slate-400 font-bold uppercase tracking-[0.3em] text-[10px] mb-2 flex items-center gap-2">
                    <span className="w-1 h-1 bg-cyan-500 rounded-full"></span>選擇特務<span className="w-1 h-1 bg-cyan-500 rounded-full"></span>
                  </h3>
                  <div className="relative w-full overflow-hidden group">
                    <div
                      ref={scrollRef}
                      onScroll={handleScroll}
                      onMouseDown={onMouseDownMenu}
                      onMouseMove={onMouseMoveMenu}
                      onMouseUp={stopDraggingMenu}
                      onMouseLeave={stopDraggingMenu}
                      tabIndex={0}
                      role="region"
                      aria-label="選擇特務，使用左右方向鍵切換"
                      onKeyDown={event => {
                        if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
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
                        <CharacterCard key={char.id} char={char} isActive={selectedCharIdx === idx} breakthrough={breakthroughs[char.id] || 0} />
                      ))}
                    </div>
                  </div>
                  {currentChar && (
                    <div className="ui-panel w-[90%] max-w-[340px] flex flex-col justify-center transition-all duration-500 backdrop-blur-md scifi-border" aria-live="polite">
                      <div className="flex items-center gap-2 mb-1">
                        <span className={`text-[9px] px-2 py-0.5 rounded-full font-black ${
                          currentChar.rarity === 'SSR' ? 'bg-amber-500 text-white' :
                          currentChar.rarity === 'SR' ? 'bg-purple-500 text-white' : 'bg-slate-600 text-slate-300'
                        }`}>{currentChar.rarity}</span>
                        <h4 className="text-cyan-400 font-black text-lg leading-tight uppercase tracking-wider">{currentChar.name}</h4>
                      </div>
                      <p className="text-slate-400 text-sm leading-relaxed italic">"{currentChar.description}"</p>
                    </div>
                  )}
                </div>

                <div className="menu-actions flex flex-col gap-2 w-full z-10">
                  <button
                    onClick={startGame}
                    disabled={bgMode === BackgroundMode.WARP}
                    className="menu-target w-full py-2 bg-slate-900/60 hover:bg-slate-800/80 border border-cyan-500/40 scifi-clip font-black text-xl tracking-[0.2em] shadow-xl transition-all active:scale-95 text-cyan-400/90 uppercase disabled:opacity-50 overflow-hidden relative group"
                  >
                    <div className="absolute inset-0 bg-[linear-gradient(110deg,transparent,45%,rgba(0,242,255,0.1),55%,transparent)] bg-[length:200%_100%] animate-shimmer opacity-30"></div>
                    {bgMode === BackgroundMode.WARP ? '超光速躍遷中...' : '出擊'}
                  </button>

                  <div className="grid grid-cols-2 gap-3">
                    <button onClick={() => setShowRoster(true)} className="menu-target relative py-3 bg-slate-900/60 hover:bg-slate-800/80 border border-slate-700/60 text-slate-400 scifi-clip font-bold text-xs tracking-wider uppercase transition-all active:scale-95">
                      角色檔案
                      {hasAnyBreakthrough && <div className="absolute -top-1 -right-1 w-3 h-3 bg-red-500 rounded-full border border-slate-950 animate-bounce"></div>}
                    </button>
                    <button onClick={() => setShowSummon(true)} className="menu-target py-3 bg-slate-900/60 hover:bg-slate-800/80 border border-indigo-500/40 text-indigo-400/90 scifi-clip font-bold text-xs tracking-wider uppercase transition-all active:scale-95">進行召喚</button>
                  </div>
                </div>
              </div>
            </div>

            {showSummon && <SummonOverlay diamonds={diamonds} onSummon={handleSummon} onClose={() => setShowSummon(false)} />}
            {showRoster && <RosterOverlay collection={collection} breakthroughs={breakthroughs} records={records} onBreakthrough={performBreakthrough} onClose={() => setShowRoster(false)} />}
            
            {showReviewConfirm && (
              <div className="menu-dialog-overlay absolute inset-0 z-[110] bg-slate-950/80 backdrop-blur-md flex items-center justify-center" onKeyDown={event => {
                if (event.key === 'Escape') closeReviewConfirm();
              }}>
                <div role="dialog" aria-modal="true" aria-labelledby="story-review-title" className="ui-panel w-full max-w-[320px] text-center space-y-6 shadow-2xl scifi-border">
                  <h3 id="story-review-title" className="text-xl font-bold text-white uppercase tracking-wider">重看初始劇情？</h3>
                  <p className="text-slate-400 text-sm">將重新體驗代理人計畫的啟動過程。</p>
                  <div className="flex flex-col gap-3">
                    <button onClick={triggerReviewStory} className="menu-target w-full py-3 bg-cyan-600 hover:bg-cyan-500 text-white font-bold rounded-xl scifi-clip">確認重看</button>
                    <button autoFocus onClick={closeReviewConfirm} className="menu-target w-full py-3 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold rounded-xl scifi-clip">取消</button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {hasCompletedTutorial && status === GameStatus.PLAYING && playerState && (
          <div className="relative z-10 flex flex-col h-full">
            <GameContainer 
              ref={gameRef} 
              level={level} 
              score={score} 
              initialPlayer={playerState} 
              character={currentChar}
              onGameOver={handleGameOver} 
              paused={showConfirmMenu}
              onWin={handleLevelWin} 
              updateScore={(s) => setScore(prev => prev + s)} 
            />
            <button disabled={showConfirmMenu} onClick={() => setShowConfirmMenu(true)} className="absolute top-4 right-4 z-20 bg-slate-800/60 hover:bg-red-600/80 text-white px-4 py-2 rounded-xl text-xs font-black border border-white/10 backdrop-blur-sm transition-all active:scale-90 shadow-lg">✕ 離開</button>
            {showConfirmMenu && (
              <div className="absolute inset-0 z-[110] bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-6">
                <div role="dialog" aria-modal="true" aria-labelledby="interrupt-title" className="bg-slate-900 border border-slate-700 p-8 rounded-3xl w-full max-w-[320px] text-center space-y-6 shadow-2xl scifi-border">
                  <h3 id="interrupt-title" className="text-xl font-bold text-white uppercase tracking-wider">中斷任務？</h3>
                  <div className="flex flex-col gap-3">
                    <button onClick={backToMenu} className="w-full py-3 bg-red-600 hover:bg-red-500 text-white font-bold rounded-xl scifi-clip">中止並退出</button>
                    <button autoFocus onClick={() => setShowConfirmMenu(false)} className="w-full py-3 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold rounded-xl scifi-clip">繼續戰鬥</button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {hasCompletedTutorial && status === GameStatus.SELECTING_POWERUP && (
          <div className="relative z-10 flex-1 flex flex-col items-center justify-center p-6 bg-slate-900/90 backdrop-blur-md overflow-y-auto allow-scroll-y">
            <h2 className="text-3xl font-black mb-8 text-cyan-400 text-center uppercase tracking-[0.2em] italic text-transparent bg-clip-text bg-[linear-gradient(110deg,#00f2ff,45%,#fff,55%,#00f2ff)] bg-[length:200%_100%] animate-shimmer">量子強化</h2>
            <div className="grid gap-4 w-full px-2">
                {powerUpOptions.map(pu => <UpgradeCard key={pu.id} pu={pu} count={powerUpCounts[pu.id] || 0} onSelect={() => selectPowerUp(pu)} />)}
            </div>
          </div>
        )}

        {hasCompletedTutorial && status === GameStatus.GAMEOVER && (
          <div className="relative z-10 flex-1 flex flex-col items-center justify-center p-6 text-center bg-slate-950/90 backdrop-blur-sm">
            <h2 className="text-5xl font-black mb-2 text-red-500 italic uppercase">任務失敗</h2>
            <div className="bg-slate-900/50 p-6 rounded-3xl border border-slate-800 w-full max-w-[300px] mb-8 scifi-border">
              <p className="text-slate-500 text-xs font-bold uppercase tracking-widest mb-1">最終得分</p>
              <p className="text-white text-3xl font-mono mb-4">{score.toLocaleString()}</p>
              <div className="h-px bg-slate-800 w-full mb-4"></div>
              <p className="text-slate-500 text-xs font-bold uppercase tracking-widest mb-2">獲得獎勵</p>
              <div className="flex items-center justify-center gap-2 text-cyan-400 font-black text-2xl"><span>💎</span><span>+{Math.floor(score / DIAMOND_PER_SCORE)}</span></div>
            </div>
            <div className="flex flex-col gap-4 w-full max-w-[240px]">
              <button onClick={startGame} className="w-full py-4 bg-blue-600 hover:bg-blue-500 scifi-clip font-black text-white uppercase tracking-widest shadow-lg shadow-blue-900/30">重新部署</button>
              <button onClick={backToMenu} className="w-full py-3 bg-slate-800 hover:bg-slate-700 scifi-clip rounded-full font-bold text-slate-400 uppercase tracking-widest">返回指揮中心</button>
            </div>
          </div>
        )}
        {isGMMode && hasCompletedTutorial && (
          <GMPanel
            gameRef={gameRef}
            isSessionActive={status === GameStatus.PLAYING && !showConfirmMenu}
            level={level}
            onAddDiamonds={amount => setDiamonds(prev => prev + amount)}
            onMasterUnlock={() => {
              setCollection(prev => ({ ...prev, ...Object.fromEntries(CHARACTERS.map(char => [char.id, Math.max(1, prev[char.id] || 0)])) }));
              if (currentChar) setSelectedCharIdx(CHARACTERS.indexOf(currentChar));
            }}
          />
        )}
      </div>
    </div>
  );
};

export default App;
