import { updateBossWeakPoint } from './engineMonsters';

import { useRef, useEffect, useImperativeHandle, forwardRef, useCallback } from 'react';
import { Boss, BossShape, Player, Entity, LevelPhase, Vector2D, EmitAbilityPulse } from './types';
import { LEVEL_FREQUENCY_SCALING } from './constants';
import { Character } from './registryCharacters';
import { useEntityManager } from './useEntityManager';
import { useInputManager } from './useInputManager';
import { useGameLoop } from './useGameLoop';
import { emitPaddleDestruction } from './battleCrystalEffects';

// 導入分拆後的邏輯模組
import * as ActionExecutor from './logicActionExecutor';
import * as CollisionManager from './logicCollisionManager';
import * as LevelDirector from './logicLevelDirector';
import * as RenderManager from './logicRenderManager';

interface GameProps {
  level: number;
  initialPlayer: Player;
  character: Character;
  onGameOver: () => void;
  onWin: (p: Player) => void;
  updateScore: (s: number) => void;
  score: number; 
  isTutorial?: boolean;
  freezeTime?: boolean;
  paused?: boolean;
  defeated?: boolean;
  onTutorialAction?: (action: string) => void;
  showGrid?: boolean;
  showPaddle?: boolean;
  showBurstUI?: boolean;
}

export type GMAttribute = 'attack' | 'defense' | 'gravityRange' | 'gravityStrength' | 'paddleWidth' | 'maxBalls';

export interface GMGameControls {
  getPlayer: () => Player;
  gmAdjustAttribute: (field: GMAttribute, amount: number) => void;
  gmFillBurst: () => void;
  gmHeal: () => void;
  gmWin: (requireBoss: boolean) => void;
}

export interface BattleGameControls extends GMGameControls {
  getBallCount: () => number;
  resetBalls: () => void;
}

