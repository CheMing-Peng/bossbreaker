
import { LoadingImage } from './LoadingImage';
import React, { useState, useEffect, useRef, useMemo } from 'react';
import GameContainer from './GameContainer';
import { BackgroundMode, Player } from './types';
import { CHARACTERS } from './registryCharacters';
import { INITIAL_ATTRS } from './constants';
import newtonStoryPortrait from './img/story-newton-portrait.png';

// ==========================================
// 腳本動作與條件定義
// ==========================================
type TutorialAction = 
  | 'SET_BG_NONE' | 'SET_BG_IDLE' | 'SET_BG_WARP' | 'SET_BG_BATTLE' 
  | 'SPAWN_MINION' | 'SPAWN_BOSS' 
  | 'FREEZE_TIME' | 'UNFREEZE_TIME' 
  | 'SHOW_SWIPE' | 'HIDE_SWIPE' 
  | 'FORCE_BURST' | 'BOSS_RETREAT' | 'CLEAR_ENTITIES' | 'CRACK_PADDLE'
  | 'FINISH_TUTORIAL'
  | 'STAGE_1_STARS' | 'STAGE_2_GRID' | 'STAGE_3_PADDLE' | 'STAGE_4_BURST'
  | 'HIDE_GAME_LAYER' | 'SHOW_GAME_LAYER';

type TutorialWait = 
  | 'AUTO'           
  | 'TAP'            
  | 'FIRST_SHOT'     
  | 'MINION_KILL'    
  | 'BOSS_SURVIVE'   
  | 'SWIPE_DOWN'     
  | 'DELAY';         

interface ScriptStep {
  view: 'LORE' | 'DIALOG' | 'NONE'; 
  speaker?: string;                 
  text?: string;                    
  actions?: TutorialAction[];       
  waitFor: TutorialWait;            
  delay?: number;                   
  fadeOpeningToBlack?: boolean;
  holdOpeningBlack?: boolean;
  hidePortrait?: boolean;
  closingBackdrop?: 'black' | 'stars';
}

// ==========================================
// 文字解析器 (純 LORE 渲染用)
// ==========================================
const renderText = (text: string) => {
  if (!text) return null;
  return text.split('\n').map((line, lineIdx) => (
    <React.Fragment key={`line-${lineIdx}`}>
      {lineIdx > 0 && <br />}
      {line.split(/(<c:[^>]+>.*?<\/c>)/g).map((part, partIdx) => {
        const match = part.match(/<c:([^>]+)>(.*?)<\/c>/);
        if (match) {
          const styleOrClass = match[1];
          const content = match[2];
          const isHex = styleOrClass.startsWith('#') || styleOrClass.startsWith('rgb');
          return (
            <span key={`part-${partIdx}`} className={isHex ? '' : styleOrClass} style={isHex ? { color: styleOrClass } : {}}>
              {content}
            </span>
          );
        }
        return <span key={`part-${partIdx}`}>{part}</span>;
      })}
    </React.Fragment>
  ));
};

// ==========================================
// 打字機元件 (DIALOG 專用)
// ==========================================
const TypewriterText: React.FC<{ text: string, isTypingDone: boolean, onComplete: () => void }> = ({ text, isTypingDone, onComplete }) => {
  const [visibleChars, setVisibleChars] = useState(0);
  const tokens = useMemo(() => {
    const result: { char: string, style?: string, isBr?: boolean }[] = [];
    const parts = text.split(/(<c:[^>]+>.*?<\/c>|\n)/g);
    for (const part of parts) {
      if (part === '\n') {
        result.push({ isBr: true, char: '' });
      } else {
        const match = part.match(/<c:([^>]+)>(.*?)<\/c>/);
        if (match) {
          const style = match[1];
          const content = match[2];
          for (const c of content) result.push({ char: c, style });
        } else {
          for (const c of part) result.push({ char: c });
        }
      }
    }
    return result;
  }, [text]);

  useEffect(() => {
    if (isTypingDone) {
      setVisibleChars(tokens.length);
      onComplete();
      return;
    }
    setVisibleChars(0);
    let i = 0;
    const timer = window.setInterval(() => {
      i++;
      setVisibleChars(i);
      if (i >= tokens.length) {
        clearInterval(timer);
        onComplete();
      }
    }, 40); 
    return () => clearInterval(timer);
  }, [tokens, isTypingDone, onComplete]);

  return (
    <>
      {tokens.slice(0, visibleChars).map((tok, idx) => {
        if (tok.isBr) return <br key={idx} />;
        if (tok.style) {
          const isHex = tok.style.startsWith('#') || tok.style.startsWith('rgb');
          return <span key={idx} className={isHex ? '' : tok.style} style={isHex ? { color: tok.style } : {}}>{tok.char}</span>
        }
        return <span key={idx}>{tok.char}</span>;
      })}
    </>
  );
};

