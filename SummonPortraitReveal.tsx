import { LoadingImage } from './LoadingImage';
import type { CSSProperties, FC } from 'react';
import type { Character } from './registryCharacters';
import rankR from './img/summon-badge-r.webp';
import rankSR from './img/summon-badge-sr.webp';
import rankSSR from './img/summon-badge-ssr.webp';
import newBadge from './img/summon-badge-new.webp';
import quoteFloorRing from './img/summon-quote-floor-ring.webp';

const rarityBadges = { R: rankR, SR: rankSR, SSR: rankSSR };

const quotes: Readonly<Partial<Record<string, string>>> = {
  schrodinger_ssr: '生命以負熵為食。',
  bohr_ssr: '觀測原子，\n必然與它交互作用。',
  heisenberg_ssr: '位置越精確，\n動量越不確定。',
  newton: '若我看得更遠，\n是因為站在巨人的肩膀上。',
  hawking: '記得抬頭仰望星空。',
  einstein: '我深信，上帝不擲骰子。',
};

export const SUMMON_QUOTE_FLASH_MS = 330;
export const SUMMON_QUOTE_READ_MS = 1000;
export const summonScanDuration = { R: 220, SR: 300, SSR: 420 };

export function summonQuote(character: Character) {
  return character.rarity === 'SSR' ? quotes[character.id] : undefined;
}

export function SummonPortraitArt({ character, onReady, immediate }: { character: Character; onReady?: () => void; immediate?: boolean }) {
  return (
    <span className="summon-portrait-scene" data-rarity={character.rarity} data-immediate={immediate || undefined} aria-hidden="true">
      <span className="summon-reveal-art" onAnimationEnd={onReady ? event => {
        if (event.target === event.currentTarget && event.animationName === 'summon-portrait-unmask') onReady();
      } : undefined}>
        <span>{character.emoji}</span>
        {character.fullArt && <LoadingImage src={character.fullArt} alt="" />}
      </span>
      <span className="summon-reveal-scan" />
      <span className="summon-reveal-aura" />
    </span>
  );
}

const quoteSparks = Array.from({ length: 68 }, (_, index) => {
  const angle = index * 2.39996;
  const distance = 85 + (index * 47) % 155;
  return {
    '--spark-x': Math.cos(angle) * distance + 'px',
    '--spark-y': Math.sin(angle) * distance * 1.32 + 'px',
    '--spark-angle': angle + 'rad',
    '--spark-delay': (index % 8) * 18 + 'ms',
    '--spark-length': 5 + (index * 7) % 17 + 'px',
  } as CSSProperties;
});

export function SummonSkipButton({ onSkip, floating }: { onSkip: () => void; floating?: boolean }) {
  return (
    <button type="button" className="summon-reveal-skip" data-floating={floating || undefined}
      aria-label="跳過揭曉" onPointerDown={event => event.stopPropagation()}
      onClick={event => { event.stopPropagation(); onSkip(); }}>跳過</button>
  );
}

export function SummonCardBadge({ refundDiamonds }: { refundDiamonds?: number }) {
  return refundDiamonds
    ? <span className="summon-card-badge summon-card-badge--refund">轉換 +{refundDiamonds} 鑽</span>
    : <span className="summon-card-badge summon-card-badge--new" role="img" aria-label="首次獲得">
        <LoadingImage src={newBadge} alt="" />
        <span aria-hidden="true">NEW</span>
      </span>;
}

export function SummonRarityBadge({ rarity }: { rarity: Character['rarity'] }) {
  return <span className="summon-portrait-rank" role="img" aria-label={rarity}>
    <LoadingImage src={rarityBadges[rarity]} alt="" />
    <span aria-hidden="true">{rarity}</span>
  </span>;
}

export const SummonQuoteScreen: FC<{ quote: string; onSkip?: () => void }> = ({ quote, onSkip }) => {
  return (
    <div className="summon-quote-screen" style={{ '--quote-intro': SUMMON_QUOTE_FLASH_MS + 'ms' } as CSSProperties}>
      <div className="summon-quote-orbits" aria-hidden="true">
        <span />
        <span />
        <span />
      </div>
      <img className="summon-quote-floor-ring" src={quoteFloorRing} alt="" />
      <div className="summon-quote-burst" aria-hidden="true">
        <span className="summon-quote-flash" />
        <span className="summon-quote-ring" />
        <span className="summon-quote-ring" />
        <span className="summon-quote-ring" />
        <span className="summon-quote-ring" />
        {quoteSparks.map((style, index) => <span key={index} className="summon-quote-spark" style={style} />)}
      </div>
      <p className="summon-quote-text" role="status">{quote}</p>
      {onSkip && <SummonSkipButton onSkip={onSkip} floating />}
    </div>
  );
};
