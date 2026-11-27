
import { MutableRefObject } from 'react';
import { Player, Entity, Boss, LevelPhase, Effect, Vector2D } from './types';
import * as Renderer from './engineRenderer';

export const renderGame = (
  ctx: CanvasRenderingContext2D,
  canvas: HTMLCanvasElement,
  time: number,
  now: number,
  playerRef: MutableRefObject<Player>,
  ballsRef: MutableRefObject<Entity[]>,
  minionsRef: MutableRefObject<Entity[]>,
  bossRef: MutableRefObject<Boss | null>,
  bulletsRef: MutableRefObject<Entity[]>,
  effectsRef: MutableRefObject<Effect[]>,
  pendingExplosionsRef: MutableRefObject<any[]>,
  phaseRef: MutableRefObject<LevelPhase>,
  isBossDefeatedRef: MutableRefObject<boolean>,
  burstTimerRef: MutableRefObject<number>,
  burstDurationRef: MutableRefObject<number>,
  screenShake: MutableRefObject<number>,
  illustrationImg: MutableRefObject<HTMLImageElement | null>,
  flags: { grid: boolean, paddle: boolean, burst: boolean },
  isTutorial: boolean
) => {
  const p = playerRef.current;
  const isBurstActive = burstTimerRef.current > 0;
  const pulseFactor = 0.5 + Math.sin(time * 0.003) * 0.5;

  ctx.save();
  // 畫面震動
  if (screenShake.current > 0) {
    ctx.translate((Math.random() - 0.5) * screenShake.current, (Math.random() - 0.5) * screenShake.current);
  }

  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // 背景網格
  if (!isTutorial || flags.grid) {
    Renderer.drawGrid(ctx, canvas.width, canvas.height, p.invincibilityTimer > 1000);
  }

  // 量子爆炸預警圈
  pendingExplosionsRef.current.forEach(exp => {
    if (!exp || !exp.ball) return;
    const remaining = exp.time - now;
    if (remaining > 0) {
      ctx.save();
      const ratio = remaining / 1000;
      const currentPos = ballsRef.current.includes(exp.ball) ? exp.ball.pos : exp.lastPos;
      ctx.beginPath();
      ctx.arc(currentPos.x, currentPos.y, (40 + exp.combo * 5) * ratio, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(0, 242, 255, ${0.8 - ratio * 0.4})`;
      ctx.lineWidth = 3;
      ctx.setLineDash([5, 5]);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(currentPos.x, currentPos.y, 10 * (1 - ratio), 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255, 255, 255, ${0.5 + (1 - ratio) * 0.5})`;
      ctx.fill();
      ctx.restore();
    }
  });

  // 爆裂 UI 與立繪
  if (!isTutorial || flags.burst) {
    if (isBurstActive && illustrationImg.current) {
      Renderer.drawBurstIllustration(ctx, canvas.width, canvas.height, illustrationImg.current, burstTimerRef.current / burstDurationRef.current);
    }
    if (p.burstEnergy >= 100) {
      Renderer.drawFullscreenHalo(ctx, canvas.width, canvas.height, pulseFactor);
    }
    const burstProgress = isBurstActive ? (burstTimerRef.current / burstDurationRef.current) * 100 : p.burstEnergy;
    Renderer.drawBurstBar(ctx, canvas.width / 2, canvas.height / 2, burstProgress, pulseFactor, isBurstActive);
    if (p.burstEnergy >= 100 && burstTimerRef.current <= 0) {
      Renderer.drawBurstV(ctx, canvas.width / 2, canvas.height / 2, time, pulseFactor);
    }
  }

  // 引力場視覺效果
  if ((!isTutorial || flags.paddle) && p.attrs.gravityRange > 0) {
    ctx.save();
    const pulse = Math.sin(time * 0.005) * 0.1 + 0.2;
    const grad = ctx.createRadialGradient(p.pos.x, p.pos.y, 0, p.pos.x, p.pos.y, p.attrs.gravityRange);
    grad.addColorStop(0, `rgba(6, 182, 212, 0)`);
    grad.addColorStop(0.7, `rgba(6, 182, 212, ${pulse * 0.2})`);
    grad.addColorStop(1, `rgba(6, 182, 212, ${pulse})`);
    ctx.globalCompositeOperation = 'screen';
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(p.pos.x, p.pos.y, p.attrs.gravityRange, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 所有特效繪製
  effectsRef.current.forEach(eff => {
    if (!eff) return;
    if (eff.isRing) {
      Renderer.drawRingEffect(ctx, eff);
    } else if (eff.color === '#00f2ff') {
      Renderer.drawQuantumShockwave(ctx, eff);
    } else if (eff.text) {
      ctx.save();
      ctx.fillStyle = eff.color;
      ctx.font = `bold ${eff.size}px monospace`;
      ctx.textAlign = 'center';
      ctx.globalAlpha = eff.life;
      ctx.fillText(eff.text, eff.pos.x, eff.pos.y);
      ctx.restore();
    } else {
      ctx.save();
      ctx.fillStyle = eff.color;
      ctx.globalAlpha = eff.life;
      ctx.fillRect(eff.pos.x - eff.size / 2, eff.pos.y - eff.size / 2, eff.size, eff.size);
      ctx.restore();
    }
  });

  // 怪物繪製
  minionsRef.current.forEach(m => m && Renderer.drawMinion(ctx, m, time));

  // Boss 繪製與血條
  const boss = bossRef.current;
  if ((phaseRef.current === LevelPhase.BOSS || phaseRef.current === LevelPhase.BOSS_INCOMING) && boss && !isBossDefeatedRef.current) {
    Renderer.drawBoss(ctx, boss, time);
    if (phaseRef.current === LevelPhase.BOSS && !isTutorial) {
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(canvas.width / 2 - 120, 50, 240, 10);
      ctx.fillStyle = '#f43f5e';
      ctx.fillRect(canvas.width / 2 - 120, 50, 240 * (boss.hp / boss.maxHp), 10);
    }
  }

  // Boss 進場警告文字
  if (phaseRef.current === LevelPhase.BOSS_INCOMING && !isTutorial) {
    ctx.fillStyle = '#f43f5e';
    ctx.font = '900 36px "JetBrains Mono"';
    ctx.textAlign = 'center';
    ctx.fillText('CRITICAL THREAT: BOSS', canvas.width / 2, canvas.height / 2);
  }

  // 玩家擋板與狀態
  if (!isTutorial || flags.paddle) {
    const isDamageInvinc = p.invincibilityTimer > 0 && !isBurstActive;
    const isBurstBlinking = isBurstActive && burstTimerRef.current < 1000 && Math.floor(time / 100) % 2 === 0;
    const isDamageBlinking = isDamageInvinc && Math.floor(time / 80) % 2 === 0;

    ctx.save();
    if (isBurstActive) {
      if (isBurstBlinking) ctx.globalAlpha = 0.4;
      ctx.shadowBlur = 45;
      ctx.shadowColor = '#fbbf24';
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 4;
      const grad = ctx.createLinearGradient(p.pos.x - p.attrs.paddleWidth / 2, 0, p.pos.x + p.attrs.paddleWidth / 2, 0);
      grad.addColorStop(0, '#f59e0b');
      grad.addColorStop(0.5, '#fbbf24');
      grad.addColorStop(1, '#f59e0b');
      ctx.fillStyle = grad;
    } else {
      if (isDamageBlinking) ctx.globalAlpha = 0.2;
      ctx.shadowBlur = 10;
      ctx.shadowColor = '#3b82f6';
      ctx.fillStyle = 'rgba(59, 130, 246, 0.4)';
      ctx.strokeStyle = '#60a5fa';
      ctx.lineWidth = 1.5;
    }
    ctx.beginPath();
    ctx.roundRect(p.pos.x - p.attrs.paddleWidth / 2, p.pos.y - 8, p.attrs.paddleWidth, 16, 5);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // 擋板核心 (Hitbox)
    ctx.save();
    if (isBurstActive) {
      if (isBurstBlinking) ctx.globalAlpha = 0.4;
      ctx.fillStyle = '#fbbf24';
    } else {
      if (isDamageBlinking) ctx.globalAlpha = 0.2;
      ctx.fillStyle = '#06b6d4';
    }
    ctx.beginPath();
    ctx.roundRect(p.pos.x - p.attrs.hitboxWidth / 2, p.pos.y - 8, p.attrs.hitboxWidth, 16, 3);
    ctx.fill();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();

    // 蓄力發球預覽
    if (p.chargeLevel > 0 && !isBossDefeatedRef.current) {
      const ratio = p.chargeLevel / p.attrs.chargeTime;
      ctx.fillStyle = `rgba(255, 255, 255, ${0.5 + ratio * 0.5})`;
      ctx.beginPath();
      ctx.arc(p.pos.x, p.pos.y - 45, p.attrs.ballSize + (ratio * 8), 0, Math.PI * 2);
      ctx.fill();
    }

    // 玩家血條與球槽
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(p.pos.x - p.attrs.paddleWidth / 2, p.pos.y + 25, p.attrs.paddleWidth, 5);
    ctx.fillStyle = '#10b981';
    ctx.fillRect(p.pos.x - p.attrs.paddleWidth / 2, p.pos.y + 25, p.attrs.paddleWidth * (p.hp / p.maxHp), 5);

    const slotWidth = (p.attrs.paddleWidth - (p.attrs.maxBalls - 1) * 4) / p.attrs.maxBalls;
    for (let i = 0; i < p.attrs.maxBalls; i++) {
      const x = p.pos.x - p.attrs.paddleWidth / 2 + i * (slotWidth + 4);
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(x, p.pos.y + 35, slotWidth, 4);
      const activeNormalBalls = ballsRef.current.filter(b => b && !b.isTemporary).length;
      if (i < p.attrs.maxBalls - activeNormalBalls - p.ballCooldowns.length) {
        // --- 亮色顯示：隨時可以射擊的狀態 ---
        ctx.save();
        ctx.fillStyle = '#00f2ff'; // 量子青色
        ctx.shadowBlur = 10;
        ctx.shadowColor = '#00f2ff';
        ctx.fillRect(x, p.pos.y + 35, slotWidth, 4);
        ctx.restore();
      } else if (i < p.attrs.maxBalls - activeNormalBalls) {
        // --- 冷卻中狀態 ---
        const cdIdx = i - (p.attrs.maxBalls - activeNormalBalls - p.ballCooldowns.length);
        if (p.ballCooldowns[cdIdx] !== undefined) {
          ctx.fillStyle = '#06b6d4';
          ctx.fillRect(x, p.pos.y + 35, slotWidth * (1 - p.ballCooldowns[cdIdx] / p.attrs.rechargeTime), 4);
        }
      }
    }

    // 球體繪製
    ballsRef.current.forEach(ball => ball && Renderer.drawBall(ctx, ball, time));
  }

  // 彈幕繪製
  bulletsRef.current.forEach(bul => {
    if (!bul) return;
    ctx.save();
    ctx.fillStyle = bul.isPlayerBullet ? '#fbbf24' : '#f43f5e';
    if (bul.isPlayerBullet) {
      ctx.shadowBlur = 15;
      ctx.shadowColor = '#fbbf24';
    }
    ctx.beginPath();
    ctx.arc(bul.pos.x, bul.pos.y, bul.radius!, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });

  ctx.restore();
};
