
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

export const drawPlayerHealth = (ctx: CanvasRenderingContext2D, player: Player) => {
  const width = player.attrs.paddleWidth;
  const x = player.pos.x - width / 2;
  const y = player.pos.y + 25;
  const ratio = Math.max(0, Math.min(1, player.hp / player.maxHp));
  ctx.fillStyle = '#142338';
  ctx.fillRect(x, y, width, healthHeight);
  ctx.fillStyle = '#34d399';
  ctx.fillRect(x, y, width * ratio, healthHeight);

  if (!artReady(healthFrame) || healthFrame.naturalWidth <= 2 * healthEndSourceWidth) {
    ctx.strokeStyle = 'rgba(165, 214, 255, 0.55)';
    ctx.strokeRect(x + 0.5, y + 0.5, width - 1, healthHeight - 1);
    return;
  }

  const sourceHeight = healthFrame.naturalHeight;
  const sourceMiddleWidth = healthFrame.naturalWidth - 2 * healthEndSourceWidth;
  const sourceRight = healthFrame.naturalWidth - healthEndSourceWidth;
  const endWidth = healthEndSourceWidth * healthHeight / sourceHeight;
  ctx.drawImage(healthFrame, 0, 0, healthEndSourceWidth, sourceHeight, x, y, endWidth, healthHeight);
  ctx.drawImage(healthFrame, healthEndSourceWidth, 0, sourceMiddleWidth, sourceHeight,
    x + endWidth, y, width - 2 * endWidth, healthHeight);
  ctx.drawImage(healthFrame, sourceRight, 0, healthEndSourceWidth, sourceHeight,
    x + width - endWidth, y, endWidth, healthHeight);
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

export const drawBall = (ctx: CanvasRenderingContext2D, ball: Entity, time: number) => {
  ctx.save();
  const combo = ball.bounceCount || 0;
  
  // 量子糾纏球體渲染 (透明度變換 + 高頻閃爍)
  if (ball.isEntangled) {
    const flicker = Math.sin(time * 0.05) > 0;
    ctx.globalAlpha = flicker ? 0.3 : 0.6;
    ctx.shadowBlur = 15;
    ctx.shadowColor = '#a855f7';
  } else {
    const glowOpacity = combo === 0 ? 0.05 : Math.min(0.2 + combo * 0.22, 1.0); 
    ctx.shadowBlur = combo === 0 ? 0 : 5 + combo * 20; 
    ctx.shadowColor = combo >= 5 ? `rgba(255,255,255,${glowOpacity})` : combo >= 3 ? `rgba(96,165,250,${glowOpacity})` : `rgba(59,130,246,${glowOpacity})`;
  }

  if (combo >= 3 && !ball.isEntangled) {
    const pulse = Math.sin(time * 0.01) * 0.5 + 0.5;
    ctx.strokeStyle = combo >= 5 ? `rgba(251, 191, 36, ${0.4 * pulse})` : `rgba(96, 165, 250, ${0.3 * pulse})`; 
    ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(ball.pos.x, ball.pos.y, ball.radius! + 8 + Math.sin(time * 0.008) * 4, 0, Math.PI * 2); ctx.stroke(); 
    ctx.fillStyle = `rgba(255, 255, 255, ${Math.min(0.1 + combo * 0.08, 0.4)})`; ctx.beginPath(); ctx.arc(ball.pos.x, ball.pos.y, ball.radius! + 4, 0, Math.PI * 2); ctx.fill(); 
  }

  ctx.fillStyle = ball.isTemporary ? '#3b82f6' : (ball.isEntangled ? '#d8b4fe' : (combo === 0 ? 'rgba(180,180,255,0.7)' : '#ffffff'));
  ctx.beginPath(); ctx.arc(ball.pos.x, ball.pos.y, ball.radius!, 0, Math.PI*2); ctx.fill();
  ctx.restore();
};
