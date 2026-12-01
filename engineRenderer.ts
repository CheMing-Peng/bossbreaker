import { getMinionOutline, getMinionRotation } from './battleEnemyGeometry';

import { Boss, BossShape, Player, Entity, Effect } from './types';
import { drawEntangledMarks } from './battleAbilityArt';
import { getBossShellArt, getBossShellBounds, getBossShellVertices } from './battleBossShell';

const paddleHeight = 16;
const paddleCoreHeight = 12;
const healthHeight = 5;
const healthEndSourceWidth = 12;

const loadArt = (url: URL) => {
  const image = new Image();
  image.src = url.href;
  return image;
};

const paddleArt = {
  middle: loadArt(new URL('./img/battle-paddle-edge.png', import.meta.url)),
  end: loadArt(new URL('./img/battle-paddle-end.png', import.meta.url)),
};
const crackedPaddleCore = loadArt(new URL('./img/story-paddle-cracked-core.png', import.meta.url));
const healthFrame = loadArt(new URL('./img/battle-hp-frame.png', import.meta.url));
const bossCrestArt = loadArt(new URL('./img/battle-boss-crest.png', import.meta.url));
const bossHpFrameArt = loadArt(new URL('./img/battle-boss-hp-frame.png', import.meta.url));
const bossWarningFrameArt = loadArt(new URL('./img/menu-button-red.png', import.meta.url));

const intrusionArt = {
  minion: {
    SQUARE: loadArt(new URL('./img/battle-intrusions/minion-square.png', import.meta.url)),
    TRIANGLE: loadArt(new URL('./img/battle-intrusions/minion-triangle.png', import.meta.url)),
    CIRCLE: loadArt(new URL('./img/battle-intrusions/minion-circle.png', import.meta.url)),
  },
};

const isArtReady = (art: HTMLImageElement) => art.complete && art.naturalWidth > 0;

export const drawGrid = (ctx: CanvasRenderingContext2D, width: number, height: number, isInvinc: boolean) => {
  const gridSize = 50;
  ctx.save();
  ctx.strokeStyle = isInvinc ? 'rgba(86, 75, 168, 0.3)' : 'rgba(75, 125, 183, 0.17)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = gridSize; x < width; x += gridSize) {
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
  }
  for (let y = gridSize; y < height; y += gridSize) {
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
  }
  ctx.stroke();
  ctx.restore();
};

export const drawReboundWalls = (ctx: CanvasRenderingContext2D, width: number, height: number) => {
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(0, height);
  ctx.lineTo(0, 0);
  ctx.lineTo(width, 0);
  ctx.lineTo(width, height);
  ctx.strokeStyle = 'rgba(58, 139, 217, 0.16)';
  ctx.lineWidth = 10;
  ctx.stroke();
  ctx.strokeStyle = '#80b7ee';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
};

const artReady = (image: HTMLImageElement) => image.complete && image.naturalWidth > 0;

type RGB = readonly [number, number, number];
type PaddleTone = { shadow: RGB; highlight: RGB; glow?: RGB };

const paddleCoreTones = {
  core: { shadow: [12, 13, 32], highlight: [208, 194, 250] },
  protectedCore: { shadow: [34, 27, 79], highlight: [231, 219, 255], glow: [148, 108, 255] },
  burstCore: { shadow: [55, 26, 18], highlight: [255, 249, 177], glow: [255, 158, 37] },
} satisfies Record<string, PaddleTone>;

const paddleTints = new Map<PaddleTone, { middle: CanvasImageSource; end: CanvasImageSource }>();

const tintPaddlePiece = (image: HTMLImageElement, tone: PaddleTone): CanvasImageSource => {
  const piece = document.createElement('canvas');
  piece.width = image.naturalWidth;
  piece.height = image.naturalHeight;
  const context = piece.getContext('2d', { willReadFrequently: true });
  if (!context) return image;

  context.drawImage(image, 0, 0);
  const pixels = context.getImageData(0, 0, piece.width, piece.height);
  const { data } = pixels;
  for (let index = 0; index < data.length; index += 4) {
    if (data[index + 3] === 0) continue;
    const brightness = Math.max(data[index], data[index + 1], data[index + 2]) / 255;
    for (let channel = 0; channel < 3; channel++) {
      data[index + channel] = tone.shadow[channel] + (tone.highlight[channel] - tone.shadow[channel]) * brightness;
    }
  }
  context.putImageData(pixels, 0, 0);
  return piece;
};

const drawPaddleCore = (
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  tone: PaddleTone,
  glow: number
) => {
  const endWidth = Math.min(height * 0.75, width * 0.4);
  ctx.save();
  const highlight = tone.highlight.join(' ');
  if (tone.glow) {
    ctx.shadowColor = `rgb(${tone.glow.join(' ')} / 0.86)`;
    ctx.shadowBlur = glow;
  }

  if (artReady(paddleArt.middle) && artReady(paddleArt.end)) {
    let art = paddleTints.get(tone);
    if (!art) {
      art = {
        middle: tintPaddlePiece(paddleArt.middle, tone),
        end: tintPaddlePiece(paddleArt.end, tone),
      };
      paddleTints.set(tone, art);
    }
    ctx.drawImage(art.middle, x + endWidth, y, width - 2 * endWidth, height);
    ctx.drawImage(art.end, x, y, endWidth, height);
    ctx.translate(x + width, y);
    ctx.scale(-1, 1);
    ctx.drawImage(art.end, 0, 0, endWidth, height);
  } else {
    const left = x + 0.5;
    const right = x + width - 0.5;
    const top = y + 0.5;
    const bottom = y + height - 0.5;
    const bevel = Math.min(endWidth * 0.55, (right - left) / 2);
    ctx.beginPath();
    ctx.moveTo(left + bevel, top);
    ctx.lineTo(right - bevel, top);
    ctx.lineTo(right, top + bevel);
    ctx.lineTo(right - bevel, bottom);
    ctx.lineTo(left + bevel, bottom);
    ctx.lineTo(left, top + bevel);
    ctx.closePath();
    ctx.fillStyle = `rgb(${tone.shadow.join(' ')})`;
    ctx.fill();
    ctx.strokeStyle = `rgb(${highlight})`;
    ctx.lineWidth = 1;
    ctx.stroke();
  }
  ctx.restore();
};

const drawPaddleProjection = (ctx: CanvasRenderingContext2D, player: Player, isBurst: boolean, pulse: number) => {
  const { pos, attrs } = player;
  const width = attrs.paddleWidth;
  const left = pos.x - width / 2;
  const right = pos.x + width / 2;
  const top = pos.y - paddleHeight / 2;
  const bottom = top + paddleHeight;
  const tip = Math.min(7, width * 0.2);
  const color = isBurst ? '255 168 48' : '77 213 255';

  ctx.save();
  const glass = ctx.createLinearGradient(0, top, 0, bottom);
  glass.addColorStop(0, `rgb(${color} / ${isBurst ? 0.48 : 0.22})`);
  glass.addColorStop(0.43, `rgb(${color} / ${isBurst ? 0.2 : 0.045})`);
  glass.addColorStop(0.8, `rgb(${color} / ${isBurst ? 0.23 : 0.065})`);
  glass.addColorStop(1, `rgb(${color} / ${isBurst ? 0.47 : 0.18})`);
  ctx.beginPath();
  ctx.moveTo(left + tip, top);
  ctx.lineTo(right - tip, top);
  ctx.lineTo(right, pos.y);
  ctx.lineTo(right - tip, bottom);
  ctx.lineTo(left + tip, bottom);
  ctx.lineTo(left, pos.y);
  ctx.closePath();
  ctx.fillStyle = glass;
  ctx.fill();
  ctx.lineJoin = 'round';
  ctx.lineWidth = 1;
  ctx.strokeStyle = `rgb(${color} / ${isBurst ? 0.92 : 0.5})`;
  ctx.shadowColor = `rgb(${color} / ${isBurst ? 0.9 : 0.5})`;
  ctx.shadowBlur = isBurst ? 14 * pulse : 4;
  ctx.stroke();

  // 投影上緣以平直亮線標示接球面。
  ctx.beginPath();
  ctx.moveTo(left + tip, top + 1);
  ctx.lineTo(right - tip, top + 1);
  ctx.strokeStyle = isBurst ? '#fff0ab' : 'rgb(164 235 255 / 0.8)';
  ctx.stroke();
  ctx.restore();
};

