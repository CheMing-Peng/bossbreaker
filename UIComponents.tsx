
import React, { useState, useRef, useEffect } from 'react';
import { CHARACTERS, Character } from './registryCharacters';
import { PowerUp, CharacterCollection, CharacterRecord, PoolType, GachaState } from './types';
import { SUMMON_COST_SINGLE, SUMMON_COST_TEN, MAX_BREAKTHROUGH_CARDS } from './constants';
import GachaSystem from './GachaSystem';

// 自定義 Hook：處理拖拽滾動，並解決與 CSS Snap 的衝突
const useDraggableScroll = (direction: 'x' | 'y' = 'x') => {
  const ref = useRef<HTMLDivElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const startPos = useRef({ x: 0, y: 0 });
  const scrollPos = useRef({ left: 0, top: 0 });

  const onStart = (pageX: number, pageY: number) => {
    if (!ref.current) return;
    setIsDragging(true);
    startPos.current = { x: pageX, y: pageY };
    scrollPos.current = {
      left: ref.current.scrollLeft,
      top: ref.current.scrollTop
    };
    
    // 拖動開始時暫時關閉平滑滾動，避免與手動位移衝突
    ref.current.style.scrollBehavior = 'auto';
  };

  const onMove = (pageX: number, pageY: number) => {
    if (!isDragging || !ref.current) return;
    
    const dx = pageX - startPos.current.x;
    const dy = pageY - startPos.current.y;

    if (direction === 'x') {
      ref.current.scrollLeft = scrollPos.current.left - dx * 1.5;
    } else {
      ref.current.scrollTop = scrollPos.current.top - dy * 1.5;
    }
  };

  const onEnd = () => {
    setIsDragging(false);
    if (ref.current) {
      // 拖動結束，還原平滑滾動，讓 CSS Snap 接手完成對齊
      ref.current.style.scrollBehavior = 'smooth';
    }
  };

  // 滑鼠事件
  const onMouseDown = (e: React.MouseEvent) => {
    if ((e.target as HTMLElement).closest('button')) return;
    onStart(e.pageX, e.pageY);
  };
  
  const onMouseMove = (e: React.MouseEvent) => {
    if (isDragging) e.preventDefault();
    onMove(e.pageX, e.pageY);
  };

  // 觸控事件
  const onTouchStart = (e: React.TouchEvent) => {
    if ((e.target as HTMLElement).closest('button')) return;
    onStart(e.touches[0].pageX, e.touches[0].pageY);
  };
  
  const onTouchMove = (e: React.TouchEvent) => {
    onMove(e.touches[0].pageX, e.touches[0].pageY);
  };

  return { 
    ref, 
    onMouseDown, 
    onMouseMove, 
    onMouseUp: onEnd, 
    onMouseLeave: onEnd,
    onTouchStart,
    onTouchMove,
    onTouchEnd: onEnd,
    className: `${isDragging ? 'cursor-grabbing select-none' : 'cursor-grab'} ${direction === 'x' ? 'allow-scroll' : 'allow-scroll-y'}`
  };
};

export const CloseButton: React.FC<{ onClick: () => void, className?: string }> = ({ onClick, className = "" }) => (
  <button 
    onClick={onClick} 
    className={`absolute top-6 right-6 z-[210] w-12 h-12 flex items-center justify-center bg-slate-800/80 hover:bg-slate-700 text-white scifi-clip scifi-border shadow-2xl backdrop-blur-md transition-all active:scale-90 ${className}`}
  >
    <span className="text-2xl font-black">✕</span>
  </button>
);

export const DiamondBadge: React.FC<{ amount: number, className?: string }> = ({ amount, className = "" }) => (
  <div className={`absolute top-6 left-6 flex items-center gap-2 bg-slate-900/90 scifi-border px-4 py-2 rounded-xl shadow-xl backdrop-blur-md z-[210] ${className}`}>
    <span className="text-base">💎</span>
    <span className="font-mono font-black text-cyan-400 text-base tracking-tighter">{amount.toLocaleString()}</span>
  </div>
);

