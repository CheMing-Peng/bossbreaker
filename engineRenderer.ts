
import { Boss, BossShape, Player, Entity, Effect } from './types';

const paddleHeight = 16;
const paddleEndWidth = 12;
const coreEndWidth = 8;
const healthHeight = 5;
const healthEndSourceWidth = 12;

const loadArt = (url: URL) => {
  const image = new Image();
  image.src = url.href;
  return image;
};

const paddleEdge = loadArt(new URL('./img/battle-paddle-edge.png', import.meta.url));
const paddleEnd = loadArt(new URL('./img/battle-paddle-end.png', import.meta.url));
const coreEdge = loadArt(new URL('./img/battle-core-edge.png', import.meta.url));
const coreEnd = loadArt(new URL('./img/battle-core-end.png', import.meta.url));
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

const drawPaddleStrip = (
  ctx: CanvasRenderingContext2D,
  edge: HTMLImageElement,
  end: HTMLImageElement,
  x: number,
  y: number,
  width: number,
  endWidth: number
) => {
  const middleWidth = width - 2 * endWidth;
  if (middleWidth <= 0 || !artReady(edge) || !artReady(end)) return false;

  ctx.drawImage(edge, x + endWidth, y, middleWidth, paddleHeight);
  ctx.drawImage(end, x, y, endWidth, paddleHeight);
  ctx.save();
  ctx.translate(x + width, y);
  ctx.scale(-1, 1);
  ctx.drawImage(end, 0, 0, endWidth, paddleHeight);
  ctx.restore();
  return true;
};

