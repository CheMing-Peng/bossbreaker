import { MutableRefObject } from 'react';
import { LevelPhase, Entity, Boss, Player, BossShape, Vector2D } from './types';
import * as Monsters from './engineMonsters';

export const spawnSingleMinion = (
  level: number,
  canvasWidth: number,
  spawnedCountRef: MutableRefObject<number>,
  minionsRef: MutableRefObject<Entity[]>,
  lastSpawnTimeRef: MutableRefObject<number>,
  time: number
) => {
  const newMinion = Monsters.createSingleMinion(level, canvasWidth, spawnedCountRef.current);
  minionsRef.current.push(newMinion);
  spawnedCountRef.current++;
  lastSpawnTimeRef.current = time;
};

export const initLevel = (
  level: number,
  canvasWidth: number,
  canvasHeight: number,
  playerRef: MutableRefObject<Player>,
  bossRef: MutableRefObject<Boss | null>,
  minionsRef: MutableRefObject<Entity[]>,
  bulletsRef: MutableRefObject<Entity[]>,
  ballsRef: MutableRefObject<Entity[]>,
  phaseRef: MutableRefObject<LevelPhase>,
  spawnedCountRef: MutableRefObject<number>,
  lastSpawnTimeRef: MutableRefObject<number>,
  totalQuotaRef: MutableRefObject<number>,
  pendingExplosionsRef: MutableRefObject<any[]>,
  tools: {
    resetEntityManager: () => void,
    restoreAttrs: () => void
  }
) => {
  tools.restoreAttrs();
  tools.resetEntityManager();
  playerRef.current.pos = { x: canvasWidth / 2, y: canvasHeight - 120 };
  playerRef.current.ballCooldowns = []; 
  playerRef.current.chargeLevel = 0; 
  playerRef.current.invincibilityTimer = 0; 
  playerRef.current.healFlashTimer = 0;
  totalQuotaRef.current = Monsters.getMinionQuota(level);
  bossRef.current = Monsters.createBoss(level, canvasWidth);
};

