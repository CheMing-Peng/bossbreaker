
import { getBossShellBounds, getBossShellVertices } from './battleBossShell';
import { Entity, Boss, BossShape, Vector2D } from './types';
import { BOSS_HP_BASE, BOSS_HP_STEP, LOOP_HP_SCALING, LOOP_SPEED_SCALING } from './constants';

export const getMinionQuota = (level: number): number => {
  const isMixed = level % 10 === 0;
  if (isMixed) {
    return 6 + 3 * (Math.floor(level / 10) - 1);
  } else {
    return 3 + Math.floor((level - 1) / 3);
  }
};

export const createSingleMinion = (level: number, canvasWidth: number, index: number): Entity => {
  const loopIdx = (level - 1) % 10;
  const isMixed = loopIdx === 9;
  
  let mType: 'SQUARE' | 'TRIANGLE' | 'CIRCLE' = 'SQUARE';
  if (isMixed) {
    const types: ('SQUARE' | 'TRIANGLE' | 'CIRCLE')[] = ['SQUARE', 'TRIANGLE', 'CIRCLE'];
    mType = types[index % 3];
  } else {
    if ([1, 4, 7].includes(loopIdx)) mType = 'TRIANGLE';
    else if ([2, 5, 8].includes(loopIdx)) mType = 'CIRCLE';
  }

  const hpFactor = level > 10 ? 1 + (level - 10) * LOOP_HP_SCALING : 1;
  const speedFactor = level > 10 ? 1 + (level - 10) * LOOP_SPEED_SCALING : 1;
  const startX = Math.random() * (canvasWidth - 60) + 30;

  return {
    pos: { x: startX, y: -50 },
    vel: { x: (Math.random() - 0.5) * 4 * speedFactor, y: 1.5 * speedFactor },
    hp: 1 * hpFactor,
    maxHp: 1 * hpFactor,
    radius: 18,
    type: 'minion',
    monsterType: mType,
    targetPos: { x: startX, y: 50 + Math.random() * 100 },
    aiState: mType === 'TRIANGLE' ? 1000 + Math.random() * 2000 : 0,
    phaseOffset: index * 0.6, 
    lastShootTime: 1500 + Math.random() * 2500
  };
};

export const createBoss = (level: number, canvasWidth: number): Boss => {
  const loopIdx = (level - 1) % 10;
  let shape = BossShape.RECTANGLE;
  
  if (loopIdx === 9) shape = BossShape.PENTAGON; 
  else if ([1, 4, 7].includes(loopIdx)) shape = BossShape.TRIANGLE;
  else if ([2, 5, 8].includes(loopIdx)) shape = BossShape.CIRCLE;

  const hpFactor = level > 10 ? 1 + (level - 10) * LOOP_HP_SCALING : 1;
  const speedFactor = level > 10 ? 1 + (level - 10) * LOOP_SPEED_SCALING : 1;

  // 根據關卡階梯式調整王的速度
  let speedMultiplier = 0;
  if (level >= 17) speedMultiplier = 1.0;
  else if (level >= 14) speedMultiplier = 0.8;
  else if (level >= 11) speedMultiplier = 0.6;
  else if (level >= 7) speedMultiplier = 0.4;
  else if (level >= 4) speedMultiplier = 0.2;
  else speedMultiplier = 0;

  // 將原本的 6.0 降到 4.8 (0.8 倍)
  const baseBossSpeed = 4.8;

  return {
    pos: { x: canvasWidth / 2, y: -200 },
    vel: { x: (level === 1 ? 0 : baseBossSpeed * speedMultiplier) * speedFactor, y: 0.8 * speedFactor },
    width: 140,
    height: 70,
    radius: 80, // 體型固定
    hp: (BOSS_HP_BASE + level * BOSS_HP_STEP) * hpFactor,
    maxHp: (BOSS_HP_BASE + level * BOSS_HP_STEP) * hpFactor,
    shape,
    lastShootTime: 0,
    type: 'boss',
    phaseOffset: 0,
    weakPoint: {
      relPos: { x: 0, y: 0 },
      radius: 28
    },
    burstFireCount: 0,
    lastBurstFireTime: 0
  };
};

export const createBossGuard = (boss: Boss, index: number, canvasWidth: number): Entity => {
  let mType: 'SQUARE' | 'TRIANGLE' | 'CIRCLE' = 'SQUARE';

  if (boss.shape === BossShape.PENTAGON) {
    const types: ('SQUARE' | 'TRIANGLE' | 'CIRCLE')[] = ['SQUARE', 'TRIANGLE', 'CIRCLE'];
    mType = types[index % 3];
  } else if (boss.shape === BossShape.RECTANGLE) {
    mType = 'SQUARE';
  } else if (boss.shape === BossShape.TRIANGLE) {
    mType = 'TRIANGLE';
  } else if (boss.shape === BossShape.CIRCLE) {
    mType = 'CIRCLE';
  }
  
  return {
    pos: { x: boss.pos.x, y: boss.pos.y },
    vel: { x: 0, y: 0 },
    hp: boss.maxHp * 0.1, 
    maxHp: boss.maxHp * 0.1,
    radius: 22,
    type: 'minion',
    monsterType: mType,
    isTemporary: true, 
    targetPos: { x: boss.pos.x, y: boss.pos.y + 100 },
    aiState: mType === 'TRIANGLE' ? 2000 : index, 
    phaseOffset: index * 0.8,
    lastShootTime: 1500 + Math.random() * 2000
  };
};

export const updateBossWeakPoint = (boss: Boss, time: number) => {
  const angle = time * 0.002;
  const position = boss.weakPoint.relPos;
  if (boss.shape === BossShape.CIRCLE) {
    const radius = getBossShellBounds(boss).width / 2;
    position.x = Math.cos(angle) * radius;
    position.y = Math.sin(angle) * radius;
    return;
  }

  const vertices = getBossShellVertices(boss);
  const lengths = vertices.map((point, index) => {
    const next = vertices[(index + 1) % vertices.length];
    return Math.hypot(next.x - point.x, next.y - point.y);
  });
  const perimeter = lengths.reduce((total, length) => total + length, 0);
  const turns = angle / (Math.PI * 2);
  let distance = (turns - Math.floor(turns)) * perimeter;
  let edge = 0;
  while (edge < lengths.length - 1 && distance >= lengths[edge]) {
    distance -= lengths[edge++];
  }
  const from = vertices[edge];
  const to = vertices[(edge + 1) % vertices.length];
  const progress = distance / lengths[edge];
  position.x = from.x + (to.x - from.x) * progress;
  position.y = from.y + (to.y - from.y) * progress;
};
