
import { MutableRefObject } from 'react';
import { Player, Entity, Boss, LevelPhase, Effect } from './types';
import * as Renderer from './engineRenderer';
import { drawAbilityPulse, drawExplosionWarning, drawGravityCue } from './battleAbilityArt';
import { drawCrystalEffect } from './battleCrystalEffects';
import paddleCollapseSource from './img/story-paddle-collapse.png';

const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
const paddleCollapseArt = new Image();
paddleCollapseArt.src = paddleCollapseSource;

function drawTutorialPaddleCollapse(ctx: CanvasRenderingContext2D, player: Player, elapsed: number, reduceMotion: boolean) {
  if (elapsed >= 1500) return;
  const opacity = 1 - Math.max(0, elapsed - 500) / 1000;
  ctx.save();
  ctx.globalAlpha = opacity;
  if (paddleCollapseArt.naturalWidth) {
    // Keep the core anchored while the fractured projection opens out.
    const spread = reduceMotion ? 1.5 : 1.12 + 0.56 * Math.min(1, elapsed / 500);
    const width = player.attrs.paddleWidth * spread / 0.82;
    const height = width * paddleCollapseArt.naturalHeight / paddleCollapseArt.naturalWidth;
    const drift = reduceMotion ? 0 : (1 - opacity) * 14;
    ctx.drawImage(paddleCollapseArt, player.pos.x - width / 2, player.pos.y - height * 0.55 - drift, width, height);
  } else {
    Renderer.drawPlayerPaddle(ctx, player, 0, 0, reduceMotion);
  }
  ctx.restore();
}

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
  burstEyeAnchor: Readonly<{ x: number; y: number }> | undefined,
  flags: { grid: boolean, paddle: boolean, burst: boolean },
  isTutorial: boolean,
  defeated = false,
  paddleCollapseAt: number | null = null
) => {
  const p = playerRef.current;
  const isBurstActive = burstTimerRef.current > 0;
  const showField = !isTutorial || flags.grid;
  const reduceMotion = motionPreference.matches;
  const crowded = ballsRef.current.length > 5 || bulletsRef.current.length > 18;
  const quiet = reduceMotion || crowded;
  const shake = reduceMotion ? 0 : screenShake.current;
  const shakeX = Math.sin(time * 0.165) * shake * 0.39;
  const shakeY = Math.cos(time * 0.122) * shake * 0.52;

  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // 背景網格
  if (showField) {
    Renderer.drawGrid(ctx, canvas.width, canvas.height, p.invincibilityTimer > 1000);
  }

  // 爆裂 UI 與立繪
  if (!defeated && (!isTutorial || flags.burst)) {
    if (isBurstActive && illustrationImg.current) {
      Renderer.drawBurstIllustration(ctx, canvas.width, canvas.height, illustrationImg.current,
        burstTimerRef.current, burstDurationRef.current, burstEyeAnchor, reduceMotion);
    }
  }
  ctx.save();
  ctx.translate(shakeX, shakeY);
  if (!defeated && (!isTutorial || flags.burst)) {
    if (!isBurstActive && p.burstEnergy >= 100) {
      const haloPulse = reduceMotion ? 0.5 : 0.5 + Math.sin(time * 0.003) * 0.5;
      Renderer.drawFullscreenHalo(ctx, canvas.width, canvas.height, haloPulse);
    }
    const burstProgress = isBurstActive ? (burstTimerRef.current / burstDurationRef.current) * 100 : p.burstEnergy;
    Renderer.drawBurstBar(ctx, canvas.width / 2, canvas.height / 2, burstProgress, burstTimerRef.current);
  }

  // 反彈線保持在畫布邊界，放在爆裂底層之上及戰鬥物件之下。
  ctx.restore();
  if (showField) {
    Renderer.drawReboundWalls(ctx, canvas.width, canvas.height);
  }
  ctx.save();
  ctx.translate(shakeX, shakeY);

  pendingExplosionsRef.current.forEach(exp => {
    if (!exp || !exp.ball || exp.time <= now) return;
    const center = ballsRef.current.includes(exp.ball) ? exp.ball.pos : exp.lastPos;
    drawExplosionWarning(ctx, center, 40 + exp.combo * 5, exp.time - now, quiet);
  });

  const targetGravity = isBurstActive && p.attrs.burstType === 'BLACK_HOLE';
  // 引力場視覺效果
  if (!defeated && !targetGravity && (!isTutorial || flags.paddle) && p.attrs.gravityRange > 0) {
    ctx.save();
    const pulse = quiet ? 0.2 : Math.sin(time * 0.005) * 0.1 + 0.2;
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
    if (!eff || eff.crystal || (quiet && eff.isContactSpark)) return;
    if (eff.abilityPulse) {
      drawAbilityPulse(ctx, eff, quiet);
    } else if (eff.isRing) {
      Renderer.drawRingEffect(ctx, eff, quiet);
    } else if (eff.color === '#00f2ff') {
      Renderer.drawQuantumShockwave(ctx, eff, reduceMotion);
    } else if (eff.energyShard) {
      Renderer.drawEnergyShard(ctx, eff, reduceMotion);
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
  minionsRef.current.forEach(m => m && Renderer.drawMinion(ctx, m, time, reduceMotion));

  // Boss 繪製與血條
  const boss = bossRef.current;
  if ((phaseRef.current === LevelPhase.BOSS || phaseRef.current === LevelPhase.BOSS_INCOMING) && boss && !isBossDefeatedRef.current) {
    Renderer.drawBoss(ctx, boss, time, reduceMotion);
    if (!defeated && phaseRef.current === LevelPhase.BOSS && !isTutorial) {
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(canvas.width / 2 - 120, 50, 240, 10);
      ctx.fillStyle = '#f43f5e';
      ctx.fillRect(canvas.width / 2 - 120, 50, 240 * (boss.hp / boss.maxHp), 10);
    }
  }

  effectsRef.current.forEach(effect => {
    if (effect?.crystal) drawCrystalEffect(ctx, effect, reduceMotion, crowded);
  });

  // Boss 進場警告文字
  if (!defeated && phaseRef.current === LevelPhase.BOSS_INCOMING && !isTutorial) {
    ctx.fillStyle = '#f43f5e';
    ctx.font = '900 36px "JetBrains Mono"';
    ctx.textAlign = 'center';
    ctx.fillText('CRITICAL THREAT: BOSS', canvas.width / 2, canvas.height / 2);
  }

  // 玩家擋板與狀態
  if (!defeated && (!isTutorial || flags.paddle)) {
    if (paddleCollapseAt === null) {
      Renderer.drawPlayerPaddle(ctx, p, burstTimerRef.current, time, reduceMotion);
      if (p.chargeLevel > 0 && !isBossDefeatedRef.current) {
        Renderer.drawLaunchPreview(ctx, p);
      }
      Renderer.drawPlayerHealth(ctx, p);
      const activeNormalBalls = ballsRef.current.filter(ball => ball && !ball.isTemporary).length;
      Renderer.drawPlayerBallSlots(ctx, p, activeNormalBalls);
    } else {
      drawTutorialPaddleCollapse(ctx, p, now - paddleCollapseAt, reduceMotion);
    }

    // 球體繪製
    ballsRef.current.forEach(ball => {
      if (!ball) return;
      if (targetGravity) drawGravityCue(ctx, ball);
      Renderer.drawBall(ctx, ball, time, reduceMotion, crowded);
    });
  }

  // 彈幕繪製
  bulletsRef.current.forEach(bullet => bullet && Renderer.drawProjectile(ctx, bullet, quiet));

  ctx.restore();
};