export const drawPlayerPaddle = (
  ctx: CanvasRenderingContext2D,
  player: Player,
  burstRemaining: number,
  time: number,
  reduceMotion: boolean,
  cracked = false
) => {
  const { pos, attrs, invincibilityTimer } = player;
  const { hitboxWidth } = attrs;
  const isBurst = burstRemaining > 0;
  const isProtected = invincibilityTimer > 0 && !isBurst;
  const pulse = reduceMotion ? 1 : 0.88 + 0.12 * Math.sin(time * 0.008);
  const coreTone = isBurst ? paddleCoreTones.burstCore : isProtected ? paddleCoreTones.protectedCore : paddleCoreTones.core;
  const coreGlow = (isBurst ? 13 : isProtected ? 12 : 0) * pulse;

  drawPaddleProjection(ctx, player, isBurst, pulse);
  if (cracked && isArtReady(crackedPaddleCore)) {
    // Fit only the metal body to the hitbox, leaving the surrounding orange glow intact.
    const scaleX = hitboxWidth / 1492;
    const scaleY = paddleCoreHeight / 234;
    ctx.drawImage(crackedPaddleCore, pos.x - 912 * scaleX, pos.y - 357 * scaleY,
      crackedPaddleCore.naturalWidth * scaleX, crackedPaddleCore.naturalHeight * scaleY);
  } else {
    drawPaddleCore(ctx, pos.x - hitboxWidth / 2, pos.y - paddleCoreHeight / 2, hitboxWidth, paddleCoreHeight, coreTone, coreGlow);
  }
};

const statusTrackPath = (ctx: CanvasRenderingContext2D, x: number, y: number, width: number, height: number) => {
  const right = x + width;
  const bottom = y + height;
  const radius = Math.min(width, height) / 2;
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(right, y, right, bottom, radius);
  ctx.arcTo(right, bottom, x, bottom, radius);
  ctx.arcTo(x, bottom, x, y, radius);
  ctx.arcTo(x, y, right, y, radius);
  ctx.closePath();
};

