import { Boss, BossShape, Effect, Entity, Vector2D } from './types';

export function emitCrystalEffect(
  effects: Effect[], target: Entity | Boss, kind: 'hit' | 'weak' | 'break', source = target.pos,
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
  const life = kind === 'break' ? (boss ? 1.74 : 0.94) : kind === 'weak' ? 0.71 : 0.40;
  const size = kind === 'break' ? (boss ? Math.min(target.radius ?? 70, 84) : (target.radius ?? 18) * 1.22) : kind === 'weak' ? 29 : 16;
  effects.push({
    pos: position, vel: { x: 0, y: 0 }, size, life, initialLife: life,
    color: kind === 'weak' ? '#ffad30' : '#9560ff',
    crystal: { kind, heading, boss },
  });
}

export function emitPaddleDestruction(effects: Effect[], pos: Vector2D, width: number) {
  const life = 1.32;
  effects.push({
    pos: { ...pos }, vel: { x: 0, y: 0 }, size: Math.max(33, Math.min(60, width * 0.45)),
    life, initialLife: life, color: '#ff1882',
    crystal: { kind: 'player-break', heading: 0, boss: false },
  });
}

const destructionColors = {
  minion: { primary: '#982dff', secondary: '#22e8ff', spark: '#cf87ff', white: '#effcff' },
  boss: { primary: '#e21cff', secondary: '#22e5ff', spark: '#914dff', white: '#fff1fe' },
  paddle: { primary: '#ff197c', secondary: '#ff921f', spark: '#ff55bb', white: '#fff2dc' },
};