export const drawPlayerPaddle = (
  ctx: CanvasRenderingContext2D,
  player: Player,
  burstRemaining: number,
  time: number,
  reduceMotion: boolean
) => {
  const { pos, attrs, invincibilityTimer } = player;
  const { paddleWidth, hitboxWidth } = attrs;
  const y = pos.y - paddleHeight / 2;
  const railLeft = pos.x - paddleWidth / 2;
  const coreLeft = pos.x - hitboxWidth / 2;
  const isBurst = burstRemaining > 0;
  const isProtected = invincibilityTimer > 0 && !isBurst;

  ctx.save();
  if (!reduceMotion) {
    const burstFading = isBurst && burstRemaining < 1000 && Math.floor(time / 100) % 2 === 0;
    const protectionFading = isProtected && Math.floor(time / 80) % 2 === 0;
    if (burstFading || protectionFading) ctx.globalAlpha = 0.55;
  }

  ctx.lineWidth = 1;
  if (!drawPaddleStrip(ctx, paddleEdge, paddleEnd, railLeft, y, paddleWidth, paddleEndWidth)) {
    ctx.fillStyle = '#16324b';
    ctx.fillRect(railLeft, y, paddleWidth, paddleHeight);
    ctx.fillStyle = '#80b7ee';
    ctx.fillRect(railLeft, y, paddleWidth, 1);
    ctx.strokeStyle = '#396b98';
    ctx.strokeRect(railLeft + 0.5, y + 0.5, paddleWidth - 1, paddleHeight - 1);
  }

  if (!drawPaddleStrip(ctx, coreEdge, coreEnd, coreLeft, y, hitboxWidth, coreEndWidth)) {
    ctx.fillStyle = 'rgba(13, 116, 143, 0.72)';
    ctx.fillRect(coreLeft, y + 2, hitboxWidth, paddleHeight - 4);
    ctx.strokeStyle = '#a5f3fc';
    ctx.strokeRect(coreLeft + 0.5, y + 2.5, hitboxWidth - 1, paddleHeight - 5);
  }

  if (isBurst) {
    ctx.fillStyle = 'rgba(245, 158, 11, 0.3)';
    ctx.fillRect(railLeft, y, paddleWidth, paddleHeight);
    ctx.strokeStyle = '#fbbf24';
    ctx.shadowColor = '#fbbf24';
    ctx.shadowBlur = 18;
    ctx.lineWidth = 2;
    ctx.strokeRect(railLeft + 1, y + 1, paddleWidth - 2, paddleHeight - 2);
    ctx.shadowBlur = 0;
    ctx.lineWidth = 1;
  }
  if (isBurst || isProtected) {
    ctx.strokeStyle = isBurst ? '#fff3c4' : '#a5f3fc';
    ctx.strokeRect(coreLeft + 0.5, y + 2.5, hitboxWidth - 1, paddleHeight - 5);
  }
  ctx.restore();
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
  const haloSize = 40 + pulseFactor * 20;
  const haloAlpha = 0.15 + pulseFactor * 0.15;
  
  let grad = ctx.createLinearGradient(0, 0, 0, haloSize);
  grad.addColorStop(0, `rgba(251, 191, 36, ${haloAlpha})`);
  grad.addColorStop(1, 'rgba(251, 191, 36, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, haloSize);
  
  grad = ctx.createLinearGradient(0, height, 0, height - haloSize);
  grad.addColorStop(0, `rgba(251, 191, 36, ${haloAlpha})`);
  grad.addColorStop(1, 'rgba(251, 191, 36, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, height - haloSize, width, height);
  
  grad = ctx.createLinearGradient(0, 0, haloSize, 0);
  grad.addColorStop(0, `rgba(251, 191, 36, ${haloAlpha})`);
  grad.addColorStop(1, 'rgba(251, 191, 36, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, haloSize, height);
  
  grad = ctx.createLinearGradient(width, 0, width - haloSize, 0);
  grad.addColorStop(0, `rgba(251, 191, 36, ${haloAlpha})`);
  grad.addColorStop(1, 'rgba(251, 191, 36, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(width - haloSize, 0, haloSize, height);
  ctx.restore();
};

export const drawBurstBar = (ctx: CanvasRenderingContext2D, x: number, y: number, progress: number, pulseFactor: number, isActive: boolean) => {
  const burstRadius = 100;
  ctx.save();
  ctx.lineWidth = 10; 
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.02)'; 
  ctx.beginPath();
  ctx.arc(x, y, burstRadius, 0, Math.PI * 2);
  ctx.stroke();
  
  if (progress > 0) {
    const isFull = !isActive && progress >= 100;
    const baseAlpha = (isFull || isActive) ? (0.2 + pulseFactor * 0.2) : 0.15;
    ctx.strokeStyle = (isFull || isActive) ? `rgba(217, 119, 6, ${baseAlpha})` : `rgba(34, 211, 238, ${baseAlpha})`;
    ctx.beginPath();
    ctx.arc(x, y, burstRadius, -Math.PI/2, -Math.PI/2 + (Math.PI * 2 * (progress / 100)));
    ctx.stroke();
  }
  ctx.restore();
};

export const drawBurstV = (ctx: CanvasRenderingContext2D, x: number, y: number, time: number, pulseFactor: number) => {
  ctx.save();
  const goldColorBase = 'rgba(251, 191, 36';
  ctx.lineWidth = 3; 
  ctx.lineCap = 'butt'; 
  ctx.lineJoin = 'miter'; 
  const flowSpeed = 0.1; 
  const flowHeight = 110; 
  
  for (let i = 0; i < 3; i++) {
    const offset = i * (flowHeight / 3);
    const flowProgress = ((time * flowSpeed + offset) % flowHeight) / flowHeight;
    const currentYOffset = -flowHeight / 2 + flowProgress * flowHeight;
    const alpha = (1 - flowProgress) * (0.5 + pulseFactor * 0.3);
    ctx.strokeStyle = `${goldColorBase}, ${alpha})`;
    
    const vX = x;
    const vY = y + currentYOffset;
    const outerH = 45; 
    const outerV = 25; 
    const vThickness = 12; 

    ctx.beginPath();
    ctx.moveTo(vX - outerH, vY - outerV);
    ctx.lineTo(vX, vY);
    ctx.lineTo(vX + outerH, vY - outerV);
    ctx.lineTo(vX + outerH, vY - outerV + vThickness);
    ctx.lineTo(vX, vY + vThickness);
    ctx.lineTo(vX - outerH, vY - outerV + vThickness);
    ctx.closePath();
    ctx.stroke();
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