export const drawPlayerHealth = (ctx: CanvasRenderingContext2D, player: Player) => {
  const width = player.attrs.paddleWidth;
  const x = player.pos.x - width / 2;
  const y = player.pos.y + 25;
  const ratio = Math.max(0, Math.min(1, player.hp / Math.max(1, player.maxHp)));
  const lowHealth = ratio <= 0.25;

  ctx.save();
  statusTrackPath(ctx, x, y, width, healthHeight);
  ctx.fillStyle = '#0a182b';
  ctx.fill();
  ctx.save();
  ctx.clip();
  const fill = ctx.createLinearGradient(0, y + 1, 0, y + healthHeight - 1);
  fill.addColorStop(0, lowHealth ? '#ffac99' : '#a3ffe0');
  fill.addColorStop(1, lowHealth ? '#f45169' : '#21cf9e');
  ctx.fillStyle = fill;
  ctx.fillRect(x, y + 1, width * ratio, healthHeight - 2);
  ctx.restore();

  if (width >= 6 && artReady(healthFrame) && healthFrame.naturalWidth > 2 * healthEndSourceWidth) {
    const sourceHeight = healthFrame.naturalHeight;
    const sourceMiddleWidth = healthFrame.naturalWidth - 2 * healthEndSourceWidth;
    const sourceRight = healthFrame.naturalWidth - healthEndSourceWidth;
    const endWidth = healthEndSourceWidth * healthHeight / sourceHeight;
    ctx.drawImage(healthFrame, 0, 0, healthEndSourceWidth, sourceHeight, x, y, endWidth, healthHeight);
    ctx.drawImage(healthFrame, healthEndSourceWidth, 0, sourceMiddleWidth, sourceHeight,
      x + endWidth, y, width - 2 * endWidth, healthHeight);
    ctx.drawImage(healthFrame, sourceRight, 0, healthEndSourceWidth, sourceHeight,
      x + width - endWidth, y, endWidth, healthHeight);
  } else {
    const inset = Math.min(0.5, width * 0.25);
    statusTrackPath(ctx, x + inset, y + 0.5, width - inset * 2, healthHeight - 1);
    ctx.strokeStyle = 'rgba(149, 211, 207, 0.62)';
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  const iconX = x - 7;
  const iconY = y + healthHeight / 2;
  ctx.beginPath();
  ctx.moveTo(iconX, iconY + 3);
  ctx.bezierCurveTo(iconX - 6, iconY - 1, iconX - 2.7, iconY - 5.1, iconX, iconY - 2);
  ctx.bezierCurveTo(iconX + 2.7, iconY - 5.1, iconX + 6, iconY - 1, iconX, iconY + 3);
  ctx.fillStyle = lowHealth ? '#ff9a95' : '#b6f9e6';
  ctx.fill();
  ctx.restore();
};

export const drawPlayerBallSlots = (ctx: CanvasRenderingContext2D, player: Player, activeNormalBalls: number) => {
  const count = player.attrs.maxBalls;
  if (count <= 0) return;
  const width = player.attrs.paddleWidth;
  const left = player.pos.x - width / 2;
  const y = player.pos.y + 35;
  const gap = Math.min(4, width / (2 * count));
  const slotWidth = (width - gap * (count - 1)) / count;
  const available = Math.max(0, count - activeNormalBalls - player.ballCooldowns.length);
  const rechargeTime = Math.max(1, player.attrs.rechargeTime);

  ctx.save();
  const readyFill = ctx.createLinearGradient(0, y, 0, y + 4);
  readyFill.addColorStop(0, '#b3f8ff');
  readyFill.addColorStop(1, '#15b9eb');

  for (let index = 0; index < count; index++) {
    const x = left + index * (slotWidth + gap);
    const inset = Math.min(0.5, slotWidth * 0.25);
    const isReady = index < available;
    const cooldown = player.ballCooldowns[index - available];
    const isRecharging = !isReady && cooldown !== undefined;
    const progress = isReady ? 1 : isRecharging ? Math.max(0, Math.min(1, 1 - cooldown / rechargeTime)) : 0;

    statusTrackPath(ctx, x + inset, y + 0.5, slotWidth - inset * 2, 3);
    ctx.fillStyle = '#071525';
    ctx.fill();
    if (progress > 0) {
      ctx.save();
      ctx.clip();
      const fillWidth = slotWidth * progress;
      ctx.fillStyle = isReady ? readyFill : '#518fd1';
      ctx.fillRect(x, y, fillWidth, 4);
      if (isRecharging) {
        const tipWidth = Math.min(fillWidth, 1);
        ctx.fillStyle = '#d2efff';
        ctx.fillRect(x + fillWidth - tipWidth, y + 1, tipWidth, 2);
      }
      ctx.restore();
    }
    ctx.lineWidth = 1;
    ctx.strokeStyle = isReady ? '#8deaff' : isRecharging ? '#82b4e3' : '#547795';
    ctx.stroke();
  }

  ctx.beginPath();
  ctx.arc(left - 7, y + 2, 2.2, 0, Math.PI * 2);
  ctx.strokeStyle = '#8eb8d9';
  ctx.stroke();
  ctx.restore();
};

export const drawLaunchPreview = (ctx: CanvasRenderingContext2D, player: Player) => {
  const progress = Math.max(0, Math.min(1, player.chargeLevel / Math.max(1, player.attrs.chargeTime)));
  const { x, y } = player.pos;
  const radius = player.attrs.ballSize + progress * 8;
  ctx.save();
  ctx.lineWidth = 1.2;
  ctx.strokeStyle = 'rgba(122, 203, 255, 0.45)';
  ctx.beginPath();
  ctx.arc(x, y - 45, radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = '#c7f5ff';
  ctx.beginPath();
  ctx.arc(x, y - 45, radius, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * progress);
  ctx.stroke();
  ctx.restore();
};

export const drawBurstIllustration = (
  ctx: CanvasRenderingContext2D, width: number, height: number, img: HTMLImageElement,
  remaining: number, duration: number, eyeAnchor = { x: 0.5, y: 0.23 }, reduceMotion = false,
) => {
  const imageWidth = img.naturalWidth;
  const imageHeight = img.naturalHeight;
  if (!imageWidth || !imageHeight) return;

  const targetH = Math.min(130, height);
  const targetW = width;
  const targetY = height - targetH;
  const scale = Math.max(targetW * 1.16 / imageWidth, targetH / (imageHeight * 0.2));
  const sourceWidth = targetW / scale;
  const sourceHeight = targetH / scale;

  // Keep the eye line clear of the top fade and clamp the crop to the art.
  const maxSourceX = Math.max(0, imageWidth - sourceWidth);
  const restingX = Math.max(0, Math.min(maxSourceX, imageWidth * eyeAnchor.x - sourceWidth / 2));
  const sourceY = Math.max(0, Math.min(imageHeight - sourceHeight, imageHeight * eyeAnchor.y - sourceHeight * 0.54));
  const elapsed = Math.max(0, duration - remaining);
  const entry = Math.min(1, elapsed / Math.min(380, duration * 0.3));
  const availableLeft = restingX;
  const availableRight = maxSourceX - restingX;
  const travel = Math.min(32 / scale, Math.max(availableLeft, availableRight));
  const direction = availableLeft >= availableRight ? -1 : 1;
  const sourceX = reduceMotion ? restingX : restingX + direction * travel * (1 - entry) ** 3;

  ctx.save();
  const alphaBase = 0.85 * Math.min(1, remaining / Math.min(450, duration * 0.3));
  ctx.globalAlpha = alphaBase;
  
  ctx.beginPath();
  ctx.rect(0, targetY, targetW, targetH);
  ctx.clip(); 
  
  ctx.drawImage(img, sourceX, sourceY, sourceWidth, sourceHeight, 0, targetY, targetW, targetH);

  ctx.globalCompositeOperation = 'destination-out';
  const fadeHeight = Math.min(36, targetH * 0.28);
  const grad = ctx.createLinearGradient(0, targetY, 0, targetY + fadeHeight);
  grad.addColorStop(0, 'rgba(0,0,0,1)'); 
  grad.addColorStop(1, 'rgba(0,0,0,0)'); 
  ctx.fillStyle = grad;
  ctx.fillRect(0, targetY, targetW, fadeHeight);
  
  ctx.restore();
};

const paintCrystal = (
  ctx: CanvasRenderingContext2D, x: number, y: number, size: number,
  color: string, glint: string, phase: number, round: boolean, rim: number, textured: boolean,
) => {
  ctx.save();
  ctx.translate(x, y);
  ctx.clip();
  if (!textured) {
    ctx.fillStyle = '#a7b9cb30';
    ctx.fillRect(-size, -size, size * 2, size * 2);
  }

  // A curved lens and a flat prism catch light on different surfaces.
  const exposure = Math.pow(Math.max(0, Math.cos(phase)), 5);
  const offset = Math.sin(phase) * size * 0.2;
  const light = ctx.createLinearGradient(-size, -size, size * 0.4, size * 0.5);
  light.addColorStop(0, glint + '76');
  light.addColorStop(1, glint + '00');
  ctx.fillStyle = light;
  ctx.globalAlpha = (0.42 + exposure * 0.56) * (textured ? 0.34 : 1);
  ctx.beginPath();
  ctx.moveTo(-size, -size * 0.8);
  ctx.lineTo(size * 0.65, -size * 0.76);
  if (round) {
    ctx.quadraticCurveTo(size * 0.36 + offset, -size * 0.05, -size * 0.9, size * 0.52);
  } else {
    ctx.lineTo(size * 0.12 + offset, -size * 0.29);
    ctx.lineTo(-size * 0.9, size * 0.52);
  }
  ctx.closePath();
  ctx.fill();

  // A short separated color fringe follows the reflected edge.
  ctx.globalAlpha = (0.15 + exposure * 0.68) * (textured ? 0.5 : 1);
  ctx.lineWidth = rim;
  ctx.lineCap = 'round';
  ctx.strokeStyle = color;
  ctx.beginPath();
  ctx.moveTo(-size * 0.34 + offset, size * 0.22);
  if (round) {
    ctx.quadraticCurveTo(size * 0.13 + offset, size * 0.27, size * 0.47 + offset, -size * 0.08);
  } else {
    ctx.lineTo(size * 0.25 + offset, -size * 0.17);
  }
  ctx.stroke();
  ctx.strokeStyle = glint;
  ctx.beginPath();
  ctx.moveTo(-size * 0.34 + offset, size * 0.22 - rim * 1.7);
  if (round) {
    ctx.quadraticCurveTo(size * 0.13 + offset, size * 0.27 - rim * 1.7, size * 0.47 + offset, -size * 0.08 - rim * 1.7);
  } else {
    ctx.lineTo(size * 0.25 + offset, -size * 0.17 - rim * 1.7);
  }
  ctx.stroke();
  ctx.restore();
};

const outlineCrystal = (
  ctx: CanvasRenderingContext2D, x: number, y: number, size: number,
  color: string, glint: string, rim: number,
) => {
  const edge = ctx.createLinearGradient(x - size * 0.72, y - size * 0.45, x + size * 0.72, y + size * 0.45);
  edge.addColorStop(0, color + 'e6');
  edge.addColorStop(0.12, glint + 'd4');
  edge.addColorStop(0.32, color + 'a0');
  edge.addColorStop(0.7, color + 'a0');
  edge.addColorStop(0.91, color + 'cf');
  edge.addColorStop(1, glint + 'dd');
  ctx.strokeStyle = edge;
  ctx.lineWidth = rim;
  ctx.lineJoin = 'round';
  ctx.stroke();
};

const drawCrystalAttackGlint = (
  ctx: CanvasRenderingContext2D, radius: number, color: string, glint: string,
  remaining: number, reduceMotion: boolean,
) => {
  const progress = 1 - remaining / 500;
  const sweep = reduceMotion ? 0 : (progress * 1.6 - 0.8) * radius;
  const beam = ctx.createLinearGradient(sweep - radius * 0.46, -radius * 0.35, sweep + radius * 0.46, radius * 0.35);
  beam.addColorStop(0, color + '00');
  beam.addColorStop(0.27, color + '40');
  beam.addColorStop(0.49, glint + 'eb');
  beam.addColorStop(0.58, glint + '36');
  beam.addColorStop(0.74, color + '90');
  beam.addColorStop(1, color + '00');

  ctx.save();
  ctx.clip();
  ctx.globalAlpha = reduceMotion ? 0.76 : 0.35 + 0.65 * Math.sin(progress * Math.PI / 2);
  ctx.fillStyle = beam;
  ctx.fillRect(-radius, -radius, radius * 2, radius * 2);
  ctx.restore();
};

export const drawMinion = (ctx: CanvasRenderingContext2D, m: Entity, time: number, reduceMotion = false) => {
  ctx.save();
  ctx.translate(m.pos.x, m.pos.y);

  const r = m.radius || 15;
  const art = m.monsterType && intrusionArt.minion[m.monsterType];
  const textured = Boolean(art && isArtReady(art));
  const [color, glint] = m.monsterType === 'TRIANGLE' ? ['#f45080', '#ffd3dc']
    : m.monsterType === 'CIRCLE' ? ['#23cb95', '#b0ffe5'] : ['#488dfa', '#b5eaff'];
  ctx.beginPath();

  const vertices = getMinionOutline(m);
  if (vertices) {
    ctx.rotate(getMinionRotation(m, time));
    ctx.moveTo(vertices[0].x * r, vertices[0].y * r);
    for (let i = 1; i < vertices.length; i++) ctx.lineTo(vertices[i].x * r, vertices[i].y * r);
    ctx.closePath();
  } else {
    ctx.arc(0, 0, r, 0, Math.PI * 2);
  }
  const phase = reduceMotion ? Math.PI / 3 : m.pos.x * 0.035 + m.pos.y * 0.022;
  if (art && textured) {
    ctx.save();
    if (m.monsterType !== 'TRIANGLE') ctx.clip();
    ctx.drawImage(art, -r, -r, r * 2, r * 2);
    ctx.restore();
    // Extend the baked reflections inward from the center of each shell.
    const inset = r * 0.065;
    const innerSize = (r - inset) * 2;
    const centerY = m.monsterType === 'TRIANGLE' ? r / 3 : 0;
    ctx.save();
    ctx.clip();
    ctx.globalCompositeOperation = 'screen';
    ctx.globalAlpha = 0.4;
    ctx.drawImage(art, -r + inset, -r + inset * (1 + centerY / r), innerSize, innerSize);
    ctx.restore();
  }
  if (!textured || m.monsterType !== 'TRIANGLE') {
    outlineCrystal(ctx, 0, 0, r, color, glint, textured ? 1 : 2.3);
  }
  const remaining = m.lastShootTime;
  if (remaining !== undefined && remaining <= 500 && remaining >= 0) {
    drawCrystalAttackGlint(ctx, r, color, glint, remaining, reduceMotion);
  }
  if (!textured || !reduceMotion) {
    paintCrystal(ctx, 0, 0, r, color, glint, phase, m.monsterType === 'CIRCLE', 0.75, textured);
  }
  ctx.restore();
};

export const drawFullscreenHalo = (ctx: CanvasRenderingContext2D, width: number, height: number, pulseFactor: number) => {
  ctx.save();
  const haloSize = 18 + pulseFactor * 8;
  const haloColor = `rgba(82, 179, 255, ${0.08 + pulseFactor * 0.05})`;
  const transparentEdge = 'rgba(82, 179, 255, 0)';
  
  let grad = ctx.createLinearGradient(0, 0, 0, haloSize);
  grad.addColorStop(0, haloColor);
  grad.addColorStop(1, transparentEdge);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, haloSize);
  
  grad = ctx.createLinearGradient(0, height, 0, height - haloSize);
  grad.addColorStop(0, haloColor);
  grad.addColorStop(1, transparentEdge);
  ctx.fillStyle = grad;
  ctx.fillRect(0, height - haloSize, width, height);
  
  grad = ctx.createLinearGradient(0, 0, haloSize, 0);
  grad.addColorStop(0, haloColor);
  grad.addColorStop(1, transparentEdge);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, haloSize, height);
  
  grad = ctx.createLinearGradient(width, 0, width - haloSize, 0);
  grad.addColorStop(0, haloColor);
  grad.addColorStop(1, transparentEdge);
  ctx.fillStyle = grad;
  ctx.fillRect(width - haloSize, 0, haloSize, height);
  ctx.restore();
};

