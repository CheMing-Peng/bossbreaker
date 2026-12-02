
import { Player, Rarity, AbilityHooks } from './types';
import { SchrodingerSSRLogic, BohrSSRLogic, NewtonSSRLogic, HawkingSSRLogic, HeisenbergSSRLogic } from './logicCharacterAbilities';

export type SummonResult = Character & { isNew: boolean; refundDiamonds: number };

export interface Character {
  id: string;
  name: string;
  emoji: string;
  rarity: Rarity;
  description: string;
  dossier: { trait: string; burst: string; threeStars?: string };
  burstType: string;
  startingUpgrades: Record<string, number>;
  fullArt?: string;
  burstEyeAnchor?: Readonly<{ x: number; y: number }>;
  init: (p: Player, stars: number) => void;
  abilities?: AbilityHooks;
}

const ATK_PER_STAR = 2;
const DEF_PER_STAR = 0.5;

export const CHARACTERS: Character[] = [
  { 
    id: 'joule', name: '焦耳 (Joule)', emoji: '🔥', rarity: 'R', description: '能量之源。初始獲得攻擊強化。',
    dossier: {trait: '開局提高攻擊力，每次命中造成更多傷害。', burst: '進入 3 秒無敵。'},
    burstType: 'INVINC_3', startingUpgrades: {},
    fullArt: new URL('./img/joule.webp', import.meta.url).href,
    burstEyeAnchor: { x: 0.526, y: 0.259 },
    init: (p, stars) => { 
        p.attrs.attack += 2 + stars * ATK_PER_STAR; 
        p.attrs.defense += stars * DEF_PER_STAR;
        p.attrs.burstType = 'INVINC_3'; 
    } 
  },
  { 
    id: 'hertz', name: '赫茲 (Hertz)', emoji: '📡', rarity: 'R', description: '頻率大師。初始獲得防禦強化。',
    dossier: {trait: '開局提高防禦力，減少受傷時損失的生命。', burst: '進入 3 秒無敵。'},
    burstType: 'INVINC_3', startingUpgrades: {},
    fullArt: new URL('./img/hertz.webp', import.meta.url).href,
    burstEyeAnchor: { x: 0.546, y: 0.195 },
    init: (p, stars) => { 
        p.attrs.defense += 0.5 + stars * DEF_PER_STAR; 
        p.attrs.attack += stars * ATK_PER_STAR;
        p.attrs.burstType = 'INVINC_3'; 
    } 
  },
  { 
    id: 'ohm', name: '歐姆 (Ohm)', emoji: '⚡', rarity: 'R', description: '蓄能工匠。初始獲得快速蓄能。',
    dossier: {trait: '發球所需的蓄力時間較短，可以更快把球打出去。', burst: '進入 3 秒無敵。'},
    burstType: 'INVINC_3', startingUpgrades: { 'charge_speed': 1 },
    fullArt: new URL('./img/ohm.webp', import.meta.url).href,
    burstEyeAnchor: { x: 0.492, y: 0.211 },
    init: (p, stars) => { 
        p.attrs.chargeTime -= (200 + (stars === 3 ? 100 : 0)); 
        p.attrs.attack += stars * ATK_PER_STAR;
        p.attrs.defense += stars * DEF_PER_STAR;
        p.attrs.burstType = 'INVINC_3'; 
    } 
  },
  { 
    id: 'volta', name: '伏特 (Volta)', emoji: '🔋', rarity: 'R', description: '電位先驅。初始獲得冷卻縮減。',
    dossier: {trait: '球槽冷卻較短，落球後能更快補球。', burst: '進入 3 秒無敵。'},
    burstType: 'INVINC_3', startingUpgrades: { 'recharge_speed': 1 },
    fullArt: new URL('./img/volta.webp', import.meta.url).href,
    burstEyeAnchor: { x: 0.569, y: 0.215 },
    init: (p, stars) => { 
        p.attrs.rechargeTime -= (500 + (stars === 3 ? 200 : 0)); 
        p.attrs.attack += stars * ATK_PER_STAR;
        p.attrs.defense += stars * DEF_PER_STAR;
        p.attrs.burstType = 'INVINC_3'; 
    } 
  },
  { 
    id: 'doppler', name: '多普勒 (Doppler)', emoji: '🔊', rarity: 'R', description: '頻移幻影。初始獲得相位偏移。',
    dossier: {trait: '受傷後的無敵時間較長，多一點時間脫離彈幕。', burst: '進入 3 秒無敵。'},
    burstType: 'INVINC_3', startingUpgrades: { 'invinc_plus': 1 },
    fullArt: new URL('./img/doppler.webp', import.meta.url).href,
    burstEyeAnchor: { x: 0.397, y: 0.204 },
    init: (p, stars) => { 
        p.attrs.invincibilityDuration += (200 + (stars === 3 ? 100 : 0)); 
        p.attrs.attack += stars * ATK_PER_STAR;
        p.attrs.defense += stars * DEF_PER_STAR;
        p.attrs.burstType = 'INVINC_3'; 
    } 
  },
  { 
    id: 'maxwell', name: '馬克士威 (Maxwell)', emoji: '🌌', rarity: 'SR', description: '場域之王。初始反射擴張。爆裂大幅增加板寬。',
    dossier: {trait: '開局擋板較寬，容易接住偏離中心的球。', burst: '3 秒內擋板大幅加寬，並進入無敵。'},
    burstType: 'PADDLE_XL', startingUpgrades: { 'bounce_zone': 1 },
    fullArt: new URL('./img/maxwell.webp', import.meta.url).href,
    burstEyeAnchor: { x: 0.365, y: 0.152 },
    init: (p, stars) => { 
        p.attrs.paddleWidth += (20 + (stars * 10)); 
        p.attrs.attack += stars * ATK_PER_STAR;
        p.attrs.defense += stars * DEF_PER_STAR;
        p.attrs.burstType = 'PADDLE_XL'; 
    } 
  },
  { 
    id: 'heisenberg', name: '海森堡 (Heisenberg)', emoji: '⚛️', rarity: 'SR', description: '不確定性。初始核心縮小。爆裂無敵 5 秒。',
    dossier: {trait: '開局縮小受擊核心，敵彈較難打中擋板的受擊區。', burst: '進入 5 秒無敵。'},
    burstType: 'INVINC_5', startingUpgrades: { 'hitbox_down': 1 },
    fullArt: new URL('./img/heisenberg.webp', import.meta.url).href,
    burstEyeAnchor: { x: 0.589, y: 0.219 },
    init: (p, stars) => { 
        p.attrs.hitboxWidth -= (10 + (stars * 5)); 
        p.attrs.attack += stars * ATK_PER_STAR;
        p.attrs.defense += stars * DEF_PER_STAR;
        p.attrs.burstType = 'INVINC_5'; 
    } 
  },
  { 
    id: 'bohr', name: '波耳 (Bohr)', emoji: '🪐', rarity: 'SR', description: '量子軌道。初始重型球體。爆裂球體極大化。',
    dossier: {trait: '開局球體較大，更容易命中敵人。', burst: '3 秒內球體進一步放大，並進入無敵。'},
    burstType: 'BALL_XL', startingUpgrades: { 'ball_size': 1 },
    fullArt: new URL('./img/bohr.webp', import.meta.url).href,
    burstEyeAnchor: { x: 0.693, y: 0.186 },
    init: (p, stars) => { 
        p.attrs.ballSize += (3 + stars); 
        p.attrs.attack += stars * ATK_PER_STAR;
        p.attrs.defense += stars * DEF_PER_STAR;
        p.attrs.burstType = 'BALL_XL'; 
    } 
  },
  { 
    id: 'schrodinger', name: '薛丁格 (Schrödinger)', emoji: '🐈', rarity: 'SR', description: '疊加貓。初始超量提升。爆裂攻防激增。',
    dossier: {trait: '每次接球獲得的爆裂能量較少，蓄滿需要更多次接球。', burst: '3 秒內提高攻擊與防禦，並進入無敵。'},
    burstType: 'STATS_UP', startingUpgrades: { 'burst_up': 1 },
    fullArt: new URL('./img/schrodinger.webp', import.meta.url).href,
    burstEyeAnchor: { x: 0.602, y: 0.242 },
    init: (p, stars) => { 
        p.attrs.burstEfficiency += (1 + (stars === 3 ? 1 : 0)); 
        p.attrs.attack += stars * ATK_PER_STAR;
        p.attrs.defense += stars * DEF_PER_STAR;
        p.attrs.burstType = 'STATS_UP'; 
    } 
  },
  { 
    id: 'schrodinger_ssr', name: '薛丁格 (量子升級)', emoji: '🌀', rarity: 'SSR', description: '接球產生糾纏對。平時命中敵人立即坍縮，優先保留命中球。爆裂期間暫停坍縮，結束時按球槽上限留球。存留球恢復普通型態，三星時湮滅球會引爆。',
    dossier: {trait: '接球會產生糾纏球。平時糾纏球命中敵人時坍縮，優先留下命中的球。', burst: '5 秒內無敵，糾纏球暫停坍縮。結束時依球槽上限留下普通球。', threeStars: '三星時，爆裂結束後被湮滅的糾纏球會引爆。'},
    burstType: 'QUANTUM_OVERLOAD', startingUpgrades: {},
    fullArt: new URL('./img/schrodinger_ssr.webp', import.meta.url).href,
    burstEyeAnchor: { x: 0.427, y: 0.282 },
    abilities: SchrodingerSSRLogic,
    init: (p, stars) => { 
        p.attrs.attack = Math.floor(p.attrs.attack * 0.8);
        p.attrs.entangledLevel = (stars === 3 ? 2 : 1); 
        p.attrs.attack += stars * ATK_PER_STAR * 1.2; 
        p.attrs.defense += stars * DEF_PER_STAR;
        p.attrs.burstType = 'QUANTUM_OVERLOAD'; 
    } 
  },
  { 
    id: 'bohr_ssr', name: '波耳 (量子升級)', emoji: '🪐', rarity: 'SSR', description: '量子躍遷。初始重型球體。爆裂引發連鎖坍縮與連擊爆炸。',
    dossier: {trait: '開局球體較大，容易維持命中。', burst: '發動時引爆場上所有球，並進入 5 秒無敵。期間接球會排定下一次爆炸，連擊越高，爆炸傷害越大。'},
    burstType: 'QUANTUM_EXPLOSION', startingUpgrades: { 'ball_size': 2 },
    fullArt: new URL('./img/bohr_ssr.webp', import.meta.url).href,
    burstEyeAnchor: { x: 0.622, y: 0.25 },
    abilities: BohrSSRLogic,
    init: (p, stars) => { 
        p.attrs.ballSize += (4 + (stars * 2)); 
        p.attrs.attack += stars * ATK_PER_STAR * 1.5;
        p.attrs.defense += stars * DEF_PER_STAR;
        p.attrs.burstType = 'QUANTUM_EXPLOSION'; 
    } 
  },
  { 
    id: 'heisenberg_ssr', name: '海森堡 (量子升級)', emoji: '⚛️', rarity: 'SSR', description: '落球有機率在中央重生。爆裂時輪流將球移到敵人不同方位，再瞄準射出。',
    dossier: {trait: '落球時有機率在場中央重生，並保留原有連擊。', burst: '5 秒內無敵，爆裂期間每次移動一顆球，從敵人不同方位瞄準射出。'},
    burstType: 'QUANTUM_BLINK', startingUpgrades: {},
    fullArt: new URL('./img/heisenberg_ssr.webp', import.meta.url).href,
    burstEyeAnchor: { x: 0.39, y: 0.324 },
    abilities: HeisenbergSSRLogic,
    init: (p, stars) => { 
        // 突破機制：不加攻防，而是增加不確定性等級
        // 0星:Lv1, 1星:Lv2, 2星:Lv3, 3星:Lv5
        p.attrs.uncertaintyLevel = 1 + (stars >= 1 ? 1 : 0) + (stars >= 2 ? 1 : 0) + (stars === 3 ? 2 : 0);
        p.attrs.burstType = 'QUANTUM_BLINK'; 
    } 
  },
  { 
    id: 'newton', name: '牛頓 (Newton)', emoji: '🍎', rarity: 'SSR', description: '萬有引力。爆裂追加兩顆普通球。落球後，場上球數低於上限時才回補。',
    dossier: {trait: '開局有額外球槽，可同時維持更多球。落球後，場上球數低於上限才會回補。', burst: '立即追加兩顆普通球，並進入 3 秒無敵。'},
    burstType: 'EXTRA_BALLS', startingUpgrades: { 'multi_ball': 1 },
    fullArt: new URL('./img/newton.webp', import.meta.url).href,
    burstEyeAnchor: { x: 0.542, y: 0.193 },
    abilities: NewtonSSRLogic,
    init: (p, stars) => { 
        p.attrs.maxBalls += (1 + (stars === 3 ? 1 : 0)); 
        p.attrs.attack += stars * ATK_PER_STAR * 1.5;
        p.attrs.defense += stars * DEF_PER_STAR;
        p.attrs.burstType = 'EXTRA_BALLS';
    } 
  },
  { 
    id: 'hawking', name: '霍金 (Hawking)', emoji: '🕳️', rarity: 'SSR', description: '黑洞視界。初始具備引力。爆裂全場引力。',
    dossier: {trait: '球靠近擋板時會被引力拉向玩家，較容易接住。', burst: '3 秒內無敵。球受到更大範圍的引力，會轉向鄰近敵人。'},
    burstType: 'BLACK_HOLE', startingUpgrades: {},
    fullArt: new URL('./img/hawking.webp', import.meta.url).href,
    burstEyeAnchor: { x: 0.377, y: 0.228 },
    abilities: HawkingSSRLogic,
    init: (p, stars) => { 
        p.attrs.gravityRange = (100 + stars * 30); 
        p.attrs.gravityStrength = (0.3 + stars * 0.1); 
        p.attrs.attack += stars * ATK_PER_STAR;
        p.attrs.defense += stars * DEF_PER_STAR;
        p.attrs.burstType = 'BLACK_HOLE'; 
    } 
  },
  { 
    id: 'einstein', name: '愛因斯坦 (Einstein)', emoji: '🧠', rarity: 'SSR', description: '相對時空。反彈回血。爆裂反彈敵方子彈。',
    dossier: {trait: '用擋板接球時回復生命。', burst: '5 秒內無敵，擋板碰到敵彈時會將它反射。'},
    burstType: 'TIME_RELATIVITY', startingUpgrades: {},
    fullArt: new URL('./img/einstein.webp', import.meta.url).href,
    burstEyeAnchor: { x: 0.526, y: 0.258 },
    init: (p, stars) => { 
        p.attrs.collisionHeal = (0.4 + stars * 0.2); 
        p.attrs.attack += stars * ATK_PER_STAR;
        p.attrs.defense += (stars * DEF_PER_STAR + (stars === 3 ? 1 : 0));
        p.attrs.burstType = 'TIME_RELATIVITY'; 
    } 
  },
];
