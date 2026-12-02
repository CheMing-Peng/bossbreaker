
import React, { useState } from 'react';
import type { GMAttribute, GMGameControls } from './GameContainer';

interface GMPanelProps {
  gameRef: React.RefObject<GMGameControls | null>;
  isSessionActive: boolean;
  level: number;
  onAddDiamonds: (amount: number) => void;
  onMasterUnlock: () => void;
  onResetSave: () => void;
}

const GMPanel: React.FC<GMPanelProps> = ({ gameRef, isSessionActive, level, onAddDiamonds, onMasterUnlock, onResetSave }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [, setRevision] = useState(0);

  if (!isOpen) {
    return (
      <button 
        onClick={() => setIsOpen(true)}
        className="fixed bottom-6 right-6 z-[200] bg-red-600/80 hover:bg-red-600 text-white px-4 py-2 rounded-full font-bold text-xs shadow-lg backdrop-blur-sm transition-all border border-white/20"
      >
        DEBUG PANEL
      </button>
    );
  }

  const handleMod = (field: GMAttribute, amount: number) => {
    if (!isSessionActive) return;
    gameRef.current?.gmAdjustAttribute(field, amount);
    setRevision(revision => revision + 1);
  };

  const handleGravityMod = (v: number) => {
    handleMod('gravityRange', v);
    handleMod('gravityStrength', v > 0 ? 0.05 : -0.05);
  };

  return (
    <div className="fixed bottom-6 right-6 z-[200] w-72 bg-slate-900/95 border border-red-500/50 rounded-2xl shadow-2xl backdrop-blur-md flex flex-col overflow-hidden font-mono text-[11px]">
      <div className="bg-red-950/50 p-3 border-b border-red-500/30 flex justify-between items-center">
        <span className="text-red-400 font-bold tracking-widest">GM TERMINAL v1.3</span>
        <button onClick={() => setIsOpen(false)} className="text-slate-400 hover:text-white">✕</button>
      </div>

      <div className="p-4 space-y-4 max-h-[60vh] overflow-y-auto no-scrollbar allow-scroll-y">
        {/* 作弊功能區 */}
        <section>
          <h4 className="text-slate-500 mb-2 uppercase text-[9px] font-bold tracking-tighter">Cheats & Hacks</h4>
          <div className="grid grid-cols-1 gap-2">
            <button 
                onClick={onMasterUnlock} 
                className="bg-red-600 hover:bg-red-500 text-white font-black p-2 rounded transition-all flex items-center justify-center gap-2 scifi-clip"
            >
              <span>⚡</span> MASTER_UNLOCK_ALL
            </button>
            <button 
                onClick={() => onAddDiamonds(10000)} 
                className="bg-indigo-600 hover:bg-indigo-500 text-white font-black p-2 rounded transition-all flex items-center justify-center gap-2"
            >
              <span className="menu-icon menu-icon--particle" aria-hidden="true" /> +10,000 觀測粒子
            </button>
            <button type="button" onClick={onResetSave}
              className="border border-red-400/50 bg-red-950/60 text-red-200 hover:bg-red-900 p-2 rounded font-bold">
              重置 GM 進度
            </button>
          </div>
        </section>

        {/* 關卡與系統 (僅遊戲中可用) */}
        <fieldset disabled={!isSessionActive} className={isSessionActive ? '' : 'opacity-40'}>
          <h4 className="text-slate-500 mb-2 uppercase text-[9px] font-bold">Combat Simulation</h4>
          <div className="grid grid-cols-2 gap-2">
            <button onClick={() => gameRef.current?.gmWin(false)} className="bg-slate-800 hover:bg-green-700 p-2 rounded transition-colors">SKIP LEVEL</button>
            <button onClick={() => gameRef.current?.gmWin(true)} className="bg-slate-800 hover:bg-red-700 p-2 rounded transition-colors">INSTA-KILL</button>
          </div>
        </fieldset>

        {/* 玩家狀態 (僅遊戲中可用) */}
        <fieldset disabled={!isSessionActive} className={isSessionActive ? '' : 'opacity-40'}>
          <h4 className="text-slate-500 mb-2 uppercase text-[9px] font-bold">Player Stats</h4>
          <div className="space-y-2">
            <div className="flex justify-between items-center gap-2">
              <button onClick={() => gameRef.current?.gmHeal()} className="flex-1 bg-green-900/40 text-green-400 border border-green-400/30 p-2 rounded">FULL HEAL</button>
              <button onClick={() => gameRef.current?.gmFillBurst()} className="flex-1 bg-cyan-900/40 text-cyan-400 border border-cyan-400/30 p-2 rounded">FILL BURST</button>
            </div>
            <StatControl label="ATK" current={gameRef.current?.getPlayer().attrs.attack} onAdd={(v) => handleMod('attack', v)} />
            <StatControl label="DEF" current={gameRef.current?.getPlayer().attrs.defense} onAdd={(v) => handleMod('defense', v)} />
          </div>
        </fieldset>

        <fieldset disabled={!isSessionActive} className={isSessionActive ? '' : 'opacity-40'}>
          <h4 className="text-slate-500 mb-2 uppercase text-[9px] font-bold">Physics & Ability</h4>
          <div className="space-y-2">
            <StatControl label="GRAVITY" current={gameRef.current?.getPlayer()?.attrs.gravityRange} onAdd={(v) => handleGravityMod(v)} />
            <StatControl label="PADDLE" current={gameRef.current?.getPlayer().attrs.paddleWidth} onAdd={(v) => handleMod('paddleWidth', v)} />
            <div className="flex justify-between items-center bg-black/20 p-1.5 rounded">
              <span>MAX BALLS</span>
              <div className="flex gap-1">
                <button onClick={() => handleMod('maxBalls', 1)} className="bg-slate-700 px-2 rounded hover:bg-slate-600">+</button>
              </div>
            </div>
          </div>
        </fieldset>
      </div>
      
      <div className="p-2 bg-black/30 text-[9px] text-center text-slate-500 border-t border-white/5">
        STATUS: {isSessionActive ? <span className="text-green-500 font-bold">ACTIVE SESSION</span> : <span className="text-amber-500 font-bold">STANDBY</span>}
        {isSessionActive && ` | LV: ${level}`}
      </div>
    </div>
  );
};

const StatControl: React.FC<{ label: string, current: number | undefined, onAdd: (v: number) => void }> = ({ label, current, onAdd }) => (
  <div className="flex justify-between items-center bg-black/20 p-1.5 rounded">
    <span className="text-slate-400">{label}: <span className="text-white">{current ?? '?'}</span></span>
    <div className="flex gap-1">
      <button onClick={() => onAdd(-10)} className="bg-slate-700 px-1.5 rounded hover:bg-slate-600">-</button>
      <button onClick={() => onAdd(10)} className="bg-slate-700 px-1.5 rounded hover:bg-slate-600">+</button>
    </div>
  </div>
);

export default GMPanel;