export const drawBurstBar = (
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  progress: number,
  remainingMs: number
) => {
  const radius = 32;
  const segmentCount = 8;
  const start = Math.PI * 0.9;
  const span = Math.PI * 1.2;
  const segmentSpan = span / segmentCount;
  const gap = 0.065;
  const progressEnd = start + span * Math.max(0, Math.min(1, progress / 100));
  const isActive = remainingMs > 0;
  const isReady = !isActive && progress >= 100;
  const progressColor = isActive ? 'rgba(255, 189, 86, 0.84)' : isReady ? 'rgba(103, 232, 249, 0.78)' : 'rgba(123, 197, 255, 0.48)';
  const trackColor = 'rgba(116, 155, 194, 0.23)';

  ctx.save();
  ctx.lineWidth = isActive || isReady ? 3 : 2;
  ctx.lineCap = 'butt';
  for (let index = 0; index < segmentCount; index++) {
    const segmentStart = start + index * segmentSpan;
    const segmentEnd = segmentStart + segmentSpan - gap;
    ctx.strokeStyle = trackColor;
    ctx.beginPath();
    ctx.arc(x, y, radius, segmentStart, segmentEnd);
    ctx.stroke();

    if (progressEnd > segmentStart) {
      ctx.strokeStyle = progressColor;
      ctx.beginPath();
      ctx.arc(x, y, radius, segmentStart, Math.min(segmentEnd, progressEnd));
      ctx.stroke();
    }
  }

  if (isActive || isReady) {
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '600 12px Inter, "Microsoft JhengHei", sans-serif';
    ctx.fillStyle = isActive ? '#fff1a6' : '#c8efff';
    ctx.shadowColor = 'rgba(4, 13, 30, 0.95)';
    ctx.shadowBlur = 3;
    ctx.fillText(isActive ? '爆裂中' : '爆裂就緒', x, y + 19);

    if (isActive) {
      const seconds = (Math.ceil(remainingMs / 100) / 10).toFixed(1);
      ctx.font = '600 10px "JetBrains Mono", monospace';
      ctx.fillText(`${seconds}s`, x, y + 33);
    } else {
      ctx.lineWidth = 1.25;
      ctx.lineJoin = 'round';
      ctx.strokeStyle = 'rgba(156, 230, 255, 0.85)';
      ctx.beginPath();
      ctx.moveTo(x - 5, y + 29);
      ctx.lineTo(x, y + 33);
      ctx.lineTo(x + 5, y + 29);
      ctx.moveTo(x - 5, y + 34);
      ctx.lineTo(x, y + 38);
      ctx.lineTo(x + 5, y + 34);
      ctx.stroke();
    }
  }
  ctx.restore();
};