function drawDestruction(
  ctx: CanvasRenderingContext2D, effect: Effect, crystal: NonNullable<Effect['crystal']>,
  remaining: number, reduced: boolean, crowded: boolean,
) {
  const paddle = crystal.kind === 'player-break';
  const large = crystal.boss || paddle;
  const palette = paddle ? destructionColors.paddle : crystal.boss ? destructionColors.boss : destructionColors.minion;
  const size = effect.size;
  const progress = 1 - remaining;
  const spread = reduced ? 0.44 : 1 - (1 - progress * 0.94) ** 5;
  const peak = reduced ? remaining * 0.78 : Math.min(1, remaining * 1.18) ** 2;
  const radius = size * (large ? 0.67 + spread * 1.27 : 0.80 + spread * 1.34);
  const flare = ctx.createRadialGradient(0, 0, 0, 0, 0, radius);
  flare.addColorStop(0, palette.white);
  flare.addColorStop(0.17, '#ffffff');
  flare.addColorStop(0.29, palette.secondary);
  flare.addColorStop(0.47, palette.primary + 'fa');
  flare.addColorStop(0.70, palette.spark + '65');
  flare.addColorStop(1, palette.primary + '00');

  ctx.save();
  ctx.translate(effect.pos.x, effect.pos.y);
  ctx.globalAlpha = peak;
  ctx.fillStyle = flare;
  ctx.fillRect(-radius, -radius, radius * 2, radius * 2);

  if (large && !reduced) {
    const reach = radius * 1.65;
    const beam = ctx.createLinearGradient(-reach, 0, reach, 0);
    beam.addColorStop(0, palette.primary + '00');
    beam.addColorStop(0.22, palette.primary);
    beam.addColorStop(0.38, palette.secondary);
    beam.addColorStop(0.5, palette.white);
    beam.addColorStop(0.62, palette.secondary);
    beam.addColorStop(0.78, palette.primary);
    beam.addColorStop(1, palette.primary + '00');
    ctx.fillStyle = beam;
    ctx.globalAlpha = Math.min(1, remaining ** 6 * 1.6);
    ctx.beginPath();
    ctx.moveTo(-reach, 0);
    ctx.lineTo(0, -size * 0.20);
    ctx.lineTo(reach, 0);
    ctx.lineTo(0, size * 0.20);
    ctx.closePath();
    ctx.fill();
  }

  const arcCount = large ? 8 : 5;
  for (let index = 0; index < arcCount; index++) {
    const angle = index * Math.PI * 2 / arcCount + (index % 3) * 0.13;
    const wave = radius * (0.75 + (index % 2) * 0.23);
    ctx.globalAlpha = peak * (index % 2 ? 0.86 : 1);
    ctx.strokeStyle = index % 2 ? palette.secondary : palette.primary;
    ctx.lineWidth = (large ? 8 : 5) * (0.55 + remaining * 0.45);
    ctx.beginPath();
    ctx.arc(0, 0, wave, angle, angle + Math.PI * 0.88 / arcCount);
    ctx.stroke();
    ctx.strokeStyle = palette.white;
    ctx.lineWidth *= 0.26;
    ctx.stroke();
  }

  const sparse = reduced || crowded;
  const count = large ? (sparse ? 15 : 34) : (sparse ? 9 : 17);
  for (let index = 0; index < count; index++) {
    const variation = (index * 17 % 41) / 40;
    const angle = index * 2.399963 + variation * 0.23;
    const reach = size * (0.3 + spread * (0.85 + variation * 1.7));
    const length = size * (0.14 + variation * 0.37);
    const width = Math.max(1.3, length * 0.22);
    ctx.save();
    ctx.rotate(angle);
    ctx.translate(reach, 0);
    ctx.globalAlpha = remaining ** (1.08 + variation * 0.38);
    ctx.fillStyle = index % 3 === 0 ? palette.secondary : index % 3 === 1 ? palette.primary : palette.spark;
    ctx.beginPath();
    ctx.moveTo(length, 0);
    ctx.lineTo(-length * 0.42, -width);
    ctx.lineTo(-length * 0.28, width * 0.72);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = palette.white;
    ctx.lineWidth = large ? 1.5 : 0.95;
    ctx.beginPath();
    ctx.moveTo(length, 0);
    ctx.lineTo(-length * 0.42, -width);
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}

export function drawCrystalEffect(
  ctx: CanvasRenderingContext2D, effect: Effect, reduceMotion: boolean, crowded: boolean,
) {
  const crystal = effect.crystal;
  if (!crystal || !effect.initialLife) return;
  const remaining = Math.min(1, effect.life / effect.initialLife);
  if (crystal.kind === 'break' || crystal.kind === 'player-break') {
    drawDestruction(ctx, effect, crystal, remaining, reduceMotion, crowded);
    return;
  }
  const progress = 1 - remaining;
  const travel = reduceMotion ? 0.4 : 1 - remaining ** 4;
  const weak = crystal.kind === 'weak';
  const size = effect.size;
  const coreColor = weak ? '#fff4d5' : '#edf0ff';

  ctx.save();
  ctx.translate(effect.pos.x, effect.pos.y);
  const glowRadius = size * 1.2;
  const light = ctx.createRadialGradient(0, 0, 0, 0, 0, glowRadius);
  light.addColorStop(0, '#ffffff');
  light.addColorStop(0.24, coreColor + 'df');
  light.addColorStop(0.48, effect.color + 'a7');
  light.addColorStop(1, effect.color + '00');
  ctx.globalAlpha = remaining ** 1.1;
  ctx.fillStyle = light;
  ctx.fillRect(-glowRadius, -glowRadius, glowRadius * 2, glowRadius * 2);

  const sparse = reduceMotion || crowded;
  const count = weak ? 8 : (sparse ? 3 : 5);
  if (weak) {
    const arcs = crystal.boss ? 7 : 4;
    ctx.strokeStyle = '#ffe5a1';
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
    const angle = weak
      ? index * Math.PI * 2 / count + variation * 0.27
      : crystal.heading + (index / (count - 1) - 0.5) * 1.7;
    const distance = size * (0.16 + travel * 0.8);
    const length = size * (0.26 + variation * 0.32);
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
