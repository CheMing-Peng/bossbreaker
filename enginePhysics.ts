
import { Vector2D, Player, Entity } from './types';
import { GRAVITY_MAX_SPEED_RATIO } from './constants';

export const applyGravity = (ball: Entity, targetPos: Vector2D, range: number, strength: number, maxBaseSpeed: number) => {
  if (range <= 0) return;
  if (ball.gravityCooldown && ball.gravityCooldown > 0) return;

  const dx = targetPos.x - ball.pos.x;
  const dy = targetPos.y - ball.pos.y;
  const dist = Math.sqrt(dx * dx + dy * dy);

  if (dist < range) {
    const ratio = 1 - dist / range;
    const force = ratio * ratio * strength;
    
    ball.vel.x += (dx / dist) * force;
    ball.vel.y += (dy / dist) * force;
    
    const currentSpeed = Math.hypot(ball.vel.x, ball.vel.y);
    const maxAllowedSpeed = maxBaseSpeed * GRAVITY_MAX_SPEED_RATIO;
    
    if (currentSpeed > maxAllowedSpeed) {
      ball.vel.x = (ball.vel.x / currentSpeed) * maxAllowedSpeed;
      ball.vel.y = (ball.vel.y / currentSpeed) * maxAllowedSpeed;
    }
  }
};

export const applyHoming = (entity: Entity, targetPos: Vector2D, strength: number, speed: number) => {
  const dx = targetPos.x - entity.pos.x;
  const dy = targetPos.y - entity.pos.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 1) return;
  
  const targetVelX = (dx / dist) * speed;
  const targetVelY = (dy / dist) * speed;
  
  // 漸進式轉向
  entity.vel.x += (targetVelX - entity.vel.x) * strength;
  entity.vel.y += (targetVelY - entity.vel.y) * strength;
  
  // 重新規範化速度確保動能
  const currentSpeed = Math.hypot(entity.vel.x, entity.vel.y);
  if (currentSpeed > 0) {
    entity.vel.x = (entity.vel.x / currentSpeed) * speed;
    entity.vel.y = (entity.vel.y / currentSpeed) * speed;
  }
};

export const handleWallCollision = (ball: Entity, width: number) => {
  if (ball.pos.x < ball.radius!) { ball.vel.x = Math.abs(ball.vel.x); ball.pos.x = ball.radius!; }
  if (ball.pos.x > width - ball.radius!) { ball.vel.x = -Math.abs(ball.vel.x); ball.pos.x = width - ball.radius!; }
  if (ball.pos.y < ball.radius!) { ball.vel.y = Math.abs(ball.vel.y); ball.pos.y = ball.radius!; }
};

export const handlePaddleCollision = (ball: Entity, player: Player) => {
  if (ball.pos.y > player.pos.y - 15 && ball.pos.y < player.pos.y + 15) {
    if (Math.abs(ball.pos.x - player.pos.x) < player.attrs.paddleWidth / 2 + ball.radius!) {
      ball.vel.y = -Math.abs(ball.vel.y);
      ball.vel.x = ((ball.pos.x - player.pos.x) / (player.attrs.paddleWidth / 2)) * player.attrs.ballSpeed;
      ball.pos.y = player.pos.y - 16;
      ball.bounceCount = (ball.bounceCount || 0) + 1;
      ball.gravityCooldown = 150; 
      return true;
    }
  }
  return false;
};
