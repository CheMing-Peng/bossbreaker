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
  const life = kind === 'break' ? (boss ? 1.74 : 0.85) : kind === 'weak' ? 0.71 : 0.40;
  const size = kind === 'break' ? (boss ? Math.min(target.radius ?? 70, 84) : (target.radius ?? 18) * 1.22) : kind === 'weak' ? 29 : 16;
  effects.push({
    pos: position, vel: { x: 0, y: 0 }, size, life, initialLife: life,
    color: kind === 'weak' ? '#ffad30' : '#9560ff',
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
  const travel = reduceMotion ? 0.4 : 1 - remaining ** 4;
  const breaking = crystal.kind === 'break';
  const weak = crystal.kind === 'weak';
  const size = effect.size;
  const coreColor = weak ? '#fff4d5' : '#edf0ff';

  ctx.save();
  ctx.translate(effect.pos.x, effect.pos.y);
  const glowRadius = size * (breaking ? 0.75 + travel * 0.92 : 1.2);
  const light = ctx.createRadialGradient(0, 0, 0, 0, 0, glowRadius);
  light.addColorStop(0, '#ffffff');
  light.addColorStop(0.24, coreColor + 'df');
  light.addColorStop(0.48, effect.color + 'a7');
  light.addColorStop(1, effect.color + '00');
  ctx.globalAlpha = remaining ** (breaking ? 2.8 : 1.1);
  ctx.fillStyle = light;
  ctx.fillRect(-glowRadius, -glowRadius, glowRadius * 2, glowRadius * 2);

  const sparse = reduceMotion || crowded;
  const count = breaking ? (crystal.boss ? (sparse ? 12 : 26) : (sparse ? 6 : 12)) : weak ? 8 : (sparse ? 3 : 5);
  if (breaking || weak) {
    // 裂波分段開展，與連續的傷害範圍圈區分。
    const arcs = crystal.boss ? 7 : 4;
    ctx.strokeStyle = weak ? '#ffe5a1' : '#a8c8ff';
    ctx.lineWidth = (crystal.boss ? 3.1 : 2.2) * (0.4 + remaining * 0.6);
    ctx.globalAlpha = remaining ** 2 * 0.95;
    for (let index = 0; index < arcs; index++) {
      const start = index * Math.PI * 2 / arcs + index % 3 * 0.14;
      const radius = size * ((index % 2 ? 0.28 : 0.47) + travel * (crystal.boss ? 1.55 : 1.08));
      ctx.beginPath();
      ctx.arc(0, 0, radius, start, start + Math.PI / (arcs + 1));
      ctx.stroke();
    }
  }
  for (let index = 0; index < count; index++) {
    const variation = (index * 7 % 11) / 10;
    const angle = breaking || weak
      ? index * Math.PI * 2 / count + variation * 0.27
      : crystal.heading + (index / (count - 1) - 0.5) * 1.7;
    const distance = size * (breaking ? 0.18 + variation * 0.29 + travel * (0.82 + variation * 0.88) : 0.16 + travel * 0.8);
    const length = size * (breaking ? 0.12 + variation * 0.25 : 0.26 + variation * 0.32);
    const width = Math.max(0.7, length * 0.24);
    ctx.save();
    ctx.rotate(angle);
    ctx.translate(distance, 0);
    ctx.rotate((variation - 0.5) * (reduceMotion ? 0.4 : 0.4 + progress * 1.5));
    ctx.globalAlpha = remaining * (0.68 + variation * 0.32);
    ctx.fillStyle = index % 3 === 1 ? (weak ? '#ff7c27' : '#41d5ff') : effect.color;
    ctx.beginPath();
    ctx.moveTo(-length * 0.52, width * 0.36);
    ctx.lineTo(length, 0);
    ctx.lineTo(-length * 0.18, -width);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = coreColor;
    ctx.lineWidth = crystal.boss ? 1.4 : 1;
    ctx.beginPath();
    ctx.moveTo(length, 0);
    ctx.lineTo(-length * 0.18, -width);
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}
