
import { PowerUp } from './types';

export const ALL_POWERUPS: PowerUp[] = [
  // 普通稀有度 (無上限)
  { id: 'atk_up', rarity: 'COMMON', name: '攻擊強化', description: '增加對 Boss 造成的傷害', effect: (p) => { p.attrs.attack += 2; } },
  { id: 'def_up', rarity: 'COMMON', name: '防禦強化', description: '減少受到的傷害', effect: (p) => { p.attrs.defense += 0.5; } },

  // 中等稀有度 (上限 5)
  { id: 'charge_speed', rarity: 'UNCOMMON', name: '快速蓄能', description: '縮短發球蓄力所需時間', maxSelection: 5, effect: (p) => { p.attrs.chargeTime = Math.max(0, p.attrs.chargeTime - 200); } },
  { id: 'recharge_speed', rarity: 'UNCOMMON', name: '冷卻縮減', description: '縮短球損毀後的重生冷卻時間', maxSelection: 5, effect: (p) => { p.attrs.rechargeTime = Math.max(500, p.attrs.rechargeTime - 500); } },
  { id: 'invinc_plus', rarity: 'UNCOMMON', name: '相位偏移', description: '受傷後的無敵時間增加 0.2 秒', maxSelection: 5, effect: (p) => { p.attrs.invincibilityDuration += 200; } },

  // 高等稀有度 (上限 5)
  { id: 'bounce_zone', rarity: 'RARE', name: '反射擴張', description: '擊球範圍增加 30px', maxSelection: 5, effect: (p) => { p.attrs.paddleWidth += 30; } },
  { id: 'hitbox_down', rarity: 'RARE', name: '核心縮小', description: '減少被彈幕擊中的受傷範圍 10px', maxSelection: 5, effect: (p) => { p.attrs.hitboxWidth = Math.max(10, p.attrs.hitboxWidth - 10); } },
  { id: 'ball_size', rarity: 'RARE', name: '重型球體', description: '增加球的體積與判定 2px', maxSelection: 5, effect: (p) => { p.attrs.ballSize += 2; } },
  { id: 'burst_up', rarity: 'RARE', name: '超量提升', description: '減少 Burst 充滿所需的反彈次數', maxSelection: 5, effect: (p) => { p.attrs.burstEfficiency += 1; } },
  { id: 'heal', rarity: 'RARE', name: '緊急修復', description: '恢復所有生命值', effect: (p) => { p.hp = p.maxHp; } },

  // 超高等稀有度 (上限 2)
  { id: 'multi_ball', rarity: 'ULTRA', name: '並行運算', description: '增加同時在場的最大球數', maxSelection: 2, effect: (p) => { p.attrs.maxBalls += 1; } },
];
