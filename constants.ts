export const INITIAL_ATTRS = {
  attack: 5,
  defense: 1,
  paddleWidth: 80,
  hitboxWidth: 80,
  ballSize: 6,
  ballSpeed: 8,
  maxBalls: 1,
  invincibilityDuration: 500,
  chargeTime: 1000,
  rechargeTime: 3000,
  gravityRange: 0,
  gravityStrength: 0,
  entangledLevel: 0,
  uncertaintyLevel: 0
};

export const GRAVITY_MAX_SPEED_RATIO = 1.2;
export const BURST_ENERGY_REWARD = 10;
export const BOSS_HP_BASE = 150;
export const BOSS_HP_STEP = 80;

export const LEVEL_FREQUENCY_SCALING = 0.01;
export const LOOP_HP_SCALING = 0.15;
export const LOOP_SPEED_SCALING = 0.05;

// 抽卡與鑽石常數
export const DIAMOND_PER_SCORE = 20; // 改為每 20 分獲得 1 鑽
export const SUMMON_COST_SINGLE = 100;
export const SUMMON_COST_TEN = 1000;
export const DUPLICATE_REFUND_DIAMONDS = 20;
export const MAX_BREAKTHROUGH_CARDS = 4;
