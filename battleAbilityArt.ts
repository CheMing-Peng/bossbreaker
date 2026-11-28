import { Effect, Entity, Vector2D } from './types';

export function drawAbilityPulse(ctx: CanvasRenderingContext2D, effect: Effect, quiet: boolean) {
  const pulse = effect.abilityPulse;
  if (!pulse) return;

  const remaining = Math.min(1, Math.max(0, effect.life / (effect.initialLife || 1)));
  const reflection = pulse.kind === 'reflection';
  const radius = Math.min(29, Math.max(effect.size + 6, 11) + (quiet ? 0 : (1 - remaining) * 14));
  ctx.save();
  ctx.translate(effect.pos.x, effect.pos.y);
  ctx.rotate(pulse.heading);
  ctx.strokeStyle = effect.color;
  ctx.globalAlpha = remaining * (quiet ? 0.92 : 0.85);
  ctx.lineWidth = quiet ? 1.6 : 2;

  if (reflection) {
    // 轉向回饋使用開放箭角，避免在原地留下類似球芯的光點。
    ctx.beginPath();
    ctx.moveTo(-radius * 0.25, -radius * 0.65);
    ctx.lineTo(radius * 0.35, 0);
    ctx.lineTo(-radius * 0.25, radius * 0.65);
    ctx.stroke();
  } else {
    for (const side of [-1, 1]) {
      const start = side === -1 ? Math.PI / 5 : Math.PI * 1.2;
      ctx.beginPath();
      ctx.ellipse(0, 0, radius * 0.63, radius, 0, start, start + Math.PI * 0.64);
      ctx.stroke();
    }
    if (pulse.kind === 'warp-in') {
      ctx.beginPath();
      ctx.moveTo(radius * 0.8, -radius * 0.23);
      ctx.lineTo(radius * 1.16, 0);
      ctx.lineTo(radius * 0.8, radius * 0.23);
      ctx.stroke();
    }
  }
  ctx.restore();
}

export function drawEntangledMarks(ctx: CanvasRenderingContext2D, ball: Entity, radius: number) {
  const phase = (parseInt(ball.pairId?.slice(-1) ?? '0', 36) || 0) * Math.PI / 18;
  ctx.save();
  ctx.translate(ball.pos.x, ball.pos.y);
  ctx.rotate(phase);
  ctx.strokeStyle = '#f3d9ff';
  ctx.lineWidth = 1.4;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(side * (radius + 4), -3);
    ctx.lineTo(side * (radius + 2), 0);
    ctx.lineTo(side * (radius + 4), 3);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawGravityCue(ctx: CanvasRenderingContext2D, ball: Entity) {
  const direction = ball.gravityCue;
  if (!direction) return;

  const offset = (ball.radius || 8) + 5;
  ctx.save();
  ctx.translate(ball.pos.x, ball.pos.y);
  ctx.rotate(Math.atan2(direction.y, direction.x));
  ctx.strokeStyle = 'rgba(122, 193, 255, 0.65)';
  ctx.lineCap = 'round';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(offset, -3);
  ctx.quadraticCurveTo(offset + 5, -3, offset + 9, 0);
  ctx.moveTo(offset, 3);
  ctx.quadraticCurveTo(offset + 5, 3, offset + 9, 0);
  ctx.stroke();
  ctx.restore();
}

export function drawExplosionWarning(ctx: CanvasRenderingContext2D, center: Vector2D, radius: number, remaining: number, quiet: boolean) {
  const ratio = Math.max(0, Math.min(1, remaining / 1000));
  ctx.save();
  ctx.strokeStyle = quiet ? 'rgba(126, 225, 255, 0.46)' : 'rgba(126, 225, 255, 0.61)';
  ctx.lineWidth = 1;
  ctx.setLineDash([3, 6]);
  ctx.beginPath();
  ctx.arc(center.x, center.y, radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.strokeStyle = '#a5ecff';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(center.x, center.y, radius, -Math.PI / 2, -Math.PI / 2 + ratio * Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}
