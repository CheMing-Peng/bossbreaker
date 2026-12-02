
import { LoadingImage } from './LoadingImage';
import { prepareImages } from './LoadingStatus';
import archiveBackground from './img/agent-archive.webp';
import React, { useState, useRef, useEffect, useLayoutEffect } from 'react';
import { CHARACTERS, Character, type SummonResult } from './registryCharacters';
import { PowerUp, CharacterCollection, CharacterRecord, PoolType, GachaState } from './types';
import GachaSystem from './GachaSystem';
import { CharacterMotionVideo } from './CharacterMotionVideo';
import { SummonCardBadge, SummonPortraitArt, SummonRarityBadge } from './SummonPortraitReveal';

export const CharacterCard: React.FC<{ char: Character; isActive: boolean; onOpenDetails: (trigger: HTMLButtonElement) => void }> = ({ char, isActive, onOpenDetails }) => (
  <div 
    className="menu-character-card flex-shrink-0 flex flex-col items-center justify-center snap-center transition-all duration-300 transform pointer-events-none"
    style={{
       opacity: isActive ? 1 : 0.78,
       scale: isActive ? '1.06' : '0.9',
    }}
  >
    <div className="menu-portrait-frame menu-frame" data-active={isActive} data-rarity={char.rarity}>
      <span className="text-5xl" aria-hidden="true">{char.emoji}</span>
      {char.fullArt && (
        <div className="menu-portrait-crop">
          <LoadingImage
            src={char.fullArt}
            alt=""
            draggable={false}
            className="menu-character-portrait"
          />
        </div>
      )}
      <div className="menu-card-identity">
        <span>{char.name.split(' (')[0]}{char.id.endsWith('_ssr') && <small>量子升級</small>}</span>
        <span className="menu-card-rarity">{char.rarity}</span>
      </div>
      {isActive && (
        <button type="button" className="menu-card-details" aria-label={`查看${char.name}的角色詳情`}
          onMouseDown={event => event.stopPropagation()} onClick={event => onOpenDetails(event.currentTarget)}>
          <span aria-hidden="true" />
        </button>
      )}
    </div>
  </div>
);

export const UpgradeCard: React.FC<{
  pu: PowerUp;
  count: number;
  index: number;
  locked: boolean;
  selected: boolean;
  onSelect: () => void;
}> = ({ pu, count, index, locked, selected, onSelect }) => (
  <button type="button" onClick={onSelect} className="battle-upgrade-card"
    data-rarity={pu.rarity} data-upgrade={pu.id} data-selected={selected}
    aria-disabled={locked} style={{ '--upgrade-entry-delay': `${index * 95}ms` } as React.CSSProperties}>
    <span className="battle-upgrade-card-art" aria-hidden="true" />
    <span className="battle-upgrade-card-header">
      <span className="battle-upgrade-name">{pu.name}</span>
      <span className="battle-upgrade-rarity">{pu.rarity}</span>
    </span>
    {pu.maxSelection && <span className="battle-upgrade-level mono">LEVEL {count} / {pu.maxSelection}</span>}
    <span className="battle-upgrade-description">{pu.description}</span>
  </button>
);

