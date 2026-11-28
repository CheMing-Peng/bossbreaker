
import { MutableRefObject } from 'react';
import { Vector2D, Player, Entity, LevelPhase, Boss, BossShape, Effect, EmitAbilityPulse } from './types';
import * as Physics from './enginePhysics';
import { Character } from './registryCharacters';
import { BURST_ENERGY_REWARD } from './constants';
import { emitCrystalEffect } from './battleCrystalEffects';

const addContactSparks = (effects: Effect[], x: number, y: number, nx: number, ny: number, color: string) => {
  for (const side of [-1, 0, 1]) {
    effects.push({
      pos: { x, y },
      vel: { x: nx * 1.15 - ny * side * 1.1, y: ny * 1.15 + nx * side * 1.1 },
      color, size: side === 0 ? 3.8 : 2.8, life: 0.66, isContactSpark: true,
    });
  }
};

export const checkBallCollisions = (
  ballsRef: MutableRefObject<Entity[]>,
  playerRef: MutableRefObject<Player>,
  minionsRef: MutableRefObject<Entity[]>,
  bossRef: MutableRefObject<Boss | null>,
  phaseRef: MutableRefObject<LevelPhase>,
  isBossDefeatedRef: MutableRefObject<boolean>,
  effectsRef: MutableRefObject<Effect[]>,
  pendingExplosionsRef: MutableRefObject<any[]>,
  screenShake: MutableRefObject<number>,
  character: Character,
  isBurstActive: boolean,
  canvasWidth: number,
  canvasHeight: number,
  deltaTime: number,
  now: number,
  isTutorial: boolean,
  tools: {
    createAnnihilation: (x: number, y: number) => void,
    performExplosion: (pos: Vector2D, combo: number, mult: number) => void,
    updateScore: (s: number) => void,
    onBossDefeat: () => void,
    emitPulse: EmitAbilityPulse,
    onTutorialAction: (action: string) => void
  }
) => {
  const p = playerRef.current;
  const balls = ballsRef.current;
  const minions = minionsRef.current;
  const boss = bossRef.current;
  const collapseOnTargetHit = (hit: Entity) => {
    if (isBurstActive || character.id !== 'schrodinger_ssr') return false;
    if (balls.length <= p.attrs.maxBalls && !balls.some(ball => ball?.isEntangled || ball?.isTemporary || ball?.pairId)) {
      return false;
    }
    const others = balls.filter(ball => ball && ball !== hit);
    const survivors = new Set([
      hit,
      ...others.filter(ball => !ball.isTemporary)
        .concat(others.filter(ball => ball.isTemporary))
        .slice(0, Math.max(0, p.attrs.maxBalls - 1)),
    ]);
    const removed: Entity[] = [];
    for (let index = balls.length - 1; index >= 0; index--) {
      const ball = balls[index];
      if (!ball) continue;
      if (survivors.has(ball)) {
        ball.isEntangled = false;
        ball.isTemporary = false;
        ball.pairId = undefined;
      } else {
        removed.push(ball);
        balls.splice(index, 1);
      }
    }
    for (const ball of removed) {
      tools.createAnnihilation(ball.pos.x, ball.pos.y);
      if (p.attrs.entangledLevel >= 2) tools.performExplosion(ball.pos, 0, 0.8);
    }
    return true;
  };
  
  // 用於處理薛丁格同時碰撞與湮滅決策的追蹤
  const ballsToAnnihilate = new Set<Entity>();
  const entangledHitMap = new Map<string, Entity[]>(); // pairId -> 這一影格撞到東西的球 (僅限碰撞發生前的 ID)

  for (let bIdx = balls.length - 1; bIdx >= 0; bIdx--) {
    const ball = balls[bIdx];
    if (!ball) continue;

    // 保存碰撞發生前的 PairId，這是判斷「誰該坍縮」的關鍵
    const originalPairId = ball.pairId;

    if (ball.gravityCooldown && ball.gravityCooldown > 0) ball.gravityCooldown -= deltaTime;
    
    if (!character.abilities?.onUpdate) {
      Physics.applyGravity(ball, p.pos, p.attrs.gravityRange, p.attrs.gravityStrength, p.attrs.ballSpeed);
    }

    ball.pos.x += ball.vel.x; ball.pos.y += ball.vel.y;
    const wallX = ball.pos.x;
    const wallY = ball.pos.y;
    Physics.handleWallCollision(ball, canvasWidth);
    if (wallX !== ball.pos.x) {
      const left = wallX < ball.pos.x;
      addContactSparks(effectsRef.current, left ? 1 : canvasWidth - 1, ball.pos.y, left ? 1 : -1, 0, '#9edcff');
    }
    if (wallY !== ball.pos.y) {
      addContactSparks(effectsRef.current, ball.pos.x, 1, 0, 1, '#9edcff');
    }
    
    let hasHitThisFrame = false;
    let hitPaddle = false;

    // --- 檢查衡桿碰撞 ---
    if (Physics.handlePaddleCollision(ball, p)) {
      hasHitThisFrame = true;
      hitPaddle = true;
      const halfWidth = p.attrs.paddleWidth / 2;
      const contactX = Math.max(0, Math.min(canvasWidth, p.pos.x + Math.max(-halfWidth, Math.min(halfWidth, ball.pos.x - p.pos.x))));
      addContactSparks(effectsRef.current, contactX, p.pos.y - 8, 0, -1, (ball.bounceCount ?? 0) >= 5 ? '#ffdd88' : '#b5f5ff');
      const reward = Math.max(1, BURST_ENERGY_REWARD - p.attrs.burstEfficiency);
      p.burstEnergy = Math.min(100, p.burstEnergy + reward);
      
      if (character.abilities?.onPaddleCollision) {
        character.abilities.onPaddleCollision(ball, p, balls, isBurstActive, (b, c) => {
          pendingExplosionsRef.current.push({ ball: b, time: now + 1000, combo: c, lastPos: { ...b.pos } });
          effectsRef.current.push({ pos: { ...b.pos }, vel: { x: 0, y: 0 }, life: 0.5, color: '#fbbf24', size: 45, isRing: true });
        });
      }
      
      if (p.attrs.collisionHeal > 0) {
        p.hp = Math.min(p.maxHp, p.hp + p.attrs.collisionHeal * 1.5);
        effectsRef.current.push({ pos: { ...p.pos }, vel: { x: 0, y: 0 }, life: 1.0, color: '#10b981', size: 50, isRing: true });
      }
    }

    // --- 檢查小怪碰撞 ---
    if (!hasHitThisFrame) {
      for (let mIdx = minions.length - 1; mIdx >= 0; mIdx--) {
        const m = minions[mIdx];
        if (!m) continue;
        if (Math.hypot(ball.pos.x - m.pos.x, ball.pos.y - m.pos.y) < m.radius! + ball.radius!) {
            hasHitThisFrame = true;
            
            m.hp! -= p.attrs.attack * (1 + (ball.bounceCount || 0) * 0.25); 
            emitCrystalEffect(effectsRef.current, m, m.hp! <= 0 ? 'break' : 'hit', ball.pos);
            screenShake.current = Math.max(screenShake.current, m.hp! <= 0 ? 19 : 11);
            if (m.hp! <= 0) {
              minions.splice(mIdx, 1);
              tools.updateScore(m.isTemporary ? 25 : 10);
              if (isTutorial) tools.onTutorialAction('MINION_KILL');
            }
            ball.vel.y *= -1;
            // 完成坍縮後結束這一幀，淘汰球與後續接球分身從下一幀重新判定。
            if (collapseOnTargetHit(ball)) return;
            
            if (character.abilities?.onTargetCollision) {
              character.abilities.onTargetCollision(ball, m, p, balls, isBurstActive, tools.createAnnihilation, (pos, combo, mult) => tools.performExplosion(pos, combo, mult));
            }
            break; 
        }
      }
    }

    // --- 檢查 Boss 碰撞 ---
    if (!hasHitThisFrame && phaseRef.current === LevelPhase.BOSS && boss && !isBossDefeatedRef.current) {
      const b = boss;
      let hit = false; let weakHit = false; const epsilon = 1.0;
      const weakX = b.pos.x + b.weakPoint.relPos.x; const weakY = b.pos.y + b.weakPoint.relPos.y;
      if (Math.hypot(ball.pos.x - weakX, ball.pos.y - weakY) < b.weakPoint.radius + ball.radius!) weakHit = true;
      
      if (b.shape === BossShape.RECTANGLE) {
        const dx = ball.pos.x - b.pos.x; const dy = ball.pos.y - b.pos.y; const halfW = b.width!/2 + ball.radius!; const halfH = b.height!/2 + ball.radius!;
        if (Math.abs(dx) < halfW && Math.abs(dy) < halfH) {
            hit = true; const wy = halfW * dy; const hx = halfH * dx;
            if (wy > hx) { if (wy > -hx) { ball.vel.y = Math.abs(ball.vel.y) + Math.abs(b.vel.y); ball.pos.y = b.pos.y + halfH + epsilon; } else { ball.vel.x = -Math.abs(ball.vel.x) - Math.abs(b.vel.x); ball.pos.x = b.pos.x - halfW - epsilon; } }
            else { if (wy > -hx) { ball.vel.x = Math.abs(ball.vel.x) + Math.abs(b.vel.x); ball.pos.x = b.pos.x + halfW + epsilon; } else { ball.vel.y = -Math.abs(ball.vel.y) - Math.abs(b.vel.y); ball.pos.y = b.pos.y - halfH - epsilon; } }
        }
      } else if (b.shape === BossShape.CIRCLE || b.shape === BossShape.PENTAGON) {
        const rOffset = b.shape === BossShape.PENTAGON ? 15 : 0;
        const dist = Math.hypot(ball.pos.x - b.pos.x, ball.pos.y - b.pos.y); const minShield = b.radius! + ball.radius! + rOffset;
        if (dist < minShield) {
          hit = true; const angle = Math.atan2(ball.pos.y - b.pos.y, ball.pos.x - b.pos.x);
          ball.vel.x = Math.cos(angle) * p.attrs.ballSpeed; ball.vel.y = Math.sin(angle) * p.attrs.ballSpeed;
          ball.pos.x = b.pos.x + Math.cos(angle) * (minShield + epsilon); ball.pos.y = b.pos.y + Math.sin(angle) * (minShield + epsilon);
        }
      } else if (b.shape === BossShape.TRIANGLE) {
        if (Math.abs(ball.pos.x - b.pos.x) < 70 + ball.radius! && Math.abs(ball.pos.y - b.pos.y) < 60 + ball.radius!) {
            hit = true; if (ball.pos.y > b.pos.y) { ball.vel.y = Math.abs(ball.vel.y); ball.pos.y += epsilon; } else { ball.vel.y = -Math.abs(ball.vel.y); ball.pos.y -= epsilon; }
        }
      }

      if (hit || weakHit) {
        hasHitThisFrame = true;
        screenShake.current = Math.max(screenShake.current, weakHit ? 32 : 17);
        const comboMultiplier = 1 + (ball.bounceCount || 0) * 0.25; const finalDamage = p.attrs.attack * comboMultiplier * (weakHit ? 2.5 : 1);
        b.hp -= finalDamage; tools.updateScore(Math.floor((weakHit ? 100 : 20) * comboMultiplier));
        emitCrystalEffect(effectsRef.current, b, weakHit ? 'weak' : 'hit', ball.pos);
        const collapsed = collapseOnTargetHit(ball);
        if (b.hp <= 0 && !isBossDefeatedRef.current && !isTutorial) tools.onBossDefeat();
        if (collapsed) return;
        
        if (character.abilities?.onTargetCollision) {
          character.abilities.onTargetCollision(ball, b, p, balls, isBurstActive, tools.createAnnihilation, (pos, combo, mult) => tools.performExplosion(pos, combo, mult));
        }
      }
    }

    // 處理薛丁格量子糾纏邏輯：記錄碰撞
    // 關鍵在於 originalPairId。如果這顆球在碰撞前就有 ID，說明這次碰撞是「觀測」。
    // 即使在碰撞中生成的 Ability 更改了 ball.pairId（如衡桿碰撞會生成新的對），
    // 我們仍要處理 originalPairId 的坍縮。
    if (!isBurstActive && originalPairId) {
      if (hitPaddle) {
        if (!entangledHitMap.has(originalPairId)) {
          entangledHitMap.set(originalPairId, []);
        }
        entangledHitMap.get(originalPairId)!.push(ball);
      }
    }

    // --- 死亡邏輯判定 ---
    if (ball.pos.y > canvasHeight) { 
      const handledByAbility = character.abilities?.onBallDeath && 
          character.abilities.onBallDeath(ball, p, balls, tools.emitPulse, canvasWidth, canvasHeight);
      
      if (!handledByAbility) {
        const pairId = ball.pairId;
        balls.splice(bIdx, 1); 
        const canRecharge = character.id !== 'newton' ||
          balls.length + p.ballCooldowns.length < p.attrs.maxBalls;
        if (!isTutorial && !ball.isTemporary && canRecharge) {
          p.ballCooldowns.push(p.attrs.rechargeTime);
        }
        screenShake.current = Math.max(screenShake.current, 10);
        const partner = pairId && balls.find(b => b && b.pairId === pairId);
        if (partner) { partner.isEntangled = false; partner.pairId = undefined; }
      }
    }
  }

  // --- 接球後清理上一組量子對 ---
  if (!isBurstActive && entangledHitMap.size > 0) {
    entangledHitMap.forEach((hitBalls, pairId) => {
      // 找出這對糾纏球中的所有球。
      // 注意：此時 hitBalls 中的球可能已經被 Ability 更新了 pairId，
      // 但場上可能還有另一顆球仍持有 pairId。
      const allBallsStillInPair = balls.filter(b => b && b.pairId === pairId);
      
      // 如果場上已經沒有球持有這個 pairId (例如都被移除了)，則跳過
      if (allBallsStillInPair.length === 0) return;

      let loser: Entity | null = null;

      if (hitBalls.length >= 2) {
        // 同時碰撞：隨機挑選一顆湮滅 (Loser)
        // 此處隨機性體現了波函數坍縮的隨機性
        loser = Math.random() < 0.5 ? hitBalls[0] : hitBalls[1];
      } else {
        // 只有一顆球碰撞（觀測）：
        // 我們要殺死「沒撞到的那一顆」。
        // 如果 hitBalls[0] 已經換了 ID（例如撞衡桿生成新對），
        // 則尋找場上仍持有舊 pairId 的那顆球。
        loser = allBallsStillInPair.find(b => !hitBalls.includes(b)) || null;
      }

      if (loser) {
        tools.createAnnihilation(loser.pos.x, loser.pos.y);
        // 如果是糾纏高等級，湮滅處觸發爆炸
        if (p.attrs.entangledLevel >= 2) {
          tools.performExplosion(loser.pos, 0, 0.8);
        }
        ballsToAnnihilate.add(loser);
      }
    });

    // 執行湮滅移除
    if (ballsToAnnihilate.size > 0) {
      for (let i = balls.length - 1; i >= 0; i--) {
        if (ballsToAnnihilate.has(balls[i])) {
          balls.splice(i, 1);
        }
      }
      // 剩下的倖存球解除糾纏狀態 (針對這次坍縮涉及的 pairIds)
      entangledHitMap.forEach((_, pairId) => {
        balls.forEach(b => {
          if (b && b.pairId === pairId) {
            b.isEntangled = false;
            b.pairId = undefined;
          }
        });
      });
    }
  }
};

