import { Boss, BossShape, Effect, Entity, Vector2D } from './types';
import { captureBossDestruction, drawBossDestruction } from './battleBossDestruction';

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
  const life = kind === 'break' ? (boss ? 1.92 : 0.94) : kind === 'weak' ? 0.71 : 0.40;
  const size = kind === 'break' ? (boss ? Math.min(target.radius ?? 70, 84) : (target.radius ?? 18) * 1.22) : kind === 'weak' ? 29 : 16;
  effects.push({
    pos: position, vel: { x: 0, y: 0 }, size, life, initialLife: life,
    color: kind === 'weak' ? '#ffad30' : '#9560ff',
    crystal: { kind, heading, boss },
    bossDestruction: kind === 'break' && boss ? captureBossDestruction(target) : undefined,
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
  paddle: { primary: '#ff197c', secondary: '#ff921f', spark: '#ff55bb', white: '#fff2dc' },
};

function drawTumblingShard(
  ctx: CanvasRenderingContext2D, length: number, width: number,
  pitch: number, yaw: number, roll: number, color: string, reverse: string,
  light: string, alpha: number, heavy: boolean,
) {
  // Project a thin crystal into the battle plane after rotating it about all three axes.
  const cosX = Math.cos(pitch), sinX = Math.sin(pitch);
  const cosY = Math.cos(yaw), sinY = Math.sin(yaw);
  const cosZ = Math.cos(roll), sinZ = Math.sin(roll);
  const project = (x: number, y: number, z = 0) => {
    const tiltedY = y * cosX - z * sinX;
    const tiltedZ = y * sinX + z * cosX;
    const turnedX = x * cosY + tiltedZ * sinY;
    return [turnedX * cosZ - tiltedY * sinZ, turnedX * sinZ + tiltedY * cosZ] as const;
  };
  const tip = project(length, -width * 0.08);
  const shoulder = project(-length * 0.27, -width);
  const heel = project(-length * 0.55, width * 0.36);
  const notch = project(length * 0.02, width * 0.78);
  const ridge = project(length * 0.10, -width * 0.10, width * 0.28);
  const facing = cosX * cosY;
  ctx.globalAlpha = alpha;
  ctx.fillStyle = facing >= 0 ? color : reverse;
  ctx.beginPath();
  ctx.moveTo(...tip);
  ctx.lineTo(...shoulder);
  ctx.lineTo(...heel);
  ctx.lineTo(...notch);
  ctx.closePath();
  ctx.fill();

  ctx.globalAlpha = alpha * (0.35 + Math.abs(facing) * 0.38);
  ctx.fillStyle = facing >= 0 ? reverse : color;
  ctx.beginPath();
  ctx.moveTo(...tip);
  ctx.lineTo(...ridge);
  ctx.lineTo(...heel);
  ctx.lineTo(...notch);
  ctx.closePath();
  ctx.fill();

  // The glint crosses the ridge during a flip; a blade seen edge-on still catches light.
  const glint = (1 - Math.abs(Math.abs(facing) - 0.27)) ** 4;
  ctx.globalAlpha = alpha * (0.48 + glint * 0.52);
  ctx.strokeStyle = light;
  ctx.lineWidth = heavy ? 1.5 : 0.95;
  ctx.beginPath();
  ctx.moveTo(...tip);
  ctx.lineTo(...ridge);
  ctx.lineTo(...(facing >= 0 ? shoulder : notch));
  ctx.stroke();
}

function drawDestruction(
  ctx: CanvasRenderingContext2D, effect: Effect, crystal: NonNullable<Effect['crystal']>,
  remaining: number, reduced: boolean, crowded: boolean,
) {
  const paddle = crystal.kind === 'player-break';
  const large = paddle;
  const palette = paddle ? destructionColors.paddle : destructionColors.minion;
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
  const seed = effect.pos.x * 0.049 + effect.pos.y * 0.027;
  for (let index = 0; index < count; index++) {
    const variation = (index * 17 % 41) / 40;
    const tumble = reduced ? 0 : progress;
    const phase = index * 1.83 + seed;
    const angle = index * 2.399963 + variation * 0.23 + seed;
    const travel = reduced ? spread : 1 - (1 - progress * 0.94) ** (3 + variation * 4);
    const reach = size * (0.3 + travel * (0.85 + variation * 1.7));
    const length = size * (0.14 + variation * 0.37);
    const width = Math.max(1.3, length * (0.26 + (index % 4) * 0.067));
    const direction = index % 2 ? -1 : 1;
    const pitch = phase + tumble * (7.6 + variation * 17) * direction;
    const yaw = phase * 0.67 - tumble * (6.4 + (index % 5) * 2.4) * direction;
    const roll = angle + Math.sin(phase) * 0.8 + tumble * (4 + variation * 10) * direction;
    const drift = Math.sin(phase) * size * tumble ** 1.8 * 0.7;
    const color = index % 3 === 0 ? palette.secondary : index % 3 === 1 ? palette.primary : palette.spark;
    const reverse = index % 3 === 0 ? palette.spark : palette.secondary;
    ctx.save();
    ctx.translate(
      Math.cos(angle) * reach - Math.sin(angle) * drift,
      Math.sin(angle) * reach + Math.cos(angle) * drift + size * tumble ** 2 * 0.48,
    );
    drawTumblingShard(ctx, length, width, pitch, yaw, roll, color, reverse, palette.white,
      remaining ** (1.08 + variation * 0.38), large);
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
  if (effect.bossDestruction) {
    drawBossDestruction(ctx, effect, effect.bossDestruction, remaining, reduceMotion, crowded);
    return;
  }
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