export const drawRingEffect = (ctx: CanvasRenderingContext2D, eff: Effect, quiet = false) => {
  ctx.save();
  const opacity = Math.min(1, Math.max(0, eff.life));
  const expansionFactor = quiet ? 0.66 : Math.pow(1 - opacity, 0.7);
  const currentSize = expansionFactor * eff.size;
  
  ctx.beginPath();
  ctx.arc(eff.pos.x, eff.pos.y, currentSize, 0, Math.PI * 2);
  ctx.strokeStyle = eff.color;
  ctx.lineWidth = 2; 
  ctx.globalAlpha = opacity * (quiet ? 0.65 : 1);
  ctx.stroke();
  ctx.restore();
};

export const drawEnergyShard = (ctx: CanvasRenderingContext2D, effect: Effect, reduced: boolean) => {
  const width = effect.size * 0.38;
  const length = effect.size * (reduced ? 0.8 : 1.5);
  ctx.save();
  ctx.translate(effect.pos.x, effect.pos.y);
  ctx.rotate(Math.atan2(effect.vel.y, effect.vel.x));
  ctx.globalAlpha = Math.min(1, effect.life);
  ctx.fillStyle = effect.color;
  ctx.beginPath();
  ctx.moveTo(length * 0.55, 0);
  ctx.lineTo(-length * 0.1, -width);
  ctx.lineTo(-length, 0);
  ctx.lineTo(-length * 0.14, width * 0.72);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#fff3ff';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(length * 0.55, 0);
  ctx.lineTo(-length * 0.1, -width);
  ctx.stroke();
  ctx.restore();
};

