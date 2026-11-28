
import { Entity, Player, AbilityHooks, Vector2D } from './types';
import * as Physics from './enginePhysics';

/**
 * 海森堡 (量子升級) 邏輯實作
 * 核心：球死亡時機率重生於中心。爆裂時球體不斷閃爍至敵人身邊。
 */
export const HeisenbergSSRLogic: AbilityHooks = {
  onBallDeath: (ball, player, balls, emitPulse, canvasWidth, canvasHeight) => {
    const level = player.attrs.uncertaintyLevel || 0;
    if (level <= 0) return false;

    // 機率公式：Lv1: 20%, Lv2: 35%, Lv3: 50%, Lv4: 65%, Lv5: 80%
    const chance = 0.2 + (level - 1) * 0.15;
    
    if (Math.random() < chance) {
      // 觸發重生動畫 (在原本死亡位置與中心位置同時產生特效)
      emitPulse({ x: ball.pos.x, y: canvasHeight - 20 }, ball.vel, 'warp-out', ball.radius || 8);
      
      // 重置位置至畫面中心
      ball.pos.x = canvasWidth / 2;
      ball.pos.y = canvasHeight / 2;
      
      // 隨機朝上 60 度射出 (向上為 -y)
      // 90度(正上) +- 30度 = 60~120度角
      const angleRange = (60 * Math.PI) / 180;
      const baseAngle = -Math.PI / 2; // -90 deg
      const randomAngle = baseAngle + (Math.random() - 0.5) * angleRange;
      
      ball.vel.x = Math.cos(randomAngle) * player.attrs.ballSpeed;
      ball.vel.y = Math.sin(randomAngle) * player.attrs.ballSpeed;
      
      // 保留連擊 (bounceCount 不重置)
      // 產生重生特效
      emitPulse(ball.pos, ball.vel, 'warp-in', ball.radius || 8);
      
      return true; // 告知系統球已重生，不要移除
    }
    
    return false;
  },

  onUpdate: (player, balls, isBurst, getNearestMonster, emitPulse) => {
    if (!isBurst || player.attrs.burstType !== 'QUANTUM_BLINK') return;

    // 處理爆裂閃爍計時
    if (player.blinkCooldown === undefined) player.blinkCooldown = 500;
    player.blinkCooldown -= 16.6;

    if (player.blinkCooldown <= 0) {
      player.blinkCooldown = 500;
      
      balls.forEach(ball => {
        const enemyPos = getNearestMonster(ball.pos);
        if (enemyPos) {
          // 計算目標位置：敵人周圍 20px 隨機點
          const offsetAngle = Math.random() * Math.PI * 2;
          const targetX = enemyPos.x + Math.cos(offsetAngle) * 20;
          const targetY = enemyPos.y + Math.sin(offsetAngle) * 20;
          emitPulse(ball.pos, ball.vel, 'warp-out', ball.radius || 8);
          ball.pos.x = targetX;
          ball.pos.y = targetY;
          
          // 朝敵人中心直線前進
          const dx = enemyPos.x - ball.pos.x;
          const dy = enemyPos.y - ball.pos.y;
          const dist = Math.hypot(dx, dy);
          if (dist > 0) {
            ball.vel.x = (dx / dist) * player.attrs.ballSpeed;
            ball.vel.y = (dy / dist) * player.attrs.ballSpeed;
          }
          emitPulse(ball.pos, ball.vel, 'warp-in', ball.radius || 8);
        }
      });
    }
  }
};

/**
 * 薛丁格 (量子升級) 邏輯實作
 */
export const SchrodingerSSRLogic: AbilityHooks = {
  onPaddleCollision: (ball, player, balls, isBurst, scheduleExplosion) => {
    if (player.attrs.entangledLevel <= 0) return;

    // 移除舊的 partner splice 邏輯，交給 CollisionManager 的延遲決斷處理。
    // 這避免了在同一個 frame 中新生的球被誤殺。
    
    const pairId = Math.random().toString(36).substr(2, 9);
    ball.pairId = pairId;
    ball.isEntangled = true;

    const shadowBall: Entity = {
      pos: { ...ball.pos },
      vel: { 
        x: -ball.vel.x + (Math.random() - 0.5) * 4, 
        y: ball.vel.y 
      },
      radius: ball.radius,
      bounceCount: ball.bounceCount,
      isEntangled: true,
      pairId: pairId,
      isTemporary: isBurst 
    };

    balls.push(shadowBall);
  },

  onBurstEnd: (player, balls, createAnnihilationEffect, performQuantumExplosion) => {
    if (!balls.some(ball => ball && (ball.isEntangled || ball.isTemporary))) return;
    const maxBalls = player.attrs.maxBalls;
    if (balls.length > maxBalls) {
      for (let i = balls.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        if (balls[i] && balls[j]) {
          [balls[i], balls[j]] = [balls[j], balls[i]];
        }
      }
      const toAnnihilate = balls.splice(maxBalls);
      toAnnihilate.forEach(b => {
        if (b) {
          createAnnihilationEffect(b.pos.x, b.pos.y);
          if (player.attrs.entangledLevel >= 2) {
            performQuantumExplosion(b.pos, 0, 1.0); 
          }
        }
      });
    }
    balls.forEach(b => {
      if (b) {
        b.isEntangled = false;
        b.pairId = undefined;
        b.isTemporary = false;
      }
    });
  }
};

/**
 * 波耳 (量子升級) 邏輯實作
 */
export const BohrSSRLogic: AbilityHooks = {
  onPaddleCollision: (ball, player, balls, isBurst, scheduleExplosion) => {
    if (player.attrs.burstType === 'QUANTUM_EXPLOSION' && isBurst) {
      scheduleExplosion(ball, ball.bounceCount || 0);
    }
  }
};

/**
 * 牛頓 (萬有引力) 邏輯實作
 */
export const NewtonSSRLogic: AbilityHooks = {
  onBurstStart: (player, balls) => {
    for (let i = 0; i < 2; i++) {
      balls.push({
        pos: { x: player.pos.x, y: player.pos.y - 20 },
        vel: { x: (Math.random() - 0.5) * 6, y: -player.attrs.ballSpeed },
        radius: player.attrs.ballSize,
        gravityCooldown: 400
      });
    }
    const openSlots = Math.max(0, player.attrs.maxBalls - balls.length);
    player.ballCooldowns.splice(openSlots);
  }
};

/**
 * 霍金 (黑洞視界) 邏輯實作
 */
export const HawkingSSRLogic: AbilityHooks = {
  onUpdate: (player, balls, isBurst, getNearestMonster) => {
    if (isBurst && player.attrs.burstType !== 'BLACK_HOLE') return; // 防呆
    if (isBurst) {
      balls.forEach(ball => {
        if (!ball) return;
        ball.gravityCue = undefined;
        const nearestMonster = getNearestMonster(ball.pos);
        if (nearestMonster) {
          const dx = nearestMonster.x - ball.pos.x;
          const dy = nearestMonster.y - ball.pos.y;
          const distance = Math.hypot(dx, dy);
          if (distance > 0 && distance < player.attrs.gravityRange && !(ball.gravityCooldown && ball.gravityCooldown > 0)) {
            ball.gravityCue = { x: dx / distance, y: dy / distance };
          }
          Physics.applyGravity(ball, nearestMonster, player.attrs.gravityRange, player.attrs.gravityStrength, player.attrs.ballSpeed);
        }
      });
    }
  },
  onBurstStart: (player) => {
    player.attrs.gravityRange = 800;
    player.attrs.gravityStrength = 0.8;
  }
};
