
import { Boss, BossShape, Player, Entity, Effect } from './types';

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
const healthFrame = loadArt(new URL('./img/battle-hp-frame.png', import.meta.url));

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
  reduceMotion: boolean
) => {
  const { pos, attrs, invincibilityTimer } = player;
  const { hitboxWidth } = attrs;
  const isBurst = burstRemaining > 0;
  const isProtected = invincibilityTimer > 0 && !isBurst;
  const pulse = reduceMotion ? 1 : 0.88 + 0.12 * Math.sin(time * 0.008);
  const coreTone = isBurst ? paddleCoreTones.burstCore : isProtected ? paddleCoreTones.protectedCore : paddleCoreTones.core;
  const coreGlow = (isBurst ? 13 : isProtected ? 12 : 0) * pulse;

  drawPaddleProjection(ctx, player, isBurst, pulse);
  drawPaddleCore(ctx, pos.x - hitboxWidth / 2, pos.y - paddleCoreHeight / 2, hitboxWidth, paddleCoreHeight, coreTone, coreGlow);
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

export const drawBurstIllustration = (ctx: CanvasRenderingContext2D, width: number, height: number, img: HTMLImageElement, progress: number) => {
  ctx.save();
  
  const targetH = 130;
  const targetW = width;
  const targetY = height - targetH; 
  
  const sX = 0;
  const sY = 50;
  const sW = img.width;
  const sH = 200; 

  const scaleX = targetW / sW;
  const scaleY = targetH / sH;
  const scale = Math.max(scaleX, scaleY);
  
  const drawW = sW * scale;
  const drawH = sH * scale;
  const drawX = (targetW - drawW) / 2;
  const drawY = targetY + (targetH - drawH) / 2;

  const alphaBase = progress > 0.1 ? 0.85 : (progress / 0.1) * 0.85;
  ctx.globalAlpha = alphaBase;
  
  ctx.beginPath();
  ctx.rect(0, targetY, targetW, targetH);
  ctx.clip(); 
  
  ctx.drawImage(img, sX, sY, sW, sH, drawX, drawY, drawW, drawH);

  ctx.globalCompositeOperation = 'destination-out';
  const fadeHeight = 45;
  const grad = ctx.createLinearGradient(0, targetY, 0, targetY + fadeHeight);
  grad.addColorStop(0, 'rgba(0,0,0,1)'); 
  grad.addColorStop(1, 'rgba(0,0,0,0)'); 
  ctx.fillStyle = grad;
  ctx.fillRect(0, targetY, targetW, fadeHeight);
  
  ctx.restore();
};

export const drawMinion = (ctx: CanvasRenderingContext2D, m: Entity, time: number) => {
  ctx.save();
  ctx.translate(m.pos.x, m.pos.y);
  
  if (m.hitFlashTimer && m.hitFlashTimer > 0) ctx.filter = 'brightness(8)';
  if (m.lastShootTime && m.lastShootTime < 500) {
    ctx.filter = 'brightness(3) saturate(0)';
  }

  let color = '#3b82f6'; 
  if (m.monsterType === 'TRIANGLE') color = '#f43f5e'; 
  if (m.monsterType === 'CIRCLE') color = '#10b981'; 
  
  ctx.shadowBlur = 15;
  ctx.shadowColor = color;
  ctx.strokeStyle = color;
  ctx.lineWidth = 3;

  const r = m.radius || 15;

  if (m.monsterType === 'SQUARE') {
    ctx.rotate(time * 0.001);
    ctx.strokeRect(-r, -r, r * 2, r * 2);
  } else if (m.monsterType === 'TRIANGLE') {
    ctx.rotate(time * 0.005);
    ctx.beginPath();
    ctx.moveTo(0, -r);
    ctx.lineTo(r, r);
    ctx.lineTo(-r, r);
    ctx.closePath();
    ctx.stroke();
  } else if (m.monsterType === 'CIRCLE') {
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.5, 0, Math.PI * 2);
    ctx.setLineDash([4, 4]);
    ctx.stroke();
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

export const drawRingEffect = (ctx: CanvasRenderingContext2D, eff: Effect) => {
  ctx.save();
  const expansionFactor = Math.pow(1 - eff.life, 0.7); 
  const currentSize = expansionFactor * eff.size;
  
  ctx.beginPath();
  ctx.arc(eff.pos.x, eff.pos.y, currentSize, 0, Math.PI * 2);
  ctx.strokeStyle = eff.color;
  ctx.lineWidth = 2; 
  ctx.globalAlpha = eff.life;
  ctx.stroke();
  ctx.restore();
};

export const drawQuantumShockwave = (ctx: CanvasRenderingContext2D, eff: Effect) => {
  ctx.save();
  const progress = 1 - eff.life;
  const currentRadius = eff.size * (0.2 + 0.8 * Math.pow(progress, 0.5));
  
  ctx.beginPath();
  ctx.arc(eff.pos.x, eff.pos.y, currentRadius * 0.3, 0, Math.PI * 2);
  ctx.fillStyle = `rgba(255, 255, 255, ${eff.life * 0.8})`;
  ctx.fill();
  
  ctx.beginPath();
  ctx.arc(eff.pos.x, eff.pos.y, currentRadius, 0, Math.PI * 2);
  ctx.strokeStyle = `rgba(0, 242, 255, ${eff.life})`;
  ctx.lineWidth = 4 * eff.life;
  ctx.stroke();

  for(let i=0; i<3; i++) {
    const ang = progress * 10 + i * (Math.PI*2/3);
    ctx.beginPath();
    ctx.arc(eff.pos.x + Math.cos(ang)*currentRadius, eff.pos.y + Math.sin(ang)*currentRadius, 3 * eff.life, 0, Math.PI*2);
    ctx.fillStyle = '#fbbf24';
    ctx.fill();
  }
  
  ctx.restore();
};

export const drawBoss = (ctx: CanvasRenderingContext2D, boss: Boss, time: number) => {
  ctx.save();
  if (boss.hitFlashTimer && boss.hitFlashTimer > 0) ctx.filter = 'brightness(8)';
  
  let mainColor = '#f43f5e'; 
  if (boss.shape === BossShape.RECTANGLE) mainColor = '#3b82f6';
  if (boss.shape === BossShape.CIRCLE) mainColor = '#10b981';
  if (boss.shape === BossShape.PENTAGON) mainColor = '#a855f7';

  ctx.shadowBlur = 25; 
  ctx.shadowColor = mainColor; 
  ctx.fillStyle = `${mainColor}33`; 
  ctx.strokeStyle = mainColor; 
  ctx.lineWidth = 5;
  
  if (boss.shape === BossShape.RECTANGLE) {
    ctx.strokeRect(boss.pos.x - boss.width!/2, boss.pos.y - boss.height!/2, boss.width!, boss.height!);
    ctx.fillRect(boss.pos.x - boss.width!/2, boss.pos.y - boss.height!/2, boss.width!, boss.height!);
  } else if (boss.shape === BossShape.CIRCLE) {
    ctx.beginPath(); ctx.arc(boss.pos.x, boss.pos.y, boss.radius!, 0, Math.PI*2); ctx.stroke(); ctx.fill();
  } else if (boss.shape === BossShape.TRIANGLE) {
    ctx.beginPath(); ctx.moveTo(boss.pos.x, boss.pos.y-70); ctx.lineTo(boss.pos.x+70, boss.pos.y+50); ctx.lineTo(boss.pos.x-70, boss.pos.y+50); ctx.closePath(); ctx.stroke(); ctx.fill();
  } else if (boss.shape === BossShape.PENTAGON) {
    const sides = 5;
    const radius = 75;
    ctx.beginPath();
    for (let i = 0; i < sides; i++) {
        const angle = (i * 2 * Math.PI) / sides - Math.PI / 2;
        const x = boss.pos.x + radius * Math.cos(angle);
        const y = boss.pos.y + radius * Math.sin(angle);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.stroke();
    ctx.fill();
  }
  
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  ctx.shadowBlur = 30; ctx.shadowColor = '#fbbf24';
  const isBursting = boss.burstFireCount && boss.burstFireCount > 0;
  const pulseSpeed = isBursting ? 0.04 : 0.015;
  const pulse = 0.5 + Math.sin(time * pulseSpeed) * 0.3;
  ctx.fillStyle = `rgba(251, 191, 36, ${pulse})`;
  ctx.beginPath();
  ctx.arc(boss.pos.x + boss.weakPoint.relPos.x, boss.pos.y + boss.weakPoint.relPos.y, boss.weakPoint.radius, 0, Math.PI*2);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(boss.pos.x + boss.weakPoint.relPos.x, boss.pos.y + boss.weakPoint.relPos.y, boss.weakPoint.radius * 0.5, 0, Math.PI*2);
  ctx.fill();
  ctx.restore();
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

const comboEnergy = ['36 182 255', '46 194 255', '53 207 255', '62 224 255', '101 243 255', '255 167 51'];
const entangledComboEnergy = ['175 105 255', '184 118 255', '195 130 255', '206 143 255', '221 159 255', '255 136 221'];
const comboGlow = new WeakMap<Entity, { count: number; startedAt: number | null }>();

export const drawBall = (ctx: CanvasRenderingContext2D, ball: Entity, time: number, reduceMotion: boolean) => {
  const radius = ball.radius ?? 0;
  if (!Number.isFinite(radius) || radius <= 0) return;

  const { x, y } = ball.pos;
  const combo = ball.bounceCount || 0;
  const tier = Math.min(5, Math.max(0, combo));
  const energy = (ball.isEntangled ? entangledComboEnergy : comboEnergy)[tier];
  const rim = ball.isEntangled ? '#ead5ff' : combo >= 5 ? '#fff0ae' : '#c8f7ff';
  ctx.save();
  if (!reduceMotion) drawFlightTrail(ctx, ball, radius, energy, Math.min(radius * 2.8, 24));

  const glow = comboGlow.get(ball) ?? { count: combo, startedAt: null };
  if (combo !== glow.count) {
    glow.startedAt = combo > glow.count && combo <= 5 ? time : null;
    glow.count = combo;
  }
  comboGlow.set(ball, glow);

  if (tier > 0) {
    const haloRadius = radius + (tier === 5 ? 8 : 2 + tier);
    const halo = ctx.createRadialGradient(x, y, radius * 0.9, x, y, haloRadius);
    halo.addColorStop(0, `rgb(${energy} / ${tier === 5 ? 0.58 : 0.21 + tier * 0.065})`);
    halo.addColorStop(1, `rgb(${energy} / 0)`);
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(x, y, haloRadius, 0, Math.PI * 2);
    ctx.fill();
  }

  if (!reduceMotion && glow.startedAt !== null) {
    const progress = (time - glow.startedAt) / (tier === 5 ? 260 : 170);
    if (progress >= 0 && progress < 1) {
      const spread = tier === 5 ? 11 : 5 + tier;
      const ringRadius = radius + 1.5 + spread * progress;
      ctx.strokeStyle = `rgb(${energy} / ${(1 - progress) * (tier === 5 ? 0.95 : 0.72)})`;
      ctx.lineWidth = tier === 5 ? 2 : 1.2;
      ctx.beginPath();
      ctx.arc(x, y, ringRadius, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  ctx.shadowColor = `rgb(${energy} / 0.72)`;
  ctx.shadowBlur = Math.min(radius * (tier === 5 ? 2 : 1.1 + tier * 0.13), 16);
  ctx.strokeStyle = rim;
  ctx.lineWidth = Math.min(radius * (tier === 5 ? 0.25 : 0.17), tier === 5 ? 1.5 : 1.1);

  if (ball.isTemporary) {
    ctx.beginPath();
    ctx.arc(x, y, radius - ctx.lineWidth / 2, 0, Math.PI * 2);
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = `rgb(${energy} / 0.95)`;
    ctx.beginPath();
    ctx.arc(x, y, radius * 0.58, 0, Math.PI * 2);
    ctx.stroke();
  } else {
    const glass = ctx.createRadialGradient(x, y, 0, x, y, radius);
    glass.addColorStop(0, '#f7ffff');
    glass.addColorStop(0.27, rim);
    glass.addColorStop(0.68, `rgb(${energy})`);
    glass.addColorStop(1, ball.isEntangled ? '#6733bb' : combo >= 5 ? '#a34513' : '#124f9f');
    ctx.fillStyle = glass;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.beginPath();
    ctx.arc(x, y, radius - ctx.lineWidth / 2, 0, Math.PI * 2);
    ctx.stroke();
  }

  if (tier > 0) {
    drawElectronOrbit(ctx, x, y, radius + 4, 0, Math.min(2, tier),
      reduceMotion ? 0 : time, 0, 0.010, energy, rim, tier === 5);
    for (let index = 0; index < tier - 2; index++) {
      const tilt = (index - 1) * Math.PI / 3;
      drawElectronOrbit(ctx, x, y, radius + 10 + index, tilt, 1,
        reduceMotion ? 0 : time, 0.5 + index * 2, 0.0065 + index * 0.0011, energy, rim, tier === 5);
    }
  }
  ctx.restore();
};

const drawElectronOrbit = (
  ctx: CanvasRenderingContext2D, x: number, y: number, width: number, tilt: number,
  count: number, time: number, phaseOffset: number, speed: number, energy: string, rim: string, charged: boolean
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
  ctx.shadowBlur = charged ? 5 : 3;
  ctx.fillStyle = rim;
  for (let index = 0; index < count; index++) {
    const phase = phaseOffset - Math.PI / 2 + index * Math.PI + time * (speed + index * 0.0019);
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
