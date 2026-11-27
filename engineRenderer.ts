
import { Boss, BossShape, Player, Entity, Effect, LevelPhase } from './types';

export const drawGrid = (ctx: CanvasRenderingContext2D, width: number, height: number, isInvinc: boolean) => {
  const gridSize = 50;
  ctx.strokeStyle = isInvinc ? '#312e81' : '#1e293b'; 
  ctx.lineWidth = 1;
  for (let x = 0; x < width; x += gridSize) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, height); ctx.stroke(); }
  for (let y = 0; y < height; y += gridSize) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(width, y); ctx.stroke(); }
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