export const drawQuantumShockwave = (ctx: CanvasRenderingContext2D, effect: Effect, reduced = false) => {
  const remaining = Math.max(0, Math.min(1, effect.life));
  const currentRadius = effect.size * (reduced ? 1 : 1 - 0.78 * remaining ** 3);
  const { x, y } = effect.pos;
  const flash = ctx.createRadialGradient(x, y, 0, x, y, currentRadius);
  flash.addColorStop(0, '#ffffff');
  flash.addColorStop(0.24, '#7cffff');
  flash.addColorStop(0.55, '#25a4ff9e');
  flash.addColorStop(1, '#1c63ff00');
  ctx.save();
  ctx.globalAlpha = remaining ** 2 * (reduced ? 0.28 : 0.88);
  ctx.fillStyle = flash;
  ctx.fillRect(x - currentRadius, y - currentRadius, currentRadius * 2, currentRadius * 2);

  ctx.globalAlpha = remaining;
  ctx.strokeStyle = '#58eaff';
  ctx.lineWidth = reduced ? 2.4 : 1.2 + remaining * 4.4;
  ctx.beginPath();
  ctx.arc(x, y, currentRadius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = '#efffff';
  ctx.lineWidth *= 0.38;
  ctx.stroke();

  ctx.strokeStyle = '#80aaff';
  const segments = reduced ? 4 : 12;
  for (let index = 0; index < segments; index++) {
    const start = index * Math.PI * 2 / segments;
    ctx.beginPath();
    ctx.arc(x, y, currentRadius * (0.82 + index % 3 * 0.045), start, start + 0.7 * Math.PI / segments);
    ctx.stroke();
  }
  ctx.restore();
};

export const drawBoss = (ctx: CanvasRenderingContext2D, boss: Boss, time: number, reduceMotion = false) => {
  ctx.save();
  
  const [color, glint] = boss.shape === BossShape.RECTANGLE ? ['#488dfa', '#b5eaff']
    : boss.shape === BossShape.CIRCLE ? ['#23cb95', '#b0ffe5']
    : boss.shape === BossShape.PENTAGON ? ['#a962ef', '#e9c7ff'] : ['#f45080', '#ffd3dc'];
  const { x, y } = boss.pos;
  const art = getBossShellArt(boss.shape);
  const textured = isArtReady(art);
  const halfWidth = boss.shape === BossShape.RECTANGLE ? boss.width! / 2 : boss.radius!;
  const bounds = getBossShellBounds(boss);
  ctx.beginPath();
  if (boss.shape === BossShape.RECTANGLE) {
    ctx.rect(x + bounds.left, y + bounds.top, bounds.width, bounds.height);
  } else if (boss.shape === BossShape.CIRCLE) {
    ctx.arc(x, y, bounds.width / 2, 0, Math.PI * 2);
  } else {
    const [first, ...rest] = getBossShellVertices(boss);
    ctx.moveTo(x + first.x, y + first.y);
    for (const vertex of rest) {
      ctx.lineTo(x + vertex.x, y + vertex.y);
    }
    ctx.closePath();
  }
  
  const phase = reduceMotion ? Math.PI / 3 : x * 0.022 + y * 0.016;
  if (textured) {
    ctx.save();
    if (boss.shape !== BossShape.TRIANGLE) ctx.clip();
    ctx.drawImage(art, x + bounds.left, y + bounds.top, bounds.width, bounds.height);
    ctx.restore();
  }
  if (!textured || boss.shape !== BossShape.TRIANGLE) {
    outlineCrystal(ctx, x, y, halfWidth, color, glint, textured ? 1 : 2.1);
  }
  if (!textured || !reduceMotion) {
    paintCrystal(ctx, x, y, halfWidth, color, glint, phase, boss.shape === BossShape.CIRCLE, 1.1, textured);
  }
  ctx.restore();

  const { radius, relPos } = boss.weakPoint;
  const weakX = x + relPos.x;
  const weakY = y + relPos.y;
  const breath = reduceMotion ? 0.5 : (1 - Math.cos(time * Math.PI * 2 / 1800)) / 2;
  const glowRadius = radius;
  const glow = ctx.createRadialGradient(weakX, weakY, 0, weakX, weakY, glowRadius);
  glow.addColorStop(0, '#fff5d6');
  glow.addColorStop(0.22, '#ffe4a4');
  glow.addColorStop(0.45, `rgba(255, 177, 106, ${0.30 + breath * 0.3})`);
  glow.addColorStop(1, '#ffae6600');
  ctx.save();
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(weakX, weakY, glowRadius, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
};

type FlightSample = { x: number; y: number; angle: number; length: number; reflected: boolean };

const flightSamples = new WeakMap<Entity, FlightSample>();

const drawFlightTrail = (ctx: CanvasRenderingContext2D, entity: Entity, radius: number, color: string, limit: number) => {
  const { x, y } = entity.pos;
  const reflected = Boolean(entity.isPlayerBullet);
  const sample = flightSamples.get(entity);
  if (!sample) {
    flightSamples.set(entity, { x, y, angle: 0, length: 0, reflected });
    return;
  }

  const dx = x - sample.x;
  const dy = y - sample.y;
  const distance = Math.hypot(dx, dy);
  const speed = Math.hypot(entity.vel.x, entity.vel.y);
  if (reflected !== sample.reflected || speed === 0) {
    sample.length = 0;
  } else if (distance > 0) {
    const angle = Math.atan2(dy, dx);
    const followsVelocity = dx * entity.vel.x + dy * entity.vel.y >= distance * speed * 0.94;
    const sameDirection = Math.cos(angle - sample.angle) >= 0.985;
    sample.length = followsVelocity && distance <= speed * 1.5
      ? Math.min(limit, distance + (sameDirection ? sample.length : 0))
      : 0;
    sample.angle = angle;
  }
  sample.x = x;
  sample.y = y;
  sample.reflected = reflected;
  if (sample.length <= radius) return;

  const dirX = Math.cos(sample.angle);
  const dirY = Math.sin(sample.angle);
  const endX = x - dirX * sample.length;
  const endY = y - dirY * sample.length;
  const width = radius * 0.39;
  const fade = ctx.createLinearGradient(endX, endY, x, y);
  fade.addColorStop(0, `rgb(${color} / 0)`);
  fade.addColorStop(1, `rgb(${color} / 0.7)`);
  ctx.fillStyle = fade;
  ctx.beginPath();
  ctx.moveTo(endX, endY);
  ctx.lineTo(x - dirY * width, y + dirX * width);
  ctx.lineTo(x + dirY * width, y - dirX * width);
  ctx.closePath();
  ctx.fill();
};

export const ballComboColors = { blue: '36 182 255', violet: '206 143 255', gold: '255 167 51' };
const comboEnergy = [ballComboColors.blue, '46 194 255', '53 207 255', '62 224 255', '101 243 255', ballComboColors.gold];
const entangledComboEnergy = ['175 105 255', '184 118 255', '195 130 255', ballComboColors.violet, '221 159 255', '255 136 221'];
const comboGlow = new WeakMap<Entity, { count: number; startedAt: number | null; firstOrbitDirection?: number }>();
let nextFirstOrbitDirection = 1;

interface BallAppearance {
  energy: string;
  rim: string;
  glassEdge: string;
  orbitScale: number;
}

export const drawBall = (
  ctx: CanvasRenderingContext2D, ball: Entity, time: number, reduceMotion: boolean,
  crowded = false, appearance?: BallAppearance,
) => {
  const radius = ball.radius ?? 0;
  if (!Number.isFinite(radius) || radius <= 0) return;

  const { x, y } = ball.pos;
  const combo = ball.bounceCount || 0;
  const tier = Math.min(5, Math.max(0, combo));
  const energy = appearance?.energy ?? (ball.isEntangled ? entangledComboEnergy : comboEnergy)[tier];
  const rim = appearance?.rim ?? (ball.isEntangled ? '#ead5ff' : combo >= 5 ? '#fff0ae' : '#c8f7ff');
  const orbitScale = appearance?.orbitScale ?? 1;
  ctx.save();
  if (!reduceMotion && !crowded && !appearance) drawFlightTrail(ctx, ball, radius, energy, Math.min(radius * 2.8, 24));

  const glow = comboGlow.get(ball) ?? { count: combo, startedAt: null };
  if (combo !== glow.count) {
    glow.startedAt = combo > glow.count && combo <= 5 ? time : null;
    glow.count = combo;
  }
  comboGlow.set(ball, glow);

  if (tier > 0) {
    const haloRadius = radius + (tier === 5 ? 8 : 2 + tier) * orbitScale;
    const halo = ctx.createRadialGradient(x, y, radius * 0.9, x, y, haloRadius);
    halo.addColorStop(0, `rgb(${energy} / ${tier === 5 ? 0.58 : 0.21 + tier * 0.065})`);
    halo.addColorStop(1, `rgb(${energy} / 0)`);
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(x, y, haloRadius, 0, Math.PI * 2);
    ctx.fill();
  }

  if (!reduceMotion && !crowded && glow.startedAt !== null) {
    const progress = (time - glow.startedAt) / (tier === 5 ? 260 : 170);
    if (progress >= 0 && progress < 1) {
      const spread = tier === 5 ? 11 : 5 + tier;
      const ringRadius = radius + (1.5 + spread * progress) * orbitScale;
      ctx.strokeStyle = `rgb(${energy} / ${(1 - progress) * (tier === 5 ? 0.95 : 0.72)})`;
      ctx.lineWidth = tier === 5 ? 2 : 1.2;
      ctx.beginPath();
      ctx.arc(x, y, ringRadius, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  ctx.shadowColor = `rgb(${energy} / 0.72)`;
  ctx.shadowBlur = appearance ? 0 : Math.min(radius * (tier === 5 ? 2 : 1.1 + tier * 0.13), 16);
  ctx.strokeStyle = rim;
  ctx.lineWidth = Math.min(radius * (tier === 5 ? 0.25 : 0.17), tier === 5 ? 1.5 : 1.1);

  if (ball.isTemporary) {
    ctx.beginPath();
    ctx.arc(x, y, radius - ctx.lineWidth / 2, 0, Math.PI * 2);
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = `rgb(${energy} / 0.95)`;
    ctx.beginPath();
    ctx.arc(x, y, radius * 0.58, Math.PI * 0.15, Math.PI * 0.85);
    ctx.moveTo(x + Math.cos(Math.PI * 1.15) * radius * 0.58, y + Math.sin(Math.PI * 1.15) * radius * 0.58);
    ctx.arc(x, y, radius * 0.58, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
  } else {
    const glass = ctx.createRadialGradient(x, y, 0, x, y, radius);
    glass.addColorStop(0, '#f7ffff');
    glass.addColorStop(0.27, rim);
    glass.addColorStop(0.68, `rgb(${energy})`);
    glass.addColorStop(1, appearance?.glassEdge ?? (ball.isEntangled ? '#6733bb' : combo >= 5 ? '#a34513' : '#124f9f'));
    ctx.fillStyle = glass;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.beginPath();
    ctx.arc(x, y, radius - ctx.lineWidth / 2, 0, Math.PI * 2);
    ctx.stroke();
  }

  if (ball.isEntangled) drawEntangledMarks(ctx, ball, radius);
  if (tier === 1 && glow.firstOrbitDirection === undefined) {
    glow.firstOrbitDirection = nextFirstOrbitDirection;
    nextFirstOrbitDirection *= -1;
  }
  if (tier > 0) {
    const innerSpeed = 0.010 * (tier === 1 ? glow.firstOrbitDirection ?? 1 : 1);
    drawElectronOrbit(ctx, x, y, radius + 4 * orbitScale, 0, Math.min(2, tier),
      reduceMotion ? 0 : time, 0, innerSpeed, energy, rim, tier === 5, !appearance);
    for (let index = 0; index < tier - 2; index++) {
      const tilt = (index - 1) * Math.PI / 3;
      drawElectronOrbit(ctx, x, y, radius + (10 + index) * orbitScale, tilt, 1,
        reduceMotion ? 0 : time, 0.5 + index * 2, (0.0065 + index * 0.0011) * (index % 2 === 0 ? -1 : 1),
        energy, rim, tier === 5, !appearance);
    }
  }
  ctx.restore();
};

const drawElectronOrbit = (
  ctx: CanvasRenderingContext2D, x: number, y: number, width: number, tilt: number,
  count: number, time: number, phaseOffset: number, speed: number, energy: string, rim: string, charged: boolean,
  softGlow: boolean,
) => {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  const height = width * 0.72;
  ctx.shadowBlur = 0;
  ctx.strokeStyle = `rgb(${energy} / ${charged ? 0.32 : 0.2})`;
  ctx.lineWidth = 0.7;
  ctx.beginPath();
  ctx.ellipse(0, 0, width, height, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.shadowColor = `rgb(${energy} / 0.85)`;
  ctx.shadowBlur = softGlow ? (charged ? 5 : 3) : 0;
  ctx.fillStyle = rim;
  for (let index = 0; index < count; index++) {
    const angularSpeed = index === 1 ? -(speed + 0.0019) : speed;
    const phase = phaseOffset - Math.PI / 2 + index * Math.PI + time * angularSpeed;
    ctx.beginPath();
    ctx.arc(Math.cos(phase) * width, Math.sin(phase) * height, charged ? 1.65 : 1.35, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
};

export const drawProjectile = (ctx: CanvasRenderingContext2D, bullet: Entity, reduceMotion: boolean) => {
  const radius = bullet.radius ?? 0;
  if (!Number.isFinite(radius) || radius <= 0) return;

  const reflected = Boolean(bullet.isPlayerBullet);
  const energy = reflected ? '255 173 43' : '255 57 107';
  const rimWidth = Math.min(radius * 0.17, 1);
  const tip = radius - rimWidth / 2;
  ctx.save();
  if (!reduceMotion) drawFlightTrail(ctx, bullet, radius, energy, Math.min(radius * 3, 18));

  ctx.translate(bullet.pos.x, bullet.pos.y);
  ctx.rotate(Math.atan2(bullet.vel.y, bullet.vel.x));
  ctx.shadowColor = `rgb(${energy} / 0.7)`;
  ctx.shadowBlur = Math.min(radius * 1.2, 8);
  ctx.strokeStyle = reflected ? '#fff0a1' : '#ffc2cf';
  ctx.fillStyle = reflected ? '#b75a10' : '#e62b60';
  ctx.lineWidth = rimWidth;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(tip, 0);
  if (reflected) {
    ctx.lineTo(-tip * 0.62, tip * 0.72);
    ctx.lineTo(-tip * 0.23, 0);
    ctx.lineTo(-tip * 0.62, -tip * 0.72);
  } else {
    ctx.lineTo(-tip * 0.16, tip * 0.7);
    ctx.lineTo(-tip, 0);
    ctx.lineTo(-tip * 0.16, -tip * 0.7);
  }
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.stroke();

  ctx.fillStyle = reflected ? '#fff2b7' : '#fff0f4';
  ctx.beginPath();
  ctx.moveTo(tip * 0.76, 0);
  ctx.lineTo(-tip * 0.03, -tip * 0.38);
  ctx.lineTo(tip * 0.04, 0);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
};

const drawThreeSliceHorizontal = (
  ctx: CanvasRenderingContext2D,
  image: HTMLImageElement,
  endSourceWidth: number,
  x: number,
  y: number,
  width: number,
  height: number
) => {
  const sw = image.naturalWidth;
  const sh = image.naturalHeight;
  const endW = Math.min(width * 0.4, endSourceWidth * (height / sh));
  const midSourceW = Math.max(1, sw - endSourceWidth * 2);
  ctx.drawImage(image, 0, 0, endSourceWidth, sh, x, y, endW, height);
  ctx.drawImage(image, endSourceWidth, 0, midSourceW, sh, x + endW, y, Math.max(0, width - endW * 2), height);
  ctx.drawImage(image, sw - endSourceWidth, 0, endSourceWidth, sh, x + width - endW, y, endW, height);
};

const traceChamferRect = (
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  cut: number
) => {
  ctx.beginPath();
  ctx.moveTo(x + cut, y);
  ctx.lineTo(x + w - cut, y);
  ctx.lineTo(x + w, y + cut);
  ctx.lineTo(x + w, y + h - cut);
  ctx.lineTo(x + w - cut, y + h);
  ctx.lineTo(x + cut, y + h);
  ctx.lineTo(x, y + h - cut);
  ctx.lineTo(x, y + cut);
  ctx.closePath();
};

const tracePointedTrack = (
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  tip: number
) => {
  const midY = y + h / 2;
  ctx.beginPath();
  ctx.moveTo(x + tip, y);
  ctx.lineTo(x + w - tip, y);
  ctx.lineTo(x + w, midY);
  ctx.lineTo(x + w - tip, y + h);
  ctx.lineTo(x + tip, y + h);
  ctx.lineTo(x, midY);
  ctx.closePath();
};

const bossHpAnimations = new WeakMap<Boss, { enteredAt: number; ratio: number; from: number; hitAt: number }>();
let bossHpFrameRaster: HTMLCanvasElement | undefined;

const getBossHpFrameRaster = (width: number, height: number) => {
  if (bossHpFrameRaster?.width === width && bossHpFrameRaster.height === height) return bossHpFrameRaster;

  // 多段縮圖保留細斜線，避免高解析度外框一次縮到十幾個像素高。
  let source: HTMLImageElement | HTMLCanvasElement = bossHpFrameArt;
  let sourceW = bossHpFrameArt.naturalWidth;
  let sourceH = bossHpFrameArt.naturalHeight;
  while (sourceW !== width || sourceH !== height) {
    const raster = document.createElement('canvas');
    raster.width = Math.max(width, Math.ceil(sourceW / 2));
    raster.height = Math.max(height, Math.ceil(sourceH / 2));
    const rasterContext = raster.getContext('2d');
    if (!rasterContext) return bossHpFrameArt;
    rasterContext.imageSmoothingQuality = 'high';
    rasterContext.drawImage(source, 0, 0, raster.width, raster.height);
    source = raster;
    sourceW = raster.width;
    sourceH = raster.height;
    if (sourceW === width && sourceH === height) bossHpFrameRaster = raster;
  }
  return source;
};

export const drawBossHpBar = (
  ctx: CanvasRenderingContext2D,
  boss: Boss,
  canvasWidth: number,
  time: number,
  reduceMotion: boolean
) => {
  const ratio = Math.max(0, Math.min(1, boss.hp / Math.max(1, boss.maxHp)));
  let trail = bossHpAnimations.get(boss);
  if (!trail || time < trail.hitAt) {
    trail = { enteredAt: time, ratio, from: ratio, hitAt: time };
    bossHpAnimations.set(boss, trail);
  }
  if (reduceMotion || ratio > trail.ratio) {
    trail.ratio = ratio;
    trail.from = ratio;
    trail.hitAt = time;
  }
  const trailAt = (state: NonNullable<typeof trail>) => {
    const progress = Math.max(0, Math.min(1, (time - state.hitAt - 85) / 390));
    return state.ratio + (state.from - state.ratio) * (1 - progress) ** 2;
  };
  if (ratio < trail.ratio) {
    trail.from = trailAt(trail);
    trail.ratio = ratio;
    trail.hitAt = time;
  }
  const trailingRatio = trailAt(trail);
  const barW = Math.min(canvasWidth - 124, 280);
  const barH = Math.round(barW * 0.08);
  const x = (canvasWidth - barW) / 2;
  const lift = 6 * Math.max(0, Math.min(1, (canvasWidth - 320) / 70));
  const y = 40 - Math.round(lift);

  const entryProgress = reduceMotion ? 1 : Math.min(1, (time - trail.enteredAt) / 320);
  const opening = 1 - (1 - Math.max(0, entryProgress)) ** 3;
  const capW = barW * 0.148;
  const trackW = barW - capW * 2;
  const revealedW = trackW * opening;
  const revealX = (canvasWidth - revealedW) / 2;

  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  if (artReady(bossHpFrameArt)) {
    const art = getBossHpFrameRaster(barW, barH);
    if (opening === 1) {
      ctx.drawImage(art, x, y, barW, barH);
    } else {
      const sourceW = art.width;
      const sourceH = art.height;
      const sourceCapW = sourceW * capW / barW;
      ctx.save();
      ctx.beginPath();
      ctx.rect(revealX, y, revealedW, barH);
      ctx.clip();
      ctx.drawImage(art, x, y, barW, barH);
      ctx.restore();
      // 左右端件只平移，中央直接顯露原畫面。
      ctx.drawImage(art, 0, 0, sourceCapW, sourceH, revealX - capW, y, capW, barH);
      ctx.drawImage(art, sourceW - sourceCapW, 0, sourceCapW, sourceH, revealX + revealedW, y, capW, barH);
    }
  } else {
    const fallbackW = revealedW + barW * 0.176;
    tracePointedTrack(ctx, (canvasWidth - fallbackW) / 2, y + barH * 0.18, fallbackW, barH * 0.64, 8);
    ctx.fillStyle = 'rgba(10, 24, 41, 0.9)';
    ctx.fill();
    ctx.strokeStyle = '#80b7ee';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  // 內槽血量填充（保留外框端件與上下邊框）
  const trackX = x + capW;
  const trackY = y + barH * 0.295;
  const trackH = barH * 0.41;

  ctx.save();
  if (opening < 1) {
    ctx.beginPath();
    ctx.rect(revealX, trackY, revealedW, trackH);
    ctx.clip();
  }
  tracePointedTrack(ctx, trackX, trackY, trackW, trackH, trackH * 0.42);
  ctx.clip();

  if (trailingRatio > ratio) {
    ctx.fillStyle = '#ffd1b8';
    ctx.fillRect(trackX + trackW * ratio, trackY, trackW * (trailingRatio - ratio), trackH);
  }

  if (ratio > 0) {
    const fillW = trackW * ratio;
    const fillGrad = ctx.createLinearGradient(trackX, 0, trackX + trackW, 0);
    fillGrad.addColorStop(0, '#a81f4e');
    fillGrad.addColorStop(0.55, '#ec345a');
    fillGrad.addColorStop(1, '#ff9690');
    ctx.fillStyle = fillGrad;
    ctx.fillRect(trackX, trackY, fillW, trackH);

    if (!reduceMotion) {
      const shineHalfWidth = 24;
      const highlightX = trackX - shineHalfWidth + ((time % 2300) / 2300) * (trackW + shineHalfWidth * 2);
      const shine = ctx.createLinearGradient(highlightX - shineHalfWidth, 0, highlightX + shineHalfWidth, 0);
      shine.addColorStop(0, 'rgba(255, 230, 225, 0)');
      shine.addColorStop(0.5, 'rgba(255, 230, 225, 0.32)');
      shine.addColorStop(1, 'rgba(255, 230, 225, 0)');
      ctx.fillStyle = shine;
      ctx.fillRect(trackX, trackY, fillW, trackH);
    }

    // 內槽刻度線
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
    ctx.lineWidth = 1;
    for (let i = 1; i < 10; i++) {
      const tx = trackX + (trackW * i) / 10;
      ctx.beginPath();
      ctx.moveTo(tx, trackY + trackH * 0.62);
      ctx.lineTo(tx, trackY + trackH);
      ctx.stroke();
    }

    // 血量切點白熱斜邊
    if (ratio < 0.995) {
      const cutX = trackX + fillW;
      ctx.strokeStyle = 'rgba(255, 244, 246, 0.92)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cutX - 2, trackY + trackH);
      ctx.lineTo(cutX + 2, trackY);
      ctx.stroke();
    }
  }
  ctx.restore();

  // 共用 Boss 徽記（置中於血條上緣）
  if (artReady(bossCrestArt)) {
    const crestW = 30;
    const crestH = Math.round(crestW * (597 / 944));
    ctx.drawImage(bossCrestArt, canvasWidth / 2 - crestW / 2, y - crestH * 0.55, crestW, crestH);
  }

  ctx.restore();
};

export const drawBossIncomingWarning = (
  ctx: CanvasRenderingContext2D,
  canvasWidth: number,
  canvasHeight: number,
  time: number,
  phaseStepsLeft: number,
  reduceMotion = false
) => {
  const fadeSteps = 24; // 固定每秒 60 步，最後約 0.4 秒淡出。
  const opacity = Math.min(1, Math.max(0, (phaseStepsLeft - 1) / fadeSteps));
  const pulse = reduceMotion ? 1 : 0.77 + 0.23 * Math.cos(time * 0.012);
  const bannerW = Math.min(canvasWidth - 28, 368);
  const bannerH = 114;
  const x = (canvasWidth - bannerW) / 2;
  const y = Math.round(canvasHeight * 0.46 - bannerH / 2);

  ctx.save();
  ctx.globalAlpha *= opacity;

  // 全幅左右邊緣紅色警示脈衝
  const edgeW = Math.min(44, canvasWidth * 0.12);
  const leftGlow = ctx.createLinearGradient(0, 0, edgeW, 0);
  leftGlow.addColorStop(0, `rgba(195, 63, 69, ${0.42 * pulse})`);
  leftGlow.addColorStop(1, 'rgba(195, 63, 69, 0)');
  ctx.fillStyle = leftGlow;
  ctx.fillRect(0, 0, edgeW, canvasHeight);

  const rightGlow = ctx.createLinearGradient(canvasWidth, 0, canvasWidth - edgeW, 0);
  rightGlow.addColorStop(0, `rgba(195, 63, 69, ${0.42 * pulse})`);
  rightGlow.addColorStop(1, 'rgba(195, 63, 69, 0)');
  ctx.fillStyle = rightGlow;
  ctx.fillRect(canvasWidth - edgeW, 0, edgeW, canvasHeight);

  const midY = y + bannerH / 2;

  // 沿用正式紅色三段切片外框（未就緒時以程式雙層斜角紅框備援）
  if (artReady(bossWarningFrameArt) && bossWarningFrameArt.naturalWidth > 180) {
    ctx.save();
    ctx.globalAlpha *= pulse;
    drawThreeSliceHorizontal(ctx, bossWarningFrameArt, 72, x, y, bannerW, bannerH);
    ctx.restore();
  } else {
    traceChamferRect(ctx, x + 4, midY - 27, bannerW - 8, 54, 12);
    ctx.fillStyle = 'rgba(55, 8, 15, 0.85)';
    ctx.fill();
    ctx.strokeStyle = `rgba(255, 138, 135, ${pulse})`;
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  // 共用 Boss 徽記（置中於橫幅上緣）
  if (artReady(bossCrestArt)) {
    const crestW = 54;
    const crestH = Math.round(crestW * (597 / 944));
    ctx.drawImage(bossCrestArt, canvasWidth / 2 - crestW / 2, midY - 28 - crestH * 0.85, crestW, crestH);
  }

  // 警示文字
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ff8a87';
  ctx.font = '700 11px "JetBrains Mono", monospace';
  ctx.fillText('WARNING', canvasWidth / 2, midY - 10);

  const titleSize = bannerW < 310 ? 15 : 18;
  ctx.fillStyle = '#edf4ff';
  ctx.font = `900 ${titleSize}px "JetBrains Mono", monospace`;
  ctx.shadowColor = 'rgba(244, 63, 94, 0.65)';
  ctx.shadowBlur = 10;
  ctx.fillText('CRITICAL THREAT: BOSS', canvasWidth / 2, midY + 10);

  ctx.restore();
};