export const checkBulletCollisions = (
  bulletsRef: MutableRefObject<Entity[]>,
  playerRef: MutableRefObject<Player>,
  minionsRef: MutableRefObject<Entity[]>,
  bossRef: MutableRefObject<Boss | null>,
  phaseRef: MutableRefObject<LevelPhase>,
  isBossDefeatedRef: MutableRefObject<boolean>,
  effectsRef: MutableRefObject<Effect[]>,
  screenShake: MutableRefObject<number>,
  isBurstActive: boolean,
  canvasWidth: number,
  canvasHeight: number,
  isTutorial: boolean,
  tools: {
    createShatter: (x: number, y: number, color: string) => void,
    emitPulse: EmitAbilityPulse,
    onGameOver: () => void,
    onBossDefeat: () => void,
    onTutorialAction: (action: string) => void,
    getNearest: (pos: Vector2D) => Vector2D | null
  }
) => {
  const p = playerRef.current;
  const bullets = bulletsRef.current;
  const minions = minionsRef.current;
  const boss = bossRef.current;

  for (let idx = bullets.length - 1; idx >= 0; idx--) {
    const bul = bullets[idx];
    if (!bul) continue;

    bul.pos.x += bul.vel.x; bul.pos.y += bul.vel.y;
    const hitPaddle = Math.abs(bul.pos.x - p.pos.x) < p.attrs.paddleWidth / 2 && Math.abs(bul.pos.y - p.pos.y) < 20;
    
    if (isBurstActive && hitPaddle && !bul.isPlayerBullet) {
      if (p.attrs.burstType === 'TIME_RELATIVITY') {
        bul.isPlayerBullet = true;
        bul.vel.y = -Math.abs(bul.vel.y) * 1.5;
        bul.bounceCount = 0;
        tools.emitPulse(bul.pos, bul.vel, 'reflection', bul.radius || 5);
        continue;
      } else {
        tools.createShatter(bul.pos.x, bul.pos.y, '#fbbf24'); bullets.splice(idx, 1); continue;
      }
    }

    if (bul.isPlayerBullet) {
      const nearest = tools.getNearest(bul.pos);
      if (nearest) Physics.applyHoming(bul, nearest, 0.15, 10);
      if (phaseRef.current === LevelPhase.BOSS && boss && !isBossDefeatedRef.current) {
        if (Math.hypot(bul.pos.x - boss.pos.x, bul.pos.y - boss.pos.y) < boss.radius! + bul.radius!) {
          boss.hp -= p.attrs.attack * 0.5;
          emitCrystalEffect(effectsRef.current, boss, 'hit', bul.pos);
          screenShake.current = Math.max(screenShake.current, 14);
          bullets.splice(idx, 1);
          if (boss.hp <= 0 && !isTutorial) tools.onBossDefeat();
          continue;
        }
      }
      minions.forEach((m, mIdx) => {
        if (m && Math.hypot(bul.pos.x - m.pos.x, bul.pos.y - m.pos.y) < m.radius! + bul.radius!) {
          m.hp! -= p.attrs.attack;
          emitCrystalEffect(effectsRef.current, m, m.hp! <= 0 ? 'break' : 'hit', bul.pos);
          screenShake.current = Math.max(screenShake.current, m.hp! <= 0 ? 16 : 9);
          if (m.hp! <= 0) minions.splice(mIdx, 1);
          bullets.splice(idx, 1);
        }
      });
      if (idx >= bullets.length || bullets[idx] !== bul) continue;
      if (bul.pos.y < 0 || (bul.bounceCount || 0) >= 3) { tools.createShatter(bul.pos.x, bul.pos.y, '#fbbf24'); bullets.splice(idx, 1); continue; }
      if (bul.pos.x < 5 || bul.pos.x > canvasWidth - 5) { bul.vel.x *= -1; bul.bounceCount = (bul.bounceCount || 0) + 1; }
    } else {
      if (p.invincibilityTimer <= 0 && Math.abs(bul.pos.x - p.pos.x) < p.attrs.hitboxWidth / 2 && Math.abs(bul.pos.y - p.pos.y) < 20) {
        const dmg = Math.max(5, 12 - p.attrs.defense);
        if (isTutorial) {
          p.hp = Math.max(1, p.hp - dmg);
          if (p.hp === 1) tools.onTutorialAction('SURVIVE');
          p.invincibilityTimer = 500;
        } else {
          p.hp -= dmg; p.invincibilityTimer = p.attrs.invincibilityDuration;
          if (p.hp <= 0) {
            bullets.splice(idx, 1);
            tools.onGameOver();
            break;
          }
        }
        screenShake.current = Math.max(screenShake.current, 23); bullets.splice(idx, 1); continue;
      }
      if (bul.pos.y > canvasHeight) bullets.splice(idx, 1);
    }
  }
};
