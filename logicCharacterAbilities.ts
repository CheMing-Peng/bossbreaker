
import { Entity, Player, AbilityHooks, Vector2D } from './types';
import * as Physics from './enginePhysics';

const heisenbergBlinkState = new WeakMap<Player, { lastBall?: Entity; lastAngle?: number }>();

/**
 * 海森堡 (量子升級) 邏輯實作
 * 核心：球死亡時機率重生於中心。爆裂分次重定位場上的球。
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

  onBurstStart: (player) => {
    player.blinkCooldown = 250;
    heisenbergBlinkState.set(player, {});
  },

  onUpdate: (player, balls, isBurst, getNearestMonster, emitPulse, bounds) => {
    if (!isBurst || player.attrs.burstType !== 'QUANTUM_BLINK') return;
    player.blinkCooldown = Math.max(0, (player.blinkCooldown ?? 250) - 16.6);
    if (player.blinkCooldown > 0) return;

    const activeBalls = balls.filter(candidate => candidate && !candidate.isTemporary);
    const state = heisenbergBlinkState.get(player) ?? {};
    const lastIndex = state.lastBall ? activeBalls.indexOf(state.lastBall) : -1;
    const candidateCount = lastIndex >= 0 && activeBalls.length > 1 ? activeBalls.length - 1 : activeBalls.length;
    for (let index = 0; index < candidateCount; index++) {
      const ball = activeBalls[(lastIndex + 1 + index) % activeBalls.length];
      const target = getNearestMonster(ball.pos);
      if (!target || target.x < 0 || target.x > bounds.width || target.y < 0 || target.y > bounds.height) continue;

      const radius = ball.radius || 8;
      const launchDistance = Math.max(150, 120 + radius);
      const margin = radius + 4;
      const maxY = Math.min(bounds.height - margin, player.pos.y - margin);
      const candidates: Array<Vector2D & { angle: number }> = [];
      const startAngle = Math.random() * Math.PI * 2;
      for (let direction = 0; direction < 16; direction++) {
        const angle = startAngle + direction * Math.PI / 8;
        if (state.lastAngle !== undefined && Math.cos(angle - state.lastAngle) > Math.cos(Math.PI / 5)) continue;
        const x = target.x + Math.cos(angle) * launchDistance;
        const y = target.y + Math.sin(angle) * launchDistance;
        if (x >= margin && x <= bounds.width - margin && y >= margin && y <= maxY) {
          candidates.push({ x, y, angle });
        }
      }
      if (!candidates.length) continue;

      const launch = candidates[Math.floor(Math.random() * candidates.length)];
      emitPulse(ball.pos, ball.vel, 'warp-out', radius);
      ball.pos.x = launch.x;
      ball.pos.y = launch.y;
      ball.vel.x = -Math.cos(launch.angle) * player.attrs.ballSpeed;
      ball.vel.y = -Math.sin(launch.angle) * player.attrs.ballSpeed;
      emitPulse(ball.pos, ball.vel, 'warp-in', radius);
      heisenbergBlinkState.set(player, { lastBall: ball, lastAngle: launch.angle });
      player.blinkCooldown = 500;
      break;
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