export const CharacterCard: React.FC<{ char: Character, isActive: boolean, breakthrough?: number }> = ({ char, isActive, breakthrough = 0 }) => (
  <div 
    className="menu-character-card flex-shrink-0 flex flex-col items-center justify-center snap-center transition-all duration-300 transform pointer-events-none"
    style={{
       opacity: isActive ? 1 : 0.55,
       scale: isActive ? '1.08' : '0.9',
    }}
  >
    <div className={`relative w-24 h-24 flex items-center justify-center scifi-clip scifi-border transition-all duration-500 shadow-xl overflow-hidden ${
      isActive 
        ? char.rarity === 'SSR' ? 'bg-gradient-to-tr from-amber-600/40 to-yellow-300/40' :
          char.rarity === 'SR' ? 'bg-purple-600/40 to-indigo-400/40' :
          'bg-gradient-to-tr from-blue-600/40 to-cyan-400/40'
        : 'bg-slate-800'
    }`}>
      <span className="text-5xl" aria-hidden="true">{char.emoji}</span>
      {char.fullArt && (
        <img
          src={char.fullArt}
          alt=""
          draggable={false}
          className="menu-character-portrait"
          onError={event => { event.currentTarget.hidden = true; }}
        />
      )}
      {breakthrough > 0 && (
        <div className="absolute bottom-1 right-1 bg-amber-500 text-white text-[9px] font-black px-1.5 py-0.5 rounded-sm shadow-lg border border-white/20">
          ★{breakthrough}
        </div>
      )}
    </div>
  </div>
);

export const UpgradeCard: React.FC<{ pu: PowerUp, count: number, onSelect: () => void }> = ({ pu, count, onSelect }) => (
  <button 
    onClick={onSelect}
    className={`p-4 scifi-clip scifi-border text-left transition-all active:scale-95 hover:brightness-125 relative overflow-hidden group ${
    pu.rarity === 'ULTRA' ? 'bg-amber-500/10' :
    pu.rarity === 'RARE' ? 'bg-purple-500/10' :
    pu.rarity === 'UNCOMMON' ? 'bg-blue-500/10' : 'bg-slate-800/60'
    }`}
  >
    <div className="absolute inset-0 bg-[linear-gradient(110deg,transparent,45%,rgba(255,255,255,0.1),55%,transparent)] bg-[length:200%_100%] animate-shimmer opacity-0 group-hover:opacity-100 transition-opacity"></div>
    <div className="flex justify-between items-start mb-1 relative z-10">
      <div className="flex flex-col">
        <span className="font-black text-lg leading-none uppercase tracking-wide text-cyan-50">{pu.name}</span>
        {pu.maxSelection && (
          <span className="text-[9px] text-slate-500 mt-1 uppercase font-bold mono">
            LEVEL: {count} / {pu.maxSelection}
          </span>
        )}
      </div>
      <span className={`text-[9px] px-2 py-0.5 rounded-sm font-black mono ${
          pu.rarity === 'ULTRA' ? 'bg-amber-500 text-white shadow-[0_0_10px_#f59e0b]' :
          pu.rarity === 'RARE' ? 'bg-purple-500 text-white shadow-[0_0_10px_#a855f7]' :
          pu.rarity === 'UNCOMMON' ? 'bg-blue-500 text-white shadow-[0_0_10px_#3b82f6]' : 'bg-slate-600 text-slate-300'
      }`}>{pu.rarity}</span>
    </div>
    <p className="text-[11px] text-slate-400 mt-2 relative z-10 font-medium">"{pu.description}"</p>
  </button>
);