const GameContainer = forwardRef<any, GameProps>(({ level, initialPlayer, character, onGameOver, onWin, updateScore, score, isTutorial, freezeTime, paused, defeated, onTutorialAction, showGrid, showPaddle, showBurstUI }, ref) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pauseStartedAt = useRef<number | null>(null);
  const pausedDuration = useRef(0);
  const battleTimeRef = useRef(0);
  const scheduledActions = useRef<{ time: number; run: () => void }[]>([]);
  
  // 使用 Ref 鎖定外部 Callbacks 避免閉包過時
  const callbacks = useRef({ onGameOver, onWin, updateScore, onTutorialAction });
  useEffect(() => { 
    callbacks.current = { onGameOver, onWin, updateScore, onTutorialAction }; 
  }, [onGameOver, onWin, updateScore, onTutorialAction]);

  const renderFlagsRef = useRef({ grid: !!showGrid, paddle: !!showPaddle, burst: !!showBurstUI });
  const tutorialPaddleCracked = useRef(false);
  useEffect(() => { 
    renderFlagsRef.current = { grid: !!showGrid, paddle: !!showPaddle, burst: !!showBurstUI }; 
  }, [showGrid, showPaddle, showBurstUI]);

  const {
    ballsRef, bossRef, minionsRef, bulletsRef, effectsRef,
    phaseRef, phaseTimerRef, isBossDefeatedRef,
    spawnedMinionsCountRef, lastMinionSpawnTimeRef, totalMinionsQuotaRef,
    pendingExplosionsRef, reset: resetEntityManager
  } = useEntityManager();

  const playerRef = useRef<Player>({ ...initialPlayer });
  const screenShake = useRef(0);
  const originalAttrsRef = useRef<any>(null);
  const burstTimerRef = useRef<number>(0);
  const burstDurationRef = useRef<number>(0);
  const illustrationImg = useRef<HTMLImageElement | null>(null);

  useEffect(() => {
    illustrationImg.current = null;
    if (!character.fullArt) return;

    const img = new Image();
    img.onload = () => { illustrationImg.current = img; };
    img.src = character.fullArt;
    return () => { img.onload = null; };
  }, [character.fullArt]);

  // --- 穩定方法容器 (Methods Ref) ---
  const methods = useRef<any>({});

  methods.current.createAnnihilationEffect = (x: number, y: number) => 
    ActionExecutor.createAnnihilationEffect(effectsRef.current, x, y);

  methods.current.createBulletShatter = (x: number, y: number, color: string) => 
    ActionExecutor.createBulletShatter(effectsRef.current, x, y, color);

  methods.current.performQuantumExplosion = (pos: Vector2D, combo: number, dmgMultiplier: number) => 
    ActionExecutor.performQuantumExplosion(pos, combo, dmgMultiplier, battleTimeRef.current, playerRef, minionsRef, bossRef, phaseRef, isBossDefeatedRef, effectsRef, screenShake, {
      updateScore: (s) => callbacks.current.updateScore(s),
      onBossDefeat: () => methods.current.handleBossDefeat()
    });

  methods.current.handleBossDefeat = () => 
    ActionExecutor.handleBossDefeat(bossRef, isBossDefeatedRef, effectsRef, screenShake, {
      restoreAttrs: () => methods.current.restoreAttributes(),
      onWin: (p) => { if (canvasRef.current) callbacks.current.onWin(p); },
      playerRef: playerRef,
      schedule: (run, delay) => scheduledActions.current.push({ time: battleTimeRef.current + delay, run })
    });

  methods.current.restoreAttributes = () => 
    ActionExecutor.restoreAttributes(playerRef, ballsRef, originalAttrsRef, burstTimerRef, burstDurationRef, pendingExplosionsRef, character, {
      createAnnihilation: (x, y) => methods.current.createAnnihilationEffect(x, y),
      performExplosion: (pos, combo, mult) => methods.current.performQuantumExplosion(pos, combo, mult)
    });

  methods.current.triggerBurst = () => 
    ActionExecutor.triggerBurst(playerRef, ballsRef, effectsRef, originalAttrsRef, burstTimerRef, burstDurationRef, screenShake, character, {
      performExplosion: (pos, combo, mult) => methods.current.performQuantumExplosion(pos, combo, mult)
    });

  methods.current.spawnSingleMinion = () => 
    LevelDirector.spawnSingleMinion(level, canvasRef.current?.width || 500, spawnedMinionsCountRef, minionsRef, lastMinionSpawnTimeRef, battleTimeRef.current);

  methods.current.initLevel = (lv: number) => 
    LevelDirector.initLevel(lv, canvasRef.current?.width || 500, canvasRef.current?.height || 800, playerRef, bossRef, minionsRef, bulletsRef, ballsRef, phaseRef, spawnedMinionsCountRef, lastMinionSpawnTimeRef, totalMinionsQuotaRef, pendingExplosionsRef, {
      resetEntityManager: () => resetEntityManager(),
      restoreAttrs: () => methods.current.restoreAttributes()
    });

  const { isPressing } = useInputManager(canvasRef, playerRef, !freezeTime && !paused && !defeated, () => methods.current.triggerBurst());

  useImperativeHandle(ref, () => ({
    getPlayer: () => playerRef.current,
    gmAdjustAttribute: (field: GMAttribute, amount: number) => {
      const attrs = playerRef.current.attrs;
      const minimum = field === 'maxBalls' || field === 'paddleWidth' ? 1 : 0;
      attrs[field] = Math.max(minimum, attrs[field] + amount);
    },
    gmFillBurst: () => { playerRef.current.burstEnergy = 100; },
    gmHeal: () => { playerRef.current.hp = playerRef.current.maxHp; },
    gmWin: (requireBoss: boolean) => {
      if (isBossDefeatedRef.current) return;
      if (requireBoss) {
        if (phaseRef.current !== LevelPhase.BOSS || !bossRef.current) return;
        bossRef.current.hp = 0;
        methods.current.handleBossDefeat();
        return;
      }
      isBossDefeatedRef.current = true;
      methods.current.restoreAttributes();
      callbacks.current.onWin(playerRef.current);
    },
    getBallCount: () => ballsRef.current.length,
    resetBalls: () => {
      const balls = ballsRef.current;
      if (defeated || isBossDefeatedRef.current || balls.length === 0) return;
      const player = playerRef.current;
      let availableCooldownSlots = Math.max(0, player.attrs.maxBalls - player.ballCooldowns.length);
      for (const ball of balls) {
        ActionExecutor.createBulletShatter(effectsRef.current, ball.pos.x, ball.pos.y, '#86eeff');
        if (!ball.isTemporary && availableCooldownSlots > 0) {
          player.ballCooldowns.push(player.attrs.rechargeTime);
          availableCooldownSlots--;
        }
      }
      pendingExplosionsRef.current.length = 0;
      balls.length = 0;
      player.chargeLevel = 0;
    },
    tutorialSpawnMinion: () => {
       const canvas = canvasRef.current; if (!canvas) return;
       minionsRef.current = [{
         pos: { x: canvas.width / 2, y: 150 }, vel: { x: 0, y: 0 },
         hp: 1, maxHp: 1, radius: 25, type: 'minion', monsterType: 'SQUARE', targetPos: { x: canvas.width / 2, y: 150 },
         aiState: 0, phaseOffset: 0, lastShootTime: 999999
       }];
    },
    tutorialSpawnBoss: () => {
       const canvas = canvasRef.current; if (!canvas) return;
       bossRef.current = {
         pos: { x: canvas.width / 2, y: -200 }, 
         vel: { x: 0, y: 3.5 }, 
         width: 140, height: 70, radius: 80, hp: 99999, maxHp: 99999, shape: BossShape.RECTANGLE,
         lastShootTime: performance.now(), type: 'boss', phaseOffset: 0,
         weakPoint: { relPos: { x: 0, y: 0 }, radius: 28 }, burstFireCount: 0, lastBurstFireTime: 0
       };
       phaseRef.current = LevelPhase.BOSS;
    },
    tutorialClear: () => {
       minionsRef.current = [];
       bulletsRef.current = [];
       ballsRef.current = [];
       bossRef.current = null;
    },
    tutorialForceBurst: () => {
       playerRef.current.burstEnergy = 100;
       methods.current.triggerBurst();
    },
    tutorialBossRetreat: () => {
       if (bossRef.current) {
          bossRef.current.vel.y = -6;
          bossRef.current.vel.x = 0;
          bossRef.current.hp = 0; 
          screenShake.current = 50;
          for (let i = 0; i < 6; i++) {
             setTimeout(() => {
                if (bossRef.current) {
                   effectsRef.current.push({ 
                      pos: { ...bossRef.current.pos }, 
                      vel: { x: (Math.random()-0.5)*15, y: (Math.random()-0.5)*15 }, 
                      life: 1.2, color: '#fbbf24', size: 100 + i*40, isRing: true 
                   });
                   screenShake.current = 15;
                }
             }, i * 150);
          }
       }
    },
    tutorialCrackPaddle: () => {
      tutorialPaddleCracked.current = true;
    }
  }));

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const resize = () => { 
      canvas.width = canvas.offsetWidth || window.innerWidth || 500; 
      canvas.height = canvas.offsetHeight || window.innerHeight || 800; 
      if (isTutorial) {
         playerRef.current.pos.x = canvas.width / 2;
         playerRef.current.pos.y = canvas.height - 120;
      } else {
         methods.current.initLevel(level); 
      }
    };
    window.addEventListener('resize', resize); 
    resize();
    return () => window.removeEventListener('resize', resize);
  }, [level, isTutorial]);

  const gameTick = useCallback((frameTime: number) => {
    if (paused) {
      pauseStartedAt.current ??= frameTime;
      return;
    }
    if (pauseStartedAt.current !== null) {
      pausedDuration.current += frameTime - pauseStartedAt.current;
      pauseStartedAt.current = null;
    }
    const time = frameTime - pausedDuration.current;
    battleTimeRef.current = time;
    const activeBoss = bossRef.current;
    if (activeBoss && !isBossDefeatedRef.current) updateBossWeakPoint(activeBoss, time);
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const p = playerRef.current;
    const deltaTime = 16.6;
    const now = time;
    const freqMultiplier = (1 + (level - 1) * LEVEL_FREQUENCY_SCALING);

    const getNearestMonsterPos = (pos: Vector2D): Vector2D | null => {
      let nearest: Vector2D | null = null;
      let minDist = Infinity;
      if (bossRef.current && (phaseRef.current === LevelPhase.BOSS || phaseRef.current === LevelPhase.BOSS_INCOMING) && !isBossDefeatedRef.current) {
        const d = Math.hypot(pos.x - bossRef.current.pos.x, bossRef.current.pos.y - pos.y);
        if (d < minDist) { minDist = d; nearest = bossRef.current.pos; }
      }
      minionsRef.current.forEach(m => {
        const d = Math.hypot(pos.x - m.pos.x, pos.y - m.pos.y);
        if (d < minDist) { minDist = d; nearest = m.pos; }
      });
      return nearest;
    };
    const emitPulse: EmitAbilityPulse = (pos, velocity, kind, radius) => {
      effectsRef.current.push({
        pos: { ...pos }, vel: { x: 0, y: 0 }, size: radius,
        color: kind === 'reflection' ? '#ffd187' : kind === 'warp-in' ? '#86eeff' : '#c1a4ff',
        life: 0.72, initialLife: 0.72,
        abilityPulse: { kind, heading: Math.atan2(velocity.y, velocity.x) }
      });
    };

    if (defeated || !freezeTime) {
      screenShake.current = Math.max(0, screenShake.current * 0.87 - 0.22);
    }
    if (defeated) {
      effectsRef.current = effectsRef.current.filter(effect => {
        effect.pos.x += effect.vel.x;
        effect.pos.y += effect.vel.y;
        effect.life -= effect.isRing ? 0.08 : 0.03;
        return effect.life > 0;
      });
      LevelDirector.updateLevelFlow(level, time, deltaTime, canvas.width, playerRef, minionsRef, bulletsRef, bossRef, phaseRef, phaseTimerRef, isBossDefeatedRef, spawnedMinionsCountRef, totalMinionsQuotaRef, lastMinionSpawnTimeRef, screenShake, freqMultiplier, false, {
        spawnMinion: () => {},
        onTutorialAction: () => {}
      }, true);
      bulletsRef.current = bulletsRef.current.filter(bullet => {
        bullet.pos.x += bullet.vel.x;
        bullet.pos.y += bullet.vel.y;
        return bullet.pos.x >= -20 && bullet.pos.x <= canvas.width + 20
          && bullet.pos.y >= -20 && bullet.pos.y <= canvas.height + 20;
      });
    } else if (!freezeTime) {
        const readyActions = scheduledActions.current.filter(action => action.time <= time);
        scheduledActions.current = scheduledActions.current.filter(action => action.time > time);
        readyActions.forEach(action => action.run());
        if (p.healFlashTimer > 0) p.healFlashTimer -= deltaTime;

        for (let idx = effectsRef.current.length - 1; idx >= 0; idx--) {
          const eff = effectsRef.current[idx];
          eff.pos.x += eff.vel.x; eff.pos.y += eff.vel.y;
          const decay = eff.isRing ? 0.08 : 0.03; eff.life -= decay;
          if (eff.life <= 0) effectsRef.current.splice(idx, 1);
        }

        pendingExplosionsRef.current = pendingExplosionsRef.current.filter(exp => {
          if (ballsRef.current.includes(exp.ball)) exp.lastPos = { ...exp.ball.pos };
          if (now >= exp.time) { methods.current.performQuantumExplosion(exp.lastPos, exp.combo, 2.0); return false; }
          return true;
        });

        if (burstTimerRef.current > 0) {
            burstTimerRef.current -= deltaTime;
            if (burstTimerRef.current <= 0) methods.current.restoreAttributes();
        }

        p.ballCooldowns = p.ballCooldowns.map(cd => cd - deltaTime).filter(cd => cd > 0);
        if (p.invincibilityTimer > 0) p.invincibilityTimer -= deltaTime;

        const activeNormalBalls = ballsRef.current.filter(b => b && !b.isTemporary).length;
        const availableToLaunch = p.attrs.maxBalls - activeNormalBalls - p.ballCooldowns.length;
        if (isPressing.current && availableToLaunch > 0 && !isBossDefeatedRef.current) {
          p.chargeLevel += deltaTime;
          if (p.chargeLevel >= p.attrs.chargeTime) {
            ballsRef.current.push({ pos: { x: p.pos.x, y: p.pos.y - 15 }, vel: { x: (Math.random() - 0.5) * 5, y: -p.attrs.ballSpeed }, radius: p.attrs.ballSize, bounceCount: 0, gravityCooldown: 400 });
            p.chargeLevel = 0;
            if (isTutorial && callbacks.current.onTutorialAction) callbacks.current.onTutorialAction('FIRST_SHOT');
          }
        } else { p.chargeLevel = Math.max(0, p.chargeLevel - deltaTime * 4); }

        const isBurstActive = burstTimerRef.current > 0;
        character.abilities?.onUpdate?.(p, ballsRef.current, isBurstActive, getNearestMonsterPos, emitPulse, canvas);

        // 物理與 AI 更新
        CollisionManager.checkBallCollisions(ballsRef, playerRef, minionsRef, bossRef, phaseRef, isBossDefeatedRef, effectsRef, pendingExplosionsRef, screenShake, character, isBurstActive, canvas.width, canvas.height, deltaTime, now, isTutorial || false, {
          createAnnihilation: (x, y) => methods.current.createAnnihilationEffect(x, y),
          performExplosion: (pos, combo, mult) => methods.current.performQuantumExplosion(pos, combo, mult),
          updateScore: (s) => callbacks.current.updateScore(s),
          onBossDefeat: () => methods.current.handleBossDefeat(),
          emitPulse,
          onTutorialAction: (a) => callbacks.current.onTutorialAction && callbacks.current.onTutorialAction(a)
        });

        LevelDirector.updateLevelFlow(level, time, deltaTime, canvas.width, playerRef, minionsRef, bulletsRef, bossRef, phaseRef, phaseTimerRef, isBossDefeatedRef, spawnedMinionsCountRef, totalMinionsQuotaRef, lastMinionSpawnTimeRef, screenShake, freqMultiplier, isTutorial || false, {
          spawnMinion: () => methods.current.spawnSingleMinion(),
          onTutorialAction: (a) => callbacks.current.onTutorialAction && callbacks.current.onTutorialAction(a)
        });

        CollisionManager.checkBulletCollisions(bulletsRef, playerRef, minionsRef, bossRef, phaseRef, isBossDefeatedRef, effectsRef, screenShake, burstTimerRef.current > 0, canvas.width, canvas.height, isTutorial || false, time, {
          createShatter: (x, y, c) => methods.current.createBulletShatter(x, y, c),
          emitPulse,
          onBossDefeat: () => methods.current.handleBossDefeat(),
          onGameOver: () => {
            if (!isTutorial) {
              ballsRef.current = [];
              pendingExplosionsRef.current = [];
              burstTimerRef.current = 0;
              screenShake.current = 42;
              p.invincibilityTimer = 0;
              emitPaddleDestruction(effectsRef.current, p.pos, p.attrs.paddleWidth);
            }
            callbacks.current.onGameOver();
          },
          onTutorialAction: (a) => callbacks.current.onTutorialAction && callbacks.current.onTutorialAction(a),
          getNearest: getNearestMonsterPos
        });
    }

    // --- 調用渲染調度器 ---
    RenderManager.renderGame(
      ctx, canvas, time, now,
      playerRef, ballsRef, minionsRef, bossRef, bulletsRef, effectsRef, pendingExplosionsRef,
      phaseRef, phaseTimerRef.current, isBossDefeatedRef, burstTimerRef, burstDurationRef,
      screenShake, illustrationImg, character.burstEyeAnchor, renderFlagsRef.current, isTutorial || false, defeated || (!isTutorial && p.hp <= 0),
      tutorialPaddleCracked.current
    );

  }, [level, isTutorial, character, freezeTime, paused, defeated]);

  useGameLoop(gameTick, true);

  return (
    <div className="relative w-full h-full flex flex-col">
      {!isTutorial && !defeated && (
        <div className="battle-level mono">
          <strong>LV.{level}</strong>
        </div>
      )}
      <canvas ref={canvasRef} className="relative flex-1 block w-full h-full" />
      {!isTutorial && !defeated && (
        <div className="battle-score mono">SCORE <strong>{score.toLocaleString()}</strong></div>
      )}
    </div>
  );
});

export default GameContainer;