// ==========================================
// 教學劇本編輯區
// ==========================================
const TUTORIAL_SCRIPT: ScriptStep[] = [
  // --- 第一階段：世界觀鋪陳 ---
  { view: 'LORE', actions: ['SET_BG_NONE', 'HIDE_GAME_LAYER'], text: "「世界，正在失去它的 <c:text-amber-500>維度</c>。」", waitFor: 'TAP' },
  { view: 'LORE', text: "人類，\n原本正沿著科技發展的道路不斷向前。", waitFor: 'TAP' },
  { view: 'LORE', text: "但某一天，\n原本穩定的物理定律，開始出現偏差。", waitFor: 'TAP' },
  { view: 'LORE', text: "空間被壓縮，\n因果關係逐漸變得模糊。", waitFor: 'TAP' },
  { view: 'LORE', text: "經過無數次模擬與觀測，\n科學家們提出了一個近乎瘋狂的假說——", waitFor: 'TAP' },
  { view: 'LORE', text: "威脅，來自太陽系之外。\n一群正在逼近的，<c:text-amber-500>二維世界意識體</c>。", waitFor: 'TAP' },
  { view: 'LORE', text: "當它們的存在，\n與我們的世界發生重疊時，\n世界本身，就會被迫向更低的維度收縮。", waitFor: 'TAP' },
  { view: 'LORE', text: "降維，並不是攻擊。\n而是一種結果。", waitFor: 'TAP' },
  { view: 'LORE', text: "人類無法進入二維世界。\n因此，人類選擇了另一條道路。", waitFor: 'TAP', fadeOpeningToBlack: true },
  { view: 'NONE', waitFor: 'DELAY', delay: 400, holdOpeningBlack: true },
  { view: 'NONE', actions: ['SET_BG_IDLE'], waitFor: 'DELAY', delay: 1100 },
  { view: 'LORE', text: "作為人類聯盟選出的菁英科學家之一，\n你，被派遣前往太陽系邊緣。\n並在那裡，執行一項前所未有的計畫——", waitFor: 'TAP' },
  { view: 'LORE', text: "<c:text-amber-500>「代理人計畫」</c>", waitFor: 'TAP' },
  { view: 'LORE', text: "「代理人」，\n是透過量子坍縮技術，\n在二維空間中生成的「人格投影」。", waitFor: 'TAP' },
  { view: 'LORE', text: "他們將代替無法進入二維宇宙的人類，\n前往前線，與二維意識體交戰。", waitFor: 'TAP' },
  
  // --- 第二階段：系統啟動與 4 階段出場 ---
  { view: 'NONE', actions: ['SET_BG_WARP'], waitFor: 'DELAY', delay: 1500 },
  { view: 'NONE', actions: ['STAGE_1_STARS'], waitFor: 'AUTO', delay: 1000 },
  { view: 'DIALOG', speaker: '系統', text: '偵測到二維空間反應。\n啟動代理人召喚系統。', waitFor: 'TAP' },
  { view: 'DIALOG', speaker: '系統', text: '...已接受指令。\n放棄正常程序。執行緊急召喚。', waitFor: 'TAP' },
  { view: 'NONE', actions: ['STAGE_2_GRID'], waitFor: 'DELAY', delay: 1000 },
  
  // --- 第三階段：代理人連線與基礎教學 ---
  { view: 'DIALOG', speaker: '???', text: '確認連線完成。', waitFor: 'TAP' },
  { view: 'NONE', actions: ['STAGE_3_PADDLE'], waitFor: 'DELAY', delay: 1000 },
  { view: 'DIALOG', speaker: '牛頓', text: '指揮官，能聽見嗎？我是牛頓。\n看來投影很成功。', waitFor: 'TAP' },
  { view: 'DIALOG', speaker: '牛頓', text: '這副二維軀體有點僵硬，請左右拖曳來控制我。\n<c:text-amber-500>【按住螢幕】</c>為引力球蓄能，蓄滿就會自動發射。', waitFor: 'TAP' },
  { view: 'NONE', waitFor: 'FIRST_SHOT', delay: 1000 }, 
  { view: 'NONE', waitFor: 'AUTO', delay: 2000 },
  { view: 'DIALOG', speaker: '牛頓', text: '很好，看來攻擊模組正常運作。', waitFor: 'TAP' },
  { view: 'NONE', waitFor: 'AUTO', delay: 1000 },
  
  // --- 第四階段：實戰測試 (小怪) ---
  { view: 'NONE', actions: ['SPAWN_MINION'], waitFor: 'AUTO' },
  { view: 'DIALOG', speaker: '牛頓', text: '前方發現低階幾何實體，\n請利用<c:text-amber-500>引力球</c>的反彈將其擊碎！', waitFor: 'TAP' },
  { view: 'NONE', waitFor: 'MINION_KILL', },
  { view: 'NONE', waitFor: 'AUTO', delay: 1000 },
  { view: 'DIALOG', speaker: '牛頓', text: '精準的打擊！\n看來您已經掌握了基礎物理法則。', waitFor: 'TAP' },
  
  // --- 第五階段：高能威脅 (BOSS) ---
  { view: 'NONE', actions: ['SPAWN_BOSS'], waitFor: 'AUTO'},
  { view: 'NONE', waitFor: 'AUTO', delay: 500 },
  { view: 'DIALOG', speaker: '牛頓', text: '<c:text-red-500 font-bold>警告！偵測到高階幾何實體！</c>', waitFor: 'TAP' },
  { view: 'NONE', waitFor: 'BOSS_SURVIVE' }, 
  
  // --- 六階段：時間暫停與爆裂引導 ---
  { view: 'NONE', actions: ['FREEZE_TIME'], waitFor: 'AUTO' },
  { view: 'DIALOG', speaker: '牛頓', text: '指揮官！護盾即將崩潰，請立刻解除我的權限鎖定！', waitFor: 'TAP' },
  { view: 'NONE', actions: ['STAGE_4_BURST'], waitFor: 'AUTO' },
  { view: 'DIALOG', speaker: '牛頓', text: '<c:text-amber-500 font-bold>向下滑動螢幕</c>，啟動<c:text-amber-500 font-black tracking-widest>【量子爆裂】</c>！', waitFor: 'TAP' },
  { view: 'NONE', actions: ['SHOW_SWIPE'], waitFor: 'SWIPE_DOWN' }, 
  
  // --- 第七階段：爆裂展演與強制擊退 ---
  { view: 'NONE', actions: ['HIDE_SWIPE', 'UNFREEZE_TIME', 'FORCE_BURST'], waitFor: 'DELAY', delay: 4000 }, 
  { view: 'NONE', actions: ['BOSS_RETREAT'], waitFor: 'DELAY',delay: 2500},
  
  // --- 第八階段：通訊斷線 ---
  { view: 'NONE', actions: ['CLEAR_ENTITIES'], waitFor: 'AUTO'},
  { view: 'DIALOG', speaker: '牛頓', text: '目標已擊退...做得好，指揮官。', waitFor: 'TAP' },
  { view: 'NONE', waitFor: 'AUTO', delay: 2000 },
  { view: 'NONE', actions: ['CRACK_PADDLE'], waitFor: 'AUTO', delay: 500 },
  { view: 'NONE', waitFor: 'AUTO', delay: 1000 },
  { view: 'DIALOG', speaker: '牛頓', text: '...偵測到自身結構崩壞。\n應該是緊急召喚所造成的問題。', waitFor: 'TAP' },
  { view: 'DIALOG', speaker: '牛頓', text: '雖然與你一同作戰的時間很短，\n但我相信，你會是一位出色的指揮官。', waitFor: 'TAP' },
  { view: 'NONE', waitFor: 'AUTO', delay: 1000 },
  { view: 'DIALOG', speaker: '牛頓', text: '...請帶領人類，贏得這場勝利吧。', waitFor: 'TAP' },
  { view: 'DIALOG', speaker: '牛頓', text: '希望能在未來，重新與你相見。', waitFor: 'TAP' },
  { view: 'DIALOG', speaker: '牛頓', text: '也願...', waitFor: 'TAP' },
  { view: 'NONE', actions: ['HIDE_GAME_LAYER'], waitFor: 'DELAY', delay: 1000 },
  { view: 'DIALOG', speaker: '牛頓', text: '人類永存。', waitFor: 'TAP', hidePortrait: true },
  { view: 'NONE', closingBackdrop: 'black', waitFor: 'DELAY', delay: 950 },
  { view: 'DIALOG', closingBackdrop: 'black', speaker: '系統', text: '<c:text-slate-300>投影實體已消失。通訊結束。</c>', waitFor: 'TAP' },
  
  // --- 結束引導 ---
  { view: 'NONE', closingBackdrop: 'stars', actions: ['SET_BG_IDLE'], waitFor: 'DELAY', delay: 1700 },
  { view: 'NONE', closingBackdrop: 'stars', actions: ['FINISH_TUTORIAL'], waitFor: 'DELAY' }
];