export const SummonOverlay: React.FC<{ 
  diamonds: number, 
  onSummon: (count: number, poolType: PoolType) => Character[] | undefined, 
  onClose: () => void 
}> = ({ diamonds, onSummon, onClose }) => {
  const [results, setResults] = useState<Character[] | null>(null);
  const [activePool, setActivePool] = useState<PoolType>(PoolType.EVENT);
  const [gachaState, setGachaState] = useState<GachaState>(GachaState.IDLE);
  const scrollProps = useDraggableScroll('y');

  const isSummoning = gachaState !== GachaState.IDLE;
  const showTopUI = !results && !isSummoning;

  return (
    <div className="absolute inset-0 z-[200] bg-slate-950 flex flex-col items-center justify-center p-6 border-x border-slate-800">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_#312e81_0%,_#020617_70%)] opacity-30"></div>
      
      {showTopUI && (
        <>
          <DiamondBadge amount={diamonds} />
          <CloseButton onClick={onClose} />
          <div className="absolute top-20 left-0 right-0 z-[210] flex justify-center gap-2 px-6 animate-in fade-in duration-300">
            <button 
              onClick={() => setActivePool(PoolType.STANDARD)}
              className={`flex-1 py-2 text-[10px] font-black uppercase tracking-widest transition-all scifi-clip border ${
                activePool === PoolType.STANDARD 
                  ? 'bg-cyan-500 text-white border-cyan-400 shadow-[0_0_15px_rgba(6,182,212,0.5)]' 
                  : 'bg-slate-900/60 text-slate-500 border-slate-700 hover:border-slate-500'
              }`}
            >
              標準觀測
            </button>
            <button 
              onClick={() => setActivePool(PoolType.EVENT)}
              className={`flex-1 py-2 text-[10px] font-black uppercase tracking-widest transition-all scifi-clip border relative overflow-hidden ${
                activePool === PoolType.EVENT 
                  ? 'bg-purple-600 text-white border-purple-400 shadow-[0_0_15px_rgba(168,85,247,0.5)]' 
                  : 'bg-slate-900/60 text-slate-500 border-slate-700 hover:border-slate-500'
              }`}
            >
              特異點觀測
              <div className="absolute -top-1 -right-4 bg-red-500 text-white px-5 py-0.5 text-[7px] rotate-[25deg] shadow-lg animate-pulse">UP</div>
            </button>
          </div>
        </>
      )}

      {!results ? (
        <div className="absolute inset-0 pt-32">
           <GachaSystem 
             key={activePool}
             activePool={activePool}
             onSummonTrigger={(count) => onSummon(count, activePool)} 
             diamonds={diamonds}
             onFinish={(res) => setResults(res)}
             onStateChange={(s) => setGachaState(s)}
           />
        </div>
      ) : (
        <div className="relative z-10 w-full flex flex-col items-center h-full pt-20 animate-in slide-in-from-bottom duration-500">
          <div className="flex flex-col items-center mb-8">
            <h3 className="text-2xl font-black text-indigo-400 uppercase tracking-[0.4em] italic mb-1">波函數收束</h3>
            <div className="text-[9px] font-mono text-indigo-500/50 uppercase tracking-[0.3em] font-bold">WAVEFUNCTION_COLLAPSE_SUCCESS</div>
          </div>
          
          <div 
            {...scrollProps}
            className={`flex-1 w-full overflow-y-auto px-4 no-scrollbar max-h-[60vh] pb-6 ${scrollProps.className}`}
          >
            <div className={`grid ${results.length > 1 ? 'grid-cols-2' : 'grid-cols-1'} gap-4 max-w-md mx-auto`}>
              {results.map((char, i) => (
                <div key={i} className={`flex flex-col items-center p-4 scifi-clip scifi-border transition-all duration-500 ${
                  char.rarity === 'SSR' ? 'bg-amber-500/10 shadow-[0_0_20px_#f59e0b22]' :
                  char.rarity === 'SR' ? 'bg-purple-500/10 shadow-[0_0_20px_#a855f722]' : 'bg-slate-900 border-slate-700'
                } animate-in fade-in zoom-in duration-500`} style={{ animationDelay: `${i * 100}ms`, animationFillMode: 'both' }}>
                  <span className="text-4xl mb-2">{char.emoji}</span>
                  <span className={`text-[9px] font-black px-2 py-0.5 rounded-sm mb-1 mono ${
                    char.rarity === 'SSR' ? 'bg-amber-500 text-white shadow-[0_0_10px_#f59e0b]' :
                    char.rarity === 'SR' ? 'bg-purple-500 text-white shadow-[0_0_10px_#a855f7]' : 'bg-slate-600 text-slate-300'
                  }`}>{char.rarity}</span>
                  <span className="text-xs font-bold text-white text-center whitespace-nowrap tracking-wide">{char.name}</span>
                </div>
              ))}
            </div>
          </div>
          <button onClick={() => setResults(null)} className="mt-4 w-full max-w-[200px] py-4 bg-indigo-600 hover:bg-indigo-500 text-white scifi-clip scifi-border font-black uppercase tracking-widest mb-12 shadow-2xl transition-all active:scale-95 group relative overflow-hidden">
             <div className="absolute inset-0 bg-[linear-gradient(110deg,transparent,45%,rgba(255,255,255,0.4),55%,transparent)] bg-[length:200%_100%] animate-shimmer opacity-30"></div>
             確認結果
          </button>
        </div>
      )}
    </div>
  );
};