export const SummonOverlay: React.FC<{
  diamonds: number;
  onSummon: (count: number, poolType: PoolType) => SummonResult[] | undefined;
  onClose: () => void;
  preparing: boolean;
  onOpeningVideoReady: () => void;
}> = ({ diamonds, onSummon, onClose, preparing, onOpeningVideoReady }) => {
  const [results, setResults] = useState<SummonResult[] | null>(null);
  const [activePool, setActivePool] = useState<PoolType>(PoolType.EVENT);
  const [stage, setStage] = useState(GachaState.IDLE);
  const poolButton = useRef<HTMLButtonElement>(null);
  const confirm = useRef<HTMLButtonElement>(null);
  const idle = !results && stage === GachaState.IDLE;
  const singleResult = results?.length === 1 ? results[0] : null;
  const singleReady = useRef(false);
  const skippedReveal = useRef(false);

  useLayoutEffect(() => {
    if (results) confirm.current?.focus({ preventScroll: true });
  }, [results]);

  const closeResults = () => {
    singleReady.current = false;
    skippedReveal.current = false;
    setStage(GachaState.IDLE);
    setResults(null);
    requestAnimationFrame(() => poolButton.current?.focus({ preventScroll: true }));
  };

  return (
    <div className="summon-screen" data-pool={activePool}>
      {idle && (
        <header className="summon-header">
          <div className="summon-header-row">
            <span className="summon-balance menu-frame" aria-label={`觀測粒子餘額 ${diamonds.toLocaleString()}`}><span className="menu-icon menu-icon--particle" aria-hidden="true" />{diamonds.toLocaleString()}</span>
            <button type="button" className="archive-close menu-control" onClick={onClose} aria-label="關閉召喚">✕</button>
          </div>
          <div className="summon-pools" aria-label="觀測卡池">
            <button type="button" ref={activePool === PoolType.STANDARD ? poolButton : undefined}
              aria-pressed={activePool === PoolType.STANDARD} onClick={() => setActivePool(PoolType.STANDARD)}>標準觀測</button>
            <button type="button" ref={activePool === PoolType.EVENT ? poolButton : undefined}
              aria-pressed={activePool === PoolType.EVENT} onClick={() => setActivePool(PoolType.EVENT)}>特異點觀測 <small>UP</small></button>
          </div>
        </header>
      )}

      {!results ? (
        <div className="summon-stage" data-idle={idle}>
          <GachaSystem key={activePool} activePool={activePool} diamonds={diamonds} onStateChange={setStage}
            preparing={preparing} onOpeningVideoReady={onOpeningVideoReady}
            onSummonTrigger={count => onSummon(count, activePool)} onFinish={(cards, skipped = false) => {
              skippedReveal.current = skipped;
              singleReady.current = skipped;
              setResults(cards);
            }} />
        </div>
      ) : singleResult ? (
        <button type="button" ref={confirm} className="summon-single-result"
          onClick={() => { if (singleReady.current) closeResults(); }} aria-label={`${singleResult.rarity} ${singleResult.name}${singleResult.isNew ? '，首次獲得' : ''}，確認結果並返回卡池`}
          aria-describedby="summon-single-description" data-rarity={singleResult.rarity}>
          <SummonPortraitArt character={singleResult} immediate={skippedReveal.current} onReady={() => { singleReady.current = true; }} />
          {singleResult.isNew && <SummonCardBadge />}
          <span className="summon-portrait-footer allow-scroll-y">
            <span className="summon-portrait-copy">
              <SummonRarityBadge rarity={singleResult.rarity} />
              <strong>{singleResult.name}</strong>
              <span className="summon-portrait-description" id="summon-single-description">
                <span>能力</span> {singleResult.description}
              </span>
            </span>
            <span className="summon-portrait-confirm menu-raster-control menu-control menu-secondary" aria-hidden="true">確認結果</span>
          </span>
        </button>
      ) : (
        <div className="summon-results">
          <h2>波函數收束</h2>
          <div className="summon-result-scroll allow-scroll-y">
            <div className="summon-result-grid">
              {results.map((character, index) => (
                <article key={index} className="summon-result-card" data-rarity={character.rarity} aria-label={character.name}>
                  <AgentPortrait character={character} />
                  <span className="summon-card-wave" aria-hidden="true" />
                  {character.refundDiamonds > 0 && (
                    <span className="summon-result-refund" role="img" aria-label={`轉換為 ${character.refundDiamonds} 觀測粒子`}>
                      <span aria-hidden="true">{character.refundDiamonds}<span className="menu-icon menu-icon--particle" /></span>
                    </span>
                  )}
                  <SummonRarityBadge rarity={character.rarity} />
                  {character.isNew && <SummonCardBadge />}
                  <strong className="summon-result-name">{character.name}</strong>
                </article>
              ))}
            </div>
          </div>
          <button type="button" ref={confirm} onClick={closeResults}
            className="archive-action menu-raster-control menu-control menu-secondary">確認結果</button>
        </div>
      )}
    </div>
  );
};

const AgentPortrait: React.FC<{ character: Character; loadArt?: boolean; loading?: 'eager' | 'lazy' }> = ({ character, loadArt = true, loading = 'lazy' }) => (
  <span className="agent-portrait" aria-hidden="true">
    <span>{character.emoji}</span>
    {loadArt && character.fullArt && <LoadingImage src={character.fullArt} alt="" loading={loading} />}
  </span>
);