const AVGDialog: React.FC<{ speaker: string, text: string, isTypingDone: boolean, onTypingComplete: () => void }> = ({ speaker, text, isTypingDone, onTypingComplete }) => (
    <div className="story-dialog shadow-2xl">
      {speaker && (
        <div className="story-dialog__speaker font-black" data-speaker={speaker === '系統' ? 'system' : 'agent'}>
          {speaker}
        </div>
      )}
      <p className="mt-2 tracking-wide min-h-[60px]">
        <TypewriterText text={text} isTypingDone={isTypingDone} onComplete={onTypingComplete} />
      </p>
      <div className="story-dialog__tap font-bold tracking-widest flex items-center gap-1">
        <span>▼</span> TAP
      </div>
    </div>
);

export const TutorialSequence: React.FC<{ bgMode: BackgroundMode, onComplete: () => void, onSetBgMode: (mode: BackgroundMode) => void }> = ({ bgMode, onComplete, onSetBgMode }) => {
  const [stepIndex, setStepIndex] = useState(0);
  
  const [gameLayerOpacity, setGameLayerOpacity] = useState(0);
  const [showGrid, setShowGrid] = useState(false);
  const [showPaddle, setShowPaddle] = useState(false);
  const [showBurstUI, setShowBurstUI] = useState(false);
  const [isFinalExiting, setIsFinalExiting] = useState(false);
  
  const [freezeTime, setFreezeTime] = useState(false);
  const [showSwipePrompt, setShowSwipePrompt] = useState(false);
  const [isFadingOut, setIsFadingOut] = useState(false);
  
  const [isTypingDone, setIsTypingDone] = useState(false);
  const isTypingRef = useRef(false);
  
  const gameRef = useRef<any>(null);
  const touchStartY = useRef(0);

  const [playerState] = useState<Player>(() => {
    const newton = CHARACTERS.find(c => c.id === 'newton')!;
    const p: Player = {
        pos: { x: window.innerWidth / 2, y: window.innerHeight - 120 },
        hp: 100, maxHp: 100, ballCooldowns: [], chargeLevel: 0, burstEnergy: 0,
        invincibilityTimer: 0, healFlashTimer: 0,
        attrs: { ...INITIAL_ATTRS, burstType: newton.burstType, collisionHeal: 0, burstEfficiency: 0, maxBalls: 3, entangledLevel: 0, uncertaintyLevel: 0 }
    };
    newton.init(p, 0); 
    return p;
  });
  const character = CHARACTERS.find(c => c.id === 'newton')!;
  const currentStep = TUTORIAL_SCRIPT[stepIndex];

  useEffect(() => {
    setIsTypingDone(false);
    isTypingRef.current = currentStep?.view === 'DIALOG';
  }, [stepIndex, currentStep]);

  useEffect(() => {
    if (!isFadingOut || isFinalExiting) return;
    const timer = window.setTimeout(() => {
      setStepIndex(step => step + 1);
      setIsFadingOut(false);
    }, 500);
    return () => window.clearTimeout(timer);
  }, [isFadingOut, isFinalExiting]);

  useEffect(() => {
    if (!currentStep || isFinalExiting) return;

    if (currentStep.actions) {
      currentStep.actions.forEach(act => {
        switch(act) {
          case 'SET_BG_NONE': onSetBgMode(BackgroundMode.NONE); break;
          case 'SET_BG_IDLE': onSetBgMode(BackgroundMode.IDLE); break;
          case 'SET_BG_WARP': onSetBgMode(BackgroundMode.WARP); break;
          case 'SET_BG_BATTLE': onSetBgMode(BackgroundMode.BATTLE); break;
          case 'HIDE_GAME_LAYER': setGameLayerOpacity(0); break;
          case 'SHOW_GAME_LAYER': setGameLayerOpacity(1); break;
          case 'STAGE_1_STARS': 
            onSetBgMode(BackgroundMode.BATTLE); 
            setShowGrid(false); setShowPaddle(false); setShowBurstUI(false); 
            setGameLayerOpacity(1); 
            break;
          case 'STAGE_2_GRID': setShowGrid(true); break;
          case 'STAGE_3_PADDLE': setShowPaddle(true); break;
          case 'STAGE_4_BURST': setShowBurstUI(true); break;
          case 'SPAWN_MINION': gameRef.current?.tutorialSpawnMinion(); break;
          case 'SPAWN_BOSS': gameRef.current?.tutorialSpawnBoss(); break;
          case 'FREEZE_TIME': setFreezeTime(true); break;
          case 'UNFREEZE_TIME': setFreezeTime(false); break;
          case 'SHOW_SWIPE': setShowSwipePrompt(true); break;
          case 'HIDE_SWIPE': setShowSwipePrompt(false); break;
          case 'FORCE_BURST': gameRef.current?.tutorialForceBurst(); break;
          case 'BOSS_RETREAT': gameRef.current?.tutorialBossRetreat(); break;
          case 'CLEAR_ENTITIES': gameRef.current?.tutorialClear(); break;
          case 'CRACK_PADDLE': gameRef.current?.tutorialCrackPaddle(); break;
          case 'FINISH_TUTORIAL': 
            onComplete();
            break;
        }
      });
    }

    let timer: number;
    if (currentStep.waitFor === 'AUTO') {
      if (currentStep.delay) {
        timer = window.setTimeout(() => setStepIndex(s => s + 1), currentStep.delay);
      } else {
        setStepIndex(s => s + 1);
      }
    } else if (currentStep.waitFor === 'DELAY' && currentStep.delay) {
      timer = window.setTimeout(() => setStepIndex(s => s + 1), currentStep.delay);
    } else if (currentStep.waitFor === 'BOSS_SURVIVE') {
      timer = window.setTimeout(() => setStepIndex(s => s + 1), 5000);
    }

    return () => clearTimeout(timer);
  }, [stepIndex, isFinalExiting, onSetBgMode, onComplete]);

  useEffect(() => {
    if (!isFinalExiting) return;
    const timer = window.setTimeout(onComplete, 1000);
    return () => window.clearTimeout(timer);
  }, [isFinalExiting, onComplete]);

  const handleScreenTap = () => {
    if (isFinalExiting) return;
    if (currentStep?.waitFor === 'TAP') {
      if (currentStep.view === 'DIALOG') {
        if (isTypingRef.current) {
           setIsTypingDone(true);
           isTypingRef.current = false;
           return;
        }
        setStepIndex(s => s + 1);
      } else if (currentStep.view === 'LORE') {
        setIsFadingOut(true);
      }
    }
  };

  const handleTutorialAction = (action: string) => {
    setStepIndex(currentIdx => {
      const step = TUTORIAL_SCRIPT[currentIdx];
      if (!step) return currentIdx;
      if (action === 'FIRST_SHOT' && step.waitFor === 'FIRST_SHOT') return currentIdx + 1;
      if (action === 'MINION_KILL' && step.waitFor === 'MINION_KILL') return currentIdx + 1;
      if (action === 'SURVIVE' && step.waitFor === 'BOSS_SURVIVE') return currentIdx + 1;
      return currentIdx;
    });
  };

  const handleTouchStart = (e: React.TouchEvent | React.MouseEvent) => {
    touchStartY.current = 'touches' in e ? e.touches[0].clientY : e.clientY;
  };
  const handleTouchEnd = (e: React.TouchEvent | React.MouseEvent) => {
    const endY = 'changedTouches' in e ? e.changedTouches[0].clientY : e.clientY;
    if (endY - touchStartY.current > 50) {
      setStepIndex(currentIdx => {
        if (TUTORIAL_SCRIPT[currentIdx]?.waitFor === 'SWIPE_DOWN') return currentIdx + 1;
        return currentIdx;
      });
    }
  };

  const isDialogActive = currentStep?.view === 'LORE' || currentStep?.view === 'DIALOG';
  const effectiveFreezeTime = freezeTime || isDialogActive;

  if (!currentStep) return null;

  return (
    <div className={`story-sequence relative w-full h-full bg-transparent overflow-hidden flex flex-col transition-opacity duration-1000 ${isFinalExiting ? 'opacity-0' : 'opacity-100'}`}>
        {currentStep.holdOpeningBlack && <div className="absolute inset-0 bg-black" aria-hidden="true" />}
        {currentStep.view === 'LORE' && bgMode === BackgroundMode.NONE && (
          <div className="absolute inset-0 bg-black" aria-hidden="true">
            <div className="story-opening absolute inset-0" data-fading={currentStep.fadeOpeningToBlack && isFadingOut} />
          </div>
        )}
        
        <div
          className={`story-game-layer absolute inset-0 z-10 transition-opacity duration-1000 ${gameLayerOpacity === 0 ? 'opacity-0 pointer-events-none motion-reduce:transition-none' : 'opacity-100'}`}
          data-crack-impact={currentStep.actions?.includes('CRACK_PADDLE')}
        >
          <GameContainer 
            ref={gameRef}
            level={1}
            score={0}
            initialPlayer={playerState}
            character={character}
            onGameOver={() => {}}
            onWin={() => {}}
            updateScore={() => {}}
            isTutorial={true}
            freezeTime={effectiveFreezeTime}
            onTutorialAction={handleTutorialAction}
            showGrid={showGrid}
            showPaddle={showPaddle}
            showBurstUI={showBurstUI}
          />
        </div>

        {currentStep.waitFor === 'TAP' && (
          <div className="absolute inset-0 z-[200] cursor-pointer" onClick={handleScreenTap} />
        )}

        <div className={`story-lore absolute inset-0 flex items-center justify-center z-[210] pointer-events-none transition-opacity ${isFadingOut ? 'duration-500' : 'duration-200'} ${isFadingOut ? 'opacity-0' : 'opacity-100'}`}>
          {currentStep.view === 'LORE' && (
            <p className="text-white text-[17px] leading-[2.2] text-center tracking-[0.2em] drop-shadow-md">
              {renderText(currentStep.text || '')}
            </p>
          )}
        </div>

        <div className="story-dialog-scene z-[300]" data-speaker={currentStep.view === 'DIALOG' && !currentStep.hidePortrait ? currentStep.speaker : undefined}>
          <LoadingImage className="story-dialog-portrait" src={newtonStoryPortrait} alt="" aria-hidden="true" decoding="sync" />
          {currentStep.view === 'DIALOG' && currentStep.text && (
          <AVGDialog 
            key={stepIndex} 
            speaker={currentStep.speaker || ''} 
            text={currentStep.text} 
            isTypingDone={isTypingDone}
            onTypingComplete={() => { isTypingRef.current = false; }}
          />
          )}
        </div>

        {showSwipePrompt && (
          <div 
            className="absolute inset-0 z-[250] bg-black/50 flex flex-col items-center justify-center pointer-events-auto cursor-ns-resize"
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
            onMouseDown={handleTouchStart}
            onMouseUp={handleTouchEnd}
          >
            <div className="w-24 h-48 border-2 border-dashed border-amber-400/50 rounded-full relative overflow-hidden pointer-events-none">
              <div className="w-12 h-12 bg-white/80 rounded-full absolute top-4 left-1/2 -translate-x-1/2 animate-swipe-down" />
            </div>
            <p className="text-amber-400 font-black mt-8 text-xl tracking-widest drop-shadow-lg pointer-events-none">
              向下滑動釋放量子爆裂！
            </p>
          </div>
        )}

        {!currentStep.closingBackdrop && <button
           onClick={() => setIsFinalExiting(true)}
           disabled={isFinalExiting}
           aria-label="跳過劇情與教學"
           className="story-skip menu-target absolute z-[300] bg-slate-950/70 hover:bg-slate-800 text-slate-200 px-4 py-2 rounded-full text-xs font-black tracking-widest backdrop-blur-md border border-white/20 transition-all active:scale-95"
        >
           SKIP
        </button>}

        <div className="story-closing-backdrop absolute inset-0 z-20 bg-black pointer-events-none" data-black={currentStep.closingBackdrop === 'black'} />

    </div>
  );
};

export default TutorialSequence;
