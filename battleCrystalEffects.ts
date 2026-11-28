import { Boss, BossShape, Effect, Entity, Vector2D } from './types';

export function emitCrystalEffect(
  effects: Effect[], target: Entity | Boss, kind: NonNullable<Effect['crystal']>['kind'], source = target.pos,
) {
  const boss = 'shape' in target;
  const position = kind === 'weak' && boss
    ? { x: target.pos.x + target.weakPoint.relPos.x, y: target.pos.y + target.weakPoint.relPos.y }
    : { ...target.pos };
  const heading = Math.atan2(source.y - position.y, source.x - position.x);
  if (kind === 'hit') {
    const radius = target.radius ?? 18;
    const dx = Math.cos(heading);
    const dy = Math.sin(heading);
    const distance = boss && target.shape === BossShape.RECTANGLE
      ? Math.min((target.width ?? 140) / 2 / Math.abs(dx), (target.height ?? 70) / 2 / Math.abs(dy))
      : radius;
    position.x += dx * distance;
    position.y += dy * distance;
  }
  const life = kind === 'break' ? (boss ? 1.55 : 0.78) : kind === 'weak' ? 0.63 : 0.33;
  const size = kind === 'break' ? (boss ? Math.min(target.radius ?? 70, 84) : target.radius ?? 18) : kind === 'weak' ? 21 : 12;
  effects.push({
    pos: position, vel: { x: 0, y: 0 }, size, life, initialLife: life,
    color: kind === 'weak' ? '#ffc477' : '#a88bff',
    crystal: { kind, heading, boss },
  });
}

export function drawCrystalEffect(
  ctx: CanvasRenderingContext2D, effect: Effect, reduceMotion: boolean, crowded: boolean,
) {
  const crystal = effect.crystal;
  if (!crystal || !effect.initialLife) return;
  const remaining = Math.min(1, effect.life / effect.initialLife);
  const progress = 1 - remaining;
  const travel = reduceMotion ? 0.26 : 1 - remaining ** 2;
  const breaking = crystal.kind === 'break';
  const weak = crystal.kind === 'weak';
  const size = effect.size;
  const coreColor = weak ? '#fff4d5' : '#edf0ff';

  ctx.save();
  ctx.translate(effect.pos.x, effect.pos.y);
  const glowRadius = size * (breaking ? 0.7 + travel * 0.6 : 0.95);
  const light = ctx.createRadialGradient(0, 0, 0, 0, 0, glowRadius);
  light.addColorStop(0, coreColor + 'd0');
  light.addColorStop(0.26, effect.color + '83');
  light.addColorStop(1, effect.color + '00');
  ctx.globalAlpha = remaining ** (breaking ? 2.6 : 1.2);
  ctx.fillStyle = light;
  ctx.fillRect(-glowRadius, -glowRadius, glowRadius * 2, glowRadius * 2);

  const sparse = reduceMotion || crowded;
  const count = breaking ? (crystal.boss ? (sparse ? 9 : 16) : (sparse ? 4 : 8)) : weak ? 5 : (sparse ? 2 : 4);
  for (let index = 0; index < count; index++) {
    const variation = (index * 7 % 11) / 10;
    const angle = breaking || weak
      ? index * Math.PI * 2 / count + variation * 0.27
      : crystal.heading + (index / (count - 1) - 0.5) * 1.7;
    const distance = size * (breaking ? 0.25 + variation * 0.36 + travel * (0.48 + variation * 0.55) : 0.16 + travel * 0.73);
    const length = size * (breaking ? 0.11 + variation * 0.25 : 0.18 + variation * 0.29);
    const width = Math.max(0.7, length * 0.24);
    ctx.save();
    ctx.rotate(angle);
    ctx.translate(distance, 0);
    ctx.rotate((variation - 0.5) * (reduceMotion ? 0.4 : 0.4 + progress * 1.5));
    ctx.globalAlpha = remaining * (0.46 + variation * 0.48);
    ctx.fillStyle = index % 3 === 1 ? (weak ? '#e68e49' : '#6dcfff') : effect.color;
    ctx.beginPath();
    ctx.moveTo(-length * 0.52, width * 0.36);
    ctx.lineTo(length, 0);
    ctx.lineTo(-length * 0.18, -width);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = coreColor;
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    ctx.moveTo(length, 0);
    ctx.lineTo(-length * 0.18, -width);
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}