export const RosterOverlay: React.FC<{
  collection: CharacterCollection;
  breakthroughs: Record<string, number>;
  records: Record<string, CharacterRecord>;
  onBreakthrough: (id: string) => boolean;
  onClose: () => void;
  onOpeningReady: () => void;
  initialCharacter: Character | null;
  preparing: boolean;
}> = ({ collection, breakthroughs, records, onBreakthrough, onClose, onOpeningReady, initialCharacter, preparing }) => {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [requestedPortraits, setRequestedPortraits] = useState<Set<string>>(() => new Set());
  const [selected, setSelected] = useState<Character | null>(initialCharacter);
  const [upgrading, setUpgrading] = useState(false);
  const [showMotionUnlock, setShowMotionUnlock] = useState(false);
  const [infoHidden, setInfoHidden] = useState(false);
  const [dragOffset, setDragOffset] = useState(0);
  const timer = useRef<number | null>(null);
  const trigger = useRef<HTMLButtonElement | null>(null);
  const closeDetail = useRef<HTMLButtonElement>(null);
  const confirmMotionUnlock = useRef<HTMLButtonElement>(null);
  const dragStart = useRef<{ x: number; y: number } | null>(null);
  const suppressClick = useRef(false);
  const wheelSettleUntil = useRef(0);

  useLayoutEffect(() => {
    if (initialCharacter) return prepareImages([archiveBackground, initialCharacter.fullArt], onOpeningReady, 4000);
    const scroll = scrollRef.current;
    if (!scroll) return;
    const cards = [...scroll.querySelectorAll<HTMLButtonElement>('button[data-character-id]')];
    const viewport = scroll.getBoundingClientRect();
    const firstScreen = cards.filter(card => {
      const bounds = card.getBoundingClientRect();
      return bounds.bottom > viewport.top && bounds.top < viewport.bottom;
    });
    const initialCards = new Set(firstScreen);
    const initialIds = new Set(firstScreen.map(card => card.getAttribute('data-character-id') ?? ''));
    setRequestedPortraits(initialIds);

    const observer = new IntersectionObserver(entries => {
      const visible = entries.filter(entry => entry.isIntersecting && entry.intersectionRatio > 0);
      if (!visible.length) return;
      setRequestedPortraits(previous => {
        const next = new Set(previous);
        for (const { target } of visible) {
          const id = target.getAttribute('data-character-id');
          if (id) next.add(id);
        }
        return next;
      });
      visible.forEach(({ target }) => observer.unobserve(target));
    }, { root: scroll });
    cards.filter(card => !initialCards.has(card)).forEach(card => observer.observe(card));

    const cancel = prepareImages([
      archiveBackground,
      ...CHARACTERS.filter(character => initialIds.has(character.id)).map(character => character.fullArt),
    ], onOpeningReady, 4000);
    return () => {
      observer.disconnect();
      cancel();
    };
  }, [initialCharacter, onOpeningReady]);

  const owned = selected ? collection[selected.id] || 0 : 0;
  const stars = selected ? breakthroughs[selected.id] || 0 : 0;
  const record = selected ? records[selected.id] : undefined;

  useEffect(() => () => {
    if (timer.current !== null) window.clearTimeout(timer.current);
  }, []);

  useLayoutEffect(() => {
    if (selected && !preparing) closeDetail.current?.focus({ preventScroll: true });
  }, [selected, preparing]);

  useLayoutEffect(() => {
    if (showMotionUnlock) confirmMotionUnlock.current?.focus({ preventScroll: true });
  }, [showMotionUnlock]);

  const dismissMotionUnlock = () => {
    setShowMotionUnlock(false);
    requestAnimationFrame(() => closeDetail.current?.focus({ preventScroll: true }));
  };

  const backToList = () => {
    if (upgrading && stars >= 3) return;
    if (timer.current !== null) window.clearTimeout(timer.current);
    timer.current = null;
    if (initialCharacter) {
      onClose();
      return;
    }
    setUpgrading(false);
    setInfoHidden(false);
    setDragOffset(0);
    setSelected(null);
    requestAnimationFrame(() => trigger.current?.focus({ preventScroll: true }));
  };

  const settleInfo = (hide: boolean) => {
    if (!owned || hide === infoHidden) return;
    setInfoHidden(hide);
    if (hide) closeDetail.current?.focus({ preventScroll: true });
  };

  const startDrag = (x: number, y: number) => {
    suppressClick.current = false;
    dragStart.current = { x, y };
  };

  const finishDrag = (x: number, y: number) => {
    const start = dragStart.current;
    dragStart.current = null;
    setDragOffset(0);
    if (!start || !owned) return;
    const delta = y - start.y;
    if (Math.abs(delta) < 22 || Math.abs(delta) <= Math.abs(x - start.x)) return;
    if ((delta > 0 && !infoHidden) || (delta < 0 && infoHidden)) {
      suppressClick.current = true;
      settleInfo(delta > 0);
    }
  };

  const moveDrag = (x: number, y: number) => {
    const start = dragStart.current;
    if (!start || !owned) return;
    const delta = y - start.y;
    if (Math.abs(delta) <= Math.abs(x - start.x)) return;
    if (infoHidden && delta < 0) setDragOffset(delta);
    else if (!infoHidden && delta > 0) setDragOffset(delta);
    else setDragOffset(0);
  };

  const cancelDrag = () => {
    dragStart.current = null;
    setDragOffset(0);
  };

  const advance = () => {
    if (!selected || timer.current !== null || !onBreakthrough(selected.id)) return;
    const unlockedMotion = stars === 2;
    setUpgrading(true);
    timer.current = window.setTimeout(() => {
      timer.current = null;
      setUpgrading(false);
      if (unlockedMotion) setShowMotionUnlock(true);
    }, window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 120 : 650);
  };

  const potential = selected?.rarity === 'SSR' ? '滿星解鎖過載核心。'
    : selected?.rarity === 'SR' ? '滿星解鎖量子爆裂強化。'
    : '滿星解鎖額外基礎數值。';

  const specialPotential = selected?.id === 'ohm' ? '極限潛能：蓄能速度大幅提升。'
    : selected?.id === 'newton' ? '極限潛能：初始最大球數 +2。'
    : selected?.id === 'einstein' ? '極限潛能：碰撞回復與防禦力額外加成。' : '';

  return (
    <div className="archive-screen">
      {!initialCharacter && <div className="archive-list-shell" inert={selected !== null}>
        <header className="archive-header">
          <h2>代理人檔案庫</h2>
          <button type="button" className="archive-close menu-control" onClick={onClose} aria-label="關閉角色檔案">✕</button>
        </header>
        <div ref={scrollRef} className="archive-scroll allow-scroll-y">
          <div className="archive-grid">
            {CHARACTERS.map(character => {
              const copies = collection[character.id] || 0;
              const rank = breakthroughs[character.id] || 0;
              return (
                <button type="button" className="archive-card" data-rarity={character.rarity} data-locked={copies === 0}
                  key={character.id} data-character-id={character.id} aria-label={character.name + (copies ? '' : '，限閱')}
                  onClick={event => { trigger.current = event.currentTarget; setSelected(character); }}>
                  <AgentPortrait character={character} loadArt={requestedPortraits.has(character.id)} loading="eager" />
                  <span className="archive-card-rarity">{character.rarity}</span>
                  <span className="archive-card-caption">
                    <strong>{character.name.split(' (')[0]}</strong>
                    {copies === 0 ? <small>限閱</small> : rank > 0 && <small aria-label={rank + ' 星'}>{'★'.repeat(rank)}</small>}
                    {copies > rank + 1 && rank < 3 && <small className="archive-breakthrough-flag">可突破</small>}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>}

      {selected && (
        <div className="archive-detail" role="region" aria-label={selected.name} inert={showMotionUnlock}
          onTouchStart={event => {
            if (event.touches.length !== 1) { cancelDrag(); return; }
            startDrag(event.touches[0].clientX, event.touches[0].clientY);
          }}
          onTouchMove={event => { if (event.touches.length === 1) moveDrag(event.touches[0].clientX, event.touches[0].clientY); }}
          onTouchEnd={event => { if (event.changedTouches[0]) finishDrag(event.changedTouches[0].clientX, event.changedTouches[0].clientY); }}
          onTouchCancel={cancelDrag}
          onPointerDown={event => { if (event.pointerType === 'mouse' && event.button === 0) startDrag(event.clientX, event.clientY); }}
          onPointerMove={event => { if (event.pointerType === 'mouse' && (event.buttons & 1)) moveDrag(event.clientX, event.clientY); }}
          onPointerUp={event => { if (event.pointerType === 'mouse') finishDrag(event.clientX, event.clientY); }}
          onPointerCancel={cancelDrag}
          onPointerLeave={event => { if (event.pointerType === 'mouse') cancelDrag(); }}
          onClickCapture={event => {
            if (!suppressClick.current || event.detail === 0) return;
            suppressClick.current = false;
            event.stopPropagation();
          }}
          onWheel={event => {
            if (!owned || event.ctrlKey || Math.abs(event.deltaY) < 4) return;
            if (performance.now() < wheelSettleUntil.current) return;
            if (!infoHidden && event.deltaY > 0) return;
            if (infoHidden && event.deltaY < 0) return;
            wheelSettleUntil.current = performance.now() + 400;
            settleInfo(!infoHidden);
          }}
          onKeyDown={event => {
            if (event.key === 'Escape') { event.stopPropagation(); backToList(); }
            if (owned && ((infoHidden && event.key === 'ArrowUp')
              || (!infoHidden && event.key === 'ArrowDown' && event.target === closeDetail.current))) {
              event.preventDefault();
              settleInfo(!infoHidden);
            }
          }}>
          <div key={selected.id} className="archive-detail-backdrop" aria-hidden="true">
            {owned ? <AgentPortrait character={selected} /> : <span className="archive-restricted-mark">{selected.emoji}</span>}
            {owned > 0 && stars >= 3 && !upgrading && !showMotionUnlock && <CharacterMotionVideo id={selected.id} loop />}
          </div>
          <button type="button" ref={closeDetail} className="archive-close archive-close--fixed menu-control"
            disabled={upgrading && stars >= 3}
            onClick={backToList} aria-label={initialCharacter ? '關閉角色詳情' : '返回角色列表'}>✕</button>
          <section className="archive-data" data-hidden={infoHidden} data-dragging={dragOffset !== 0} inert={infoHidden}
            style={{ '--archive-drag-offset': `${dragOffset}px` } as React.CSSProperties}
            aria-label="角色資訊與數據檔案">
            {owned > 0 && <button type="button" className="archive-portrait-hint" onClick={() => settleInfo(true)}>⌄ 下滑收起資訊</button>}
            <div className="archive-data-body">
              <header className="archive-identity-copy menu-frame" data-rarity={selected.rarity}>
                <span className="archive-rarity">{selected.rarity}</span>
                <h3>{selected.name}</h3>
                {owned ? (
                  <dl className="archive-abilities">
                    <div><dt>特性</dt><dd>{selected.dossier.trait}</dd></div>
                    <div><dt>爆裂</dt><dd>{selected.dossier.burst}</dd></div>
                    {selected.dossier.threeStars && <div><dt>三星</dt><dd>{selected.dossier.threeStars}</dd></div>}
                  </dl>
                ) : <p>權限不足。取得此代理人後可查看完整檔案。</p>}
              </header>
              <h4 className="archive-data-title">數據檔案</h4>
              {owned ? (
                <>
                  <div className="archive-sync menu-frame" data-upgrading={upgrading}>
                    <dl className="archive-metrics">
                      <div><dt>最高關卡</dt><dd>LV.{record?.highLevel || 0}</dd></div>
                      <div><dt>最高分</dt><dd>{(record?.highScore || 0).toLocaleString()}</dd></div>
                      <div><dt>攻擊係數</dt><dd>+{(1 + stars) * 20}%</dd></div>
                      <div><dt>防禦係數</dt><dd>+{(1 + stars) * 10}%</dd></div>
                    </dl>
                    <div className="archive-sync-status">
                      <span>同步點</span>
                      <span className="archive-stars" aria-label={stars + ' 星'}>{[1, 2, 3].map(rank => <i key={rank} data-lit={rank <= stars} />)}</span>
                    </div>
                    <p className="archive-potential"><strong>潛能</strong> {stars >= 3 ? '已達極限：量子潛能完全釋放。' : specialPotential + potential}</p>
                  </div>
                  {stars >= 3 && !upgrading ? <p className="archive-max">已達三星</p> : (
                    <button type="button" className="archive-action menu-raster-control menu-control menu-secondary"
                      disabled={owned < stars + 2 || upgrading} onClick={advance}>
                      {upgrading ? '突破中…' : owned >= stars + 2 ? '極限突破' : `持有不足（${owned}/${stars + 2}）`}
                    </button>
                  )}
                </>
              ) : (
                <>
                  <p className="archive-sync menu-frame">數據鎖定。取得此代理人後可查看戰績與潛能。</p>
                  <button type="button" className="archive-action menu-raster-control menu-control menu-secondary" disabled>突破未開放</button>
                </>
              )}
            </div>
          </section>
        </div>
      )}
      {selected && showMotionUnlock && (
        <div className="archive-motion-unlock allow-scroll-y" role="dialog" aria-modal="true"
          aria-labelledby="archive-motion-unlock-title" aria-describedby="archive-motion-unlock-copy"
          onKeyDown={event => {
            if (event.key === 'Escape') {
              event.stopPropagation();
              dismissMotionUnlock();
            }
          }}>
          <div className="archive-motion-unlock-panel menu-frame">
            <h3 id="archive-motion-unlock-title">潛能已達極限</h3>
            <p id="archive-motion-unlock-copy">{selected.name} 已達三星，獲得動態立繪。可在角色詳情中觀看。</p>
            <button type="button" ref={confirmMotionUnlock} onClick={dismissMotionUnlock}
              className="archive-action menu-raster-control menu-control menu-secondary">確認</button>
          </div>
        </div>
      )}
    </div>
  );
};