export const updateLevelFlow = (
  level: number,
  time: number,
  deltaTime: number,
  canvasWidth: number,
  playerRef: MutableRefObject<Player>,
  minionsRef: MutableRefObject<Entity[]>,
  bulletsRef: MutableRefObject<Entity[]>,
  bossRef: MutableRefObject<Boss | null>,
  phaseRef: MutableRefObject<LevelPhase>,
  phaseTimerRef: MutableRefObject<number>,
  isBossDefeatedRef: MutableRefObject<boolean>,
  spawnedCountRef: MutableRefObject<number>,
  totalQuotaRef: MutableRefObject<number>,
  lastSpawnTimeRef: MutableRefObject<number>,
  screenShake: MutableRefObject<number>,
  freqMultiplier: number,
  isTutorial: boolean,
  tools: {
    spawnMinion: () => void,
    onTutorialAction: (a: string) => void
  },
  defeated = false
) => {
  const now = time;
  const minions = minionsRef.current;
  const p = playerRef.current;
  const bullets = bulletsRef.current;
  const boss = bossRef.current;

  const remainingMinionsTotal = spawnedCountRef.current < totalQuotaRef.current;
  const minionsOnScreen = minions.filter(m => m && !m.isTemporary).length;
  const waveFinished = minionsOnScreen === 0 && !remainingMinionsTotal;

  if (phaseRef.current === LevelPhase.MINIONS && !isTutorial && !defeated) {
    if (minionsOnScreen < 9 && remainingMinionsTotal && now - lastSpawnTimeRef.current > 500) {
      tools.spawnMinion();
    }
    if (waveFinished) { 
      phaseRef.current = LevelPhase.BOSS_INCOMING; 
      phaseTimerRef.current = 100; 
      if (boss && level >= 21) { 
        for(let i=0; i<3; i++) minions.push(Monsters.createBossGuard(boss, i, canvasWidth)); 
      } 
    }
  } else if (!defeated && phaseRef.current === LevelPhase.BOSS_INCOMING) {
    if (--phaseTimerRef.current <= 0) phaseRef.current = LevelPhase.BOSS;
  }

  // 小怪 AI 更新
  minions.forEach(m => {
    if (!m) return;
    if (!m.isTemporary) {
      if (m.monsterType === 'SQUARE') { m.pos.x += m.vel.x; if (time % 3000 < 20) m.targetPos!.y = 50 + Math.random() * 150; m.pos.y += (m.targetPos!.y - m.pos.y) * 0.02; if (m.pos.x < 30) { m.vel.x = Math.abs(m.vel.x); m.pos.x = 30; } if (m.pos.x > canvasWidth - 30) { m.vel.x = -Math.abs(m.vel.x); m.pos.x = canvasWidth - 30; } }
      else if (m.monsterType === 'TRIANGLE') { m.aiState! -= deltaTime; if (m.aiState! <= 0) { m.targetPos = { x: 50 + Math.random() * (canvasWidth - 100), y: 50 + Math.random() * 250 }; m.aiState = 1500 + Math.random() * 1500; } m.pos.x += (m.targetPos!.x - m.pos.x) * 0.08; m.pos.y += (m.targetPos!.y - m.pos.y) * 0.08; }
      else if (m.monsterType === 'CIRCLE') { m.pos.x += m.vel.x; m.pos.y = 100 + Math.sin(time * 0.002 + m.phaseOffset!) * 50; if (m.pos.x < 30) { m.vel.x = Math.abs(m.vel.x); m.pos.x = 30; } if (m.pos.x > canvasWidth - 30) { m.vel.x = -Math.abs(m.vel.x); m.pos.x = canvasWidth - 30; } }
    }
    // 射擊邏輯
    if (m.lastShootTime! > 0) m.lastShootTime! -= deltaTime * freqMultiplier;
    else { 
      m.lastShootTime = 1500 + Math.random() * 4500; 
      if (m.monsterType === 'SQUARE') bullets.push({ pos: { ...m.pos }, vel: { x: 0, y: 3 }, radius: 5 }); 
      else if (m.monsterType === 'TRIANGLE') { 
        const angle = Math.atan2(p.pos.y - m.pos.y, p.pos.x - m.pos.x); 
        bullets.push({ pos: { ...m.pos }, vel: { x: Math.cos(angle)*4.5, y: Math.sin(angle)*4.5 }, radius: 5 }); 
      } else if (m.monsterType === 'CIRCLE') { 
        for(let i=0; i<3; i++) { 
          const angle = Math.random() * Math.PI * 2; 
          bullets.push({ pos: { ...m.pos }, vel: { x: Math.cos(angle)*2.5, y: Math.sin(angle)*2.5 }, radius: 4 }); 
        } 
      } 
    }
  });

  // Boss AI 更新
  if ((phaseRef.current === LevelPhase.BOSS || (defeated && phaseRef.current === LevelPhase.BOSS_INCOMING)) && boss && !isBossDefeatedRef.current) {
    const b = boss; b.pos.x += b.vel.x; b.pos.y += b.vel.y; b.pos.y += Math.sin(time * 0.002) * 0.7;
    if (b.pos.y > 180 && b.vel.y > 0) { b.pos.y = 180; b.vel.y = 0; if (isTutorial) screenShake.current = 30; } 
    if (b.pos.y < 0 && !isTutorial) { b.vel.y = Math.abs(b.vel.y); b.pos.y = 0; }
    if (b.pos.x < 120) { b.vel.x = Math.abs(b.vel.x); b.pos.x = 120; } if (b.pos.x > canvasWidth - 120) { b.vel.x = -Math.abs(b.vel.x); b.pos.x = canvasWidth - 120; }
    Monsters.updateBossWeakPoint(b, time);
    const baseInterval = Math.max(800, 2600 - (level % 10) * 180); const speed = Math.min(3.5 + level * 0.45, 8.0);
    
    if (isTutorial && b.hp > 1000) { if (time - b.lastShootTime > 300) { b.lastShootTime = time; const angle = Math.atan2(p.pos.y - b.pos.y, p.pos.x - b.pos.x); bullets.push({ pos: { ...b.pos }, vel: { x: Math.cos(angle)*7, y: Math.sin(angle)*7 }, radius: 6 }); } }
    else if (b.shape === BossShape.TRIANGLE) { const burstInterval = baseInterval * 3.0; if (time - b.lastShootTime > burstInterval / freqMultiplier) { b.lastShootTime = time; b.burstFireCount = 3; b.lastBurstFireTime = 0; } if (b.burstFireCount! > 0 && time - b.lastBurstFireTime! > 120) { const angle = Math.atan2(p.pos.y - b.pos.y, p.pos.x - b.pos.x); bullets.push({ pos: { ...b.pos }, vel: { x: Math.cos(angle)*speed*1.2, y: Math.sin(angle)*speed*1.2 }, radius: 6 }); b.burstFireCount!--; b.lastBurstFireTime = time; screenShake.current = Math.max(screenShake.current, 5); } }
    else if (b.shape === BossShape.CIRCLE) { const circleInterval = baseInterval * 2.0; if (time - b.lastShootTime > circleInterval / freqMultiplier) { b.lastShootTime = time; for(let i=0; i<8; i++) { const ang = (i/8) * Math.PI * 2 + time * 0.001; bullets.push({ pos: { ...b.pos }, vel: { x: Math.cos(ang)*speed*0.7, y: Math.sin(ang)*speed*0.7 }, radius: 6 }); } } }
    else { 
      if (time - b.lastShootTime > baseInterval / freqMultiplier) { b.lastShootTime = time; const isLevel10 = (level % 10 === 0); if (isLevel10) { const pattern = Math.floor(time / 5000) % 3; if (pattern === 0) { bullets.push({ pos: { ...b.pos }, vel: { x: 0, y: speed }, radius: 6 }); } else if (pattern === 1) { b.burstFireCount = 3; b.lastBurstFireTime = 0; } else { for(let i=0; i<8; i++) { const ang = (i/8) * Math.PI * 2 + time * 0.001; bullets.push({ pos: { ...b.pos }, vel: { x: Math.cos(ang)*speed*0.7, y: Math.sin(ang)*speed*0.7 }, radius: 6 }); } } } else if (b.shape === BossShape.RECTANGLE) bullets.push({ pos: { ...b.pos }, vel: { x: 0, y: speed }, radius: 6 }); } 
      if (b.shape === BossShape.PENTAGON && b.burstFireCount! > 0 && time - b.lastBurstFireTime! > 120) { const angle = Math.atan2(p.pos.y - b.pos.y, p.pos.x - b.pos.x); bullets.push({ pos: { ...b.pos }, vel: { x: Math.cos(angle)*speed*1.2, y: Math.sin(angle)*speed*1.2 }, radius: 6 }); b.burstFireCount!--; b.lastBurstFireTime = time; } 
    }
    
    // Boss 隨從更新 (臨時怪物)
    minions.forEach(m => { if (m && m.isTemporary) { if (m.monsterType === 'SQUARE') { m.targetPos!.y = b.pos.y + 110; m.targetPos!.x = b.pos.x + Math.sin(time * 0.002 + m.phaseOffset!) * 140; m.pos.x += (m.targetPos!.x - m.pos.x) * 0.1; m.pos.y += (m.targetPos!.y - m.pos.y) * 0.1; } else if (m.monsterType === 'CIRCLE') { const angle = time * 0.002 + m.phaseOffset!; m.pos.x = b.pos.x + Math.cos(angle) * 130; m.pos.y = b.pos.y + Math.sin(angle) * 130; } else if (m.monsterType === 'TRIANGLE') { m.aiState! -= deltaTime; if (m.aiState! <= 0) { m.targetPos = { x: 50 + Math.random() * (canvasWidth - 100), y: 50 + Math.random() * 400 }; m.aiState = 1000 + Math.random() * 1000; } m.pos.x += (m.targetPos!.x - m.pos.x) * 0.07; m.pos.y += (m.targetPos!.y - m.pos.y) * 0.07; } if (m.lastShootTime! > 0) m.lastShootTime! -= deltaTime * freqMultiplier; else { m.lastShootTime = 2500; const ang = Math.atan2(p.pos.y - m.pos.y, p.pos.x - m.pos.x); bullets.push({ pos: { ...m.pos }, vel: { x: Math.cos(ang)*4, y: Math.sin(ang)*4 }, radius: 5 }); } } });
  }
};