export const RosterOverlay: React.FC<{ 
  collection: CharacterCollection,
  breakthroughs: Record<string, number>,
  records: Record<string, CharacterRecord>,
  onBreakthrough: (id: string) => boolean,
  onClose: () => void 
}> = ({ collection, breakthroughs, records, onBreakthrough, onClose }) => {
  const [selectedChar, setSelectedChar] = useState<Character | null>(null);
  const [btAnimating, setBtAnimating] = useState(false);
  const detailScrollProps = useDraggableScroll('y');

  // 計算選中角色是否已解鎖
  const isSelectedUnlocked = selectedChar ? (collection[selectedChar.id] || 0) > 0 : false;

  const handleBt = (id: string) => {
    setBtAnimating(true);
    onBreakthrough(id);
    setTimeout(() => { setBtAnimating(false); }, 1000);
  };

  // 優化切換與開啟時的滑動效果
  useEffect(() => {
    if (selectedChar && detailScrollProps.ref.current) {
        const container = detailScrollProps.ref.current;
        
        // 為了確保有「滑動感」，我們先讓內容重置到 0，然後透過平滑滾動移到目標位置
        // 如果是 SSR 且解鎖，我們想要呈現「從立繪滑動到身分中心」的開場感
        if (selectedChar.rarity === 'SSR' && isSelectedUnlocked) {
            // 先瞬間重置到頂部（立繪層）
            container.style.scrollBehavior = 'auto';
            container.scrollTop = 0;
            
            // 稍作延遲，啟動平滑滑動到身分中心（第二層）
            const timer = setTimeout(() => {
                container.style.scrollBehavior = 'smooth';
                container.scrollTo({
                    top: window.innerHeight,
                    behavior: 'smooth'
                });
            }, 100);
            return () => clearTimeout(timer);
        } else {
            // 非 SSR 則平滑滑動到頂部
            container.style.scrollBehavior = 'smooth';
            container.scrollTo({ top: 0, behavior: 'smooth' });
        }
    }
  }, [selectedChar, isSelectedUnlocked]);

  return (
    <div className="absolute inset-0 z-[200] bg-slate-950 flex flex-col p-6 border-x border-slate-800 overflow-hidden">
      <div className="flex flex-col mb-8 pr-12">
        <h2 className="text-3xl font-black text-cyan-400 uppercase tracking-[0.2em] italic text-transparent bg-clip-text bg-[linear-gradient(110deg,#00f2ff,45%,#fff,55%,#00f2ff)] bg-[length:200%_100%] animate-shimmer">代理人檔案庫</h2>
        <div className="text-[9px] font-mono text-cyan-600/50 uppercase tracking-[0.4em] font-bold mt-1">ACCESSING_CENTRAL_ARCHIVE_SECURED</div>
      </div>
      
      {!selectedChar && <CloseButton onClick={onClose} />}

      <div className="flex-1 overflow-y-auto no-scrollbar pb-12 pt-4 allow-scroll-y">
        <div className="grid grid-cols-3 gap-3">
          {CHARACTERS.map(char => {
            const isUnlocked = (collection[char.id] || 0) > 0;
            const stars = breakthroughs[char.id] || 0;
            const canBT = isUnlocked && collection[char.id] > stars + 1 && stars < 3;

            return (
              <button 
                key={char.id}
                onClick={() => setSelectedChar(char)}
                className={`relative aspect-square flex flex-col items-center justify-center scifi-clip scifi-border transition-all active:scale-90 group overflow-hidden ${
                  isUnlocked 
                    ? char.rarity === 'SSR' ? 'bg-amber-950/20 shadow-[0_0_15px_rgba(245,158,11,0.1)]' :
                      char.rarity === 'SR' ? 'bg-purple-950/20 shadow-[0_0_15px_rgba(168,85,247,0.1)]' : 'bg-blue-950/20'
                    : 'bg-slate-900 opacity-40 grayscale'
                }`}
              >
                {!isUnlocked && <div className="absolute inset-0 bg-slate-950/40 backdrop-blur-sm z-10 flex items-center justify-center text-[8px] font-black text-slate-500 uppercase tracking-widest">Encrypted</div>}
                <div className="absolute inset-0 bg-[linear-gradient(110deg,transparent,45%,rgba(255,255,255,0.1),55%,transparent)] bg-[length:200%_100%] animate-shimmer opacity-20"></div>
                <span className="text-3xl mb-1 relative z-10">{char.emoji}</span>
                <span className="text-[8px] font-black uppercase text-slate-400 relative z-10 mono tracking-tighter">{isUnlocked ? char.name.split(' ')[0] : 'DATA_LOST'}</span>
                {isUnlocked && stars > 0 && (
                  <div className="absolute top-1 right-1 flex gap-0.5 z-10">
                    {Array.from({ length: stars }).map((_, i) => (
                      <div key={i} className="w-1.5 h-1.5 bg-amber-400 rounded-full shadow-[0_0_5px_#f59e0b]"></div>
                    ))}
                  </div>
                )}
                {canBT && (
                    <div className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 rounded-full border-2 border-slate-950 animate-pulse z-20"></div>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {selectedChar && (
        <div className={`absolute inset-0 z-[220] bg-slate-950 flex flex-col animate-in fade-in slide-in-from-bottom duration-300 overflow-hidden scanline-overlay`}>
           
           <div className="absolute inset-0 z-0 pointer-events-none">
              <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_0%,#020617_95%)] z-10"></div>
              {selectedChar.fullArt && isSelectedUnlocked ? (
                <img 
                  src={selectedChar.fullArt} 
                  className="w-full h-full object-cover animate-ken-burns opacity-40 blur-[2px]" 
                  alt="" 
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center opacity-10 blur-[4px]">
                   <span className="text-[200px]">{selectedChar.emoji}</span>
                </div>
              )}
           </div>

           <CloseButton onClick={() => setSelectedChar(null)} className="z-[250] !bg-slate-900/60" />
           
           <div 
             {...detailScrollProps}
             className={`relative z-20 flex-1 overflow-y-auto no-scrollbar snap-y snap-mandatory scroll-smooth h-full ${detailScrollProps.className}`}
             style={{ WebkitOverflowScrolling: 'touch' }}
           >
              {/* --- 上段：立繪展示 --- */}
              {selectedChar.rarity === 'SSR' && isSelectedUnlocked && (
                <div className="h-screen w-full snap-start flex flex-col items-center justify-center relative overflow-hidden">
                    <div className="absolute inset-0 z-0 flex items-center justify-center">
                        <img 
                            src={selectedChar.fullArt} 
                            className="h-full w-auto object-contain animate-ken-burns transition-opacity duration-1000"
                            alt="Full Art"
                        />
                    </div>
                    <div className="absolute bottom-12 left-0 right-0 flex flex-col items-center z-10">
                        <div className="bg-black/60 backdrop-blur-md px-8 py-3 scifi-clip scifi-border shadow-2xl flex flex-col items-center animate-pulse">
                            <span className="text-[10px] font-black text-white uppercase tracking-[0.5em] mb-1">HOLO VIEW</span>
                            <span className="text-[8px] font-mono text-cyan-500/50 uppercase tracking-[0.2em]">SYNCHRONIZING_VISUAL_CORE</span>
                        </div>
                        <div className="mt-6 text-slate-500 animate-bounce flex flex-col items-center">
                            <span className="text-xl">△</span>
                            <span className="text-[8px] font-black uppercase tracking-widest mt-1">ID CENTER</span>
                        </div>
                    </div>
                </div>
              )}

              {/* --- 中段：身分中心 --- */}
              <div className="h-screen w-full snap-start flex flex-col items-center justify-center px-8 relative bg-gradient-to-b from-transparent via-slate-950/40 to-transparent">
                {selectedChar.rarity === 'SSR' && isSelectedUnlocked && (
                    <div className="absolute top-12 flex flex-col items-center animate-bounce text-cyan-500 opacity-60">
                        <span className="text-xl">▽</span>
                        <span className="text-[9px] font-black tracking-widest uppercase">HOLO VIEW</span>
                    </div>
                )}

                <div className={`relative w-40 h-40 flex items-center justify-center scifi-clip scifi-border mb-8 transition-transform duration-500 ${btAnimating ? 'scale-110' : ''} ${
                  selectedChar.rarity === 'SSR' ? 'bg-amber-500/10 text-amber-500 shadow-[0_0_50px_rgba(245,158,11,0.2)]' :
                  selectedChar.rarity === 'SR' ? 'bg-purple-500/10 text-purple-500 shadow-[0_0_50px_rgba(168,85,247,0.2)]' :
                  'bg-blue-500/10 text-blue-500 shadow(0_0_50px_rgba(59,130,246,0.2))'
                }`}>
                  <div className="absolute inset-0 bg-[linear-gradient(110deg,transparent,45%,rgba(255,255,255,0.2),55%,transparent)] bg-[length:200%_100%] animate-shimmer"></div>
                  <span className="text-8xl drop-shadow-[0_0_20px_rgba(255,255,255,0.3)]">{selectedChar.emoji}</span>
                </div>

                <div className="flex flex-col items-center gap-1 mb-4">
                    <span className={`text-[11px] font-black px-4 py-1 rounded-sm mono shadow-lg ${
                    selectedChar.rarity === 'SSR' ? 'bg-amber-500 text-white shadow-amber-500/20' :
                    selectedChar.rarity === 'SR' ? 'bg-purple-500 text-white shadow-purple-500/20' : 'bg-slate-700 text-slate-300'
                    }`}>{selectedChar.rarity} CLASS</span>
                    <h3 className="text-5xl font-[900] text-white uppercase tracking-tighter drop-shadow-[0_0_30px_rgba(255,255,255,0.4)]">{selectedChar.name}</h3>
                </div>

                <p className="text-slate-200 italic text-base leading-relaxed text-center px-4 mb-12 max-w-[340px]">
                  "{isSelectedUnlocked ? selectedChar.description : '權限不足。無法讀取代理人詳細背景資料。'}"
                </p>

                <div className="absolute bottom-12 flex flex-col items-center animate-bounce text-slate-500">
                    <span className="text-[9px] font-black tracking-widest uppercase mb-1">DATA ARCHIVE</span>
                    <span className="text-xl">△</span>
                </div>
              </div>

              {/* --- 下段：數據檔案 --- */}
              <div className="min-h-screen w-full snap-start flex flex-col items-center pt-24 pb-32 px-8 bg-slate-950/80 backdrop-blur-md">
                <div className="w-full flex flex-col items-center mb-10">
                    <div className="w-24 h-[1px] bg-gradient-to-r from-transparent via-cyan-500/50 to-transparent mb-2"></div>
                    <span className="text-[10px] font-black text-cyan-500 uppercase tracking-[0.4em] mono">DATA_ARCHIVE_PROTOCOL</span>
                </div>

                <div className="w-full flex gap-4 mb-6 animate-in slide-in-from-bottom duration-500">
                    <div className="flex-1 bg-slate-900/60 backdrop-blur-md scifi-border p-4 flex flex-col items-center shadow-lg">
                        <span className="text-[9px] text-slate-500 font-bold uppercase tracking-widest mb-1 mono">LOOP_RECORD</span>
                        <span className="text-2xl font-mono font-black text-cyan-400">LV.{records[selectedChar.id]?.highLevel || 0}</span>
                    </div>
                    <div className="flex-1 bg-slate-900/60 backdrop-blur-md scifi-border p-4 flex flex-col items-center shadow-lg">
                        <span className="text-[9px] text-slate-500 font-bold uppercase tracking-widest mb-1 mono">BEST_SCORE</span>
                        <span className="text-2xl font-mono font-black text-amber-400">{(records[selectedChar.id]?.highScore || 0).toLocaleString()}</span>
                    </div>
                </div>

                <div className="w-full bg-slate-900/80 backdrop-blur-xl scifi-clip scifi-border p-8 space-y-8 text-left shadow-2xl animate-in fade-in duration-700">
                  <div className="flex justify-between items-center">
                    <span className="text-slate-400 text-[10px] font-black uppercase tracking-[0.3em] mono">SYNC_STATUS</span>
                    <div className="flex gap-2">
                      {[1, 2, 3].map(star => (
                        <div key={star} className={`w-4 h-4 rounded-full transition-all duration-700 ${ (breakthroughs[selectedChar.id] || 0) >= star ? 'bg-amber-400 shadow-[0_0_15px_#f59e0b]' : 'bg-slate-800'}`}></div>
                      ))}
                    </div>
                  </div>

                  <div className="h-px bg-slate-800/50"></div>

                  <div className="grid grid-cols-2 gap-6">
                    <div className="flex flex-col">
                      <span className="text-slate-500 text-[9px] font-bold uppercase mono mb-1">OFFENSIVE_COEFF</span>
                      <span className={`text-2xl font-mono font-black ${btAnimating ? 'text-white' : 'text-red-400'}`}>+{(1 + (breakthroughs[selectedChar.id] || 0)) * 20}%</span>
                    </div>
                    <div className="flex flex-col">
                      <span className="text-slate-500 text-[9px] font-bold uppercase mono mb-1">DEFENSIVE_COEFF</span>
                      <span className={`text-2xl font-mono font-black ${btAnimating ? 'text-white' : 'text-blue-400'}`}>+{(1 + (breakthroughs[selectedChar.id] || 0)) * 10}%</span>
                    </div>
                  </div>

                  <div className="bg-black/80 p-5 scifi-clip border border-slate-800/80 backdrop-blur-sm relative shadow-inner">
                    <div className="absolute top-0 right-0 w-10 h-10 border-t border-r border-cyan-500/30"></div>
                    <h4 className="text-[10px] text-cyan-500 font-black uppercase mb-3 tracking-widest mono">// POTENTIAL_REVEALED</h4>
                    <p className="text-xs text-slate-300 leading-relaxed font-medium">
                      {isSelectedUnlocked ? (
                        <>
                          {selectedChar.id === 'ohm' && '極限潛能：蓄能速度大幅提升。'}
                          {selectedChar.id === 'newton' && '極限潛能：初始最大球數 +2。'}
                          {selectedChar.id === 'einstein' && '極限潛能：碰撞回復與防禦力額外加成。'}
                          {selectedChar.rarity === 'R' && breakthroughs[selectedChar.id] < 3 && '滿星解鎖額外基礎數值。'}
                          {selectedChar.rarity === 'SR' && breakthroughs[selectedChar.id] < 3 && '滿星解鎖量子爆裂強化。'}
                          {selectedChar.rarity === 'SSR' && breakthroughs[selectedChar.id] < 3 && '滿星解鎖過載核心。'}
                          {breakthroughs[selectedChar.id] === 3 && '已達極限：量子潛能完全釋放。'}
                        </>
                      ) : '數據鎖定中。請先獲得該代理人以解析其潛能路徑。'}
                    </p>
                  </div>
                </div>

                <div className="mt-10 w-full animate-in slide-in-from-bottom duration-700">
                  {breakthroughs[selectedChar.id] >= 3 ? (
                    <div className="py-5 bg-green-950/20 text-green-500 scifi-clip border border-green-500/30 font-black uppercase tracking-widest text-center shadow-[0_0_25px_rgba(34,197,94,0.15)]">
                      AUTHORIZED / FULL_POTENTIAL
                    </div>
                  ) : (
                    <button 
                      disabled={collection[selectedChar.id] <= (breakthroughs[selectedChar.id] || 0) + 1 || btAnimating}
                      onClick={() => handleBt(selectedChar.id)}
                      className={`w-full py-5 scifi-clip scifi-border font-black uppercase tracking-widest transition-all active:scale-95 group relative overflow-hidden shadow-2xl ${
                          collection[selectedChar.id] > (breakthroughs[selectedChar.id] || 0) + 1
                          ? 'bg-gradient-to-r from-orange-600 to-amber-600 text-white'
                          : 'bg-slate-900 text-slate-600 cursor-not-allowed border-slate-800'
                      }`}
                    >
                      {collection[selectedChar.id] > (breakthroughs[selectedChar.id] || 0) + 1 && (
                        <div className="absolute inset-0 bg-[linear-gradient(110deg,transparent,45%,rgba(255,255,255,0.4),55%,transparent)] bg-[length:200%_100%] animate-shimmer opacity-30"></div>
                      )}
                      {collection[selectedChar.id] > (breakthroughs[selectedChar.id] || 0) + 1 
                        ? (btAnimating ? 'BREAKING_CORE...' : '極限突破 (REWRITE_CORE)') 
                        : `INSUFFICIENT_DATA (${collection[selectedChar.id] || 0}/${(breakthroughs[selectedChar.id] || 0) + 2})`}
                    </button>
                  )}
                </div>

                <div className="mt-16 text-slate-600 flex flex-col items-center gap-2">
                  <div className="w-1.5 h-1.5 bg-slate-700 rounded-full"></div>
                  <span className="text-[10px] font-black uppercase tracking-[0.5em] mono">END_OF_ARCHIVE</span>
                </div>
              </div>
           </div>
        </div>
      )}
    </div>
  );
};
