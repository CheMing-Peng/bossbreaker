
import { MutableRefObject } from 'react';
import { Player, Entity, Boss, LevelPhase, Effect, Vector2D } from './types';
import { Character } from './registryCharacters';

export const createAnnihilationEffect = (effects: Effect[], x: number, y: number) => {
  for (let i = 0; i < 15; i++) {
    effects.push({
      pos: { x, y },
      vel: { x: (Math.random() - 0.5) * 15, y: (Math.random() - 0.5) * 15 },
      life: 0.8,
      color: '#a855f7',
      size: 3 + Math.random() * 5
    });
  }
};

export const createDeathEffect = (effects: Effect[], x: number, y: number, color: string) => {
  for (let i = 0; i < 20; i++) {
    effects.push({
      pos: { x, y }, vel: { x: (Math.random() - 0.5) * 12, y: (Math.random() - 0.5) * 12 },
      life: 1.0, color, size: 3 + Math.random() * 5
    });
  }
};

export const createBulletShatter = (effects: Effect[], x: number, y: number, color: string) => {
  for (let i = 0; i < 8; i++) {
    effects.push({
      pos: { x, y }, vel: { x: (Math.random() - 0.5) * 10, y: (Math.random() - 0.5) * 10 },
      life: 0.8, color, size: 2 + Math.random() * 3
    });
  }
};

export const performQuantumExplosion = (
  pos: Vector2D,
  combo: number,
  dmgMultiplier: number,
  playerRef: MutableRefObject<Player>,
  minionsRef: MutableRefObject<Entity[]>,
  bossRef: MutableRefObject<Boss | null>,
  phaseRef: MutableRefObject<LevelPhase>,
  isBossDefeatedRef: MutableRefObject<boolean>,
  effectsRef: MutableRefObject<Effect[]>,
  screenShake: MutableRefObject<number>,
  tools: {
    updateScore: (s: number) => void,
    onBossDefeat: () => void
  }
) => {
  const radius = 40 + combo * 5;
  const p = playerRef.current;
  const baseDmg = p.attrs.attack * (1 + combo * 0.25);
  const finalDmg = baseDmg * dmgMultiplier;

  effectsRef.current.push({
    pos: { ...pos }, vel: { x: 0, y: 0 }, life: 1.0, color: '#00f2ff', size: radius, isRing: false 
  });
  screenShake.current = Math.max(screenShake.current, 15);

  const minions = minionsRef.current;
  for (let i = minions.length - 1; i >= 0; i--) {
    const m = minions[i];
    const dist = Math.hypot(pos.x - m.pos.x, pos.y - m.pos.y);
    if (dist < radius + (m.radius || 0)) {
      m.hp! -= finalDmg;
      m.hitFlashTimer = 100;
      if (m.hp! <= 0) {
        minions.splice(i, 1);
        tools.updateScore(15);
      }
    }
  }

  const boss = bossRef.current;
  if (phaseRef.current === LevelPhase.BOSS && boss && !isBossDefeatedRef.current) {
    const weakX = boss.pos.x + boss.weakPoint.relPos.x;
    const weakY = boss.pos.y + boss.weakPoint.relPos.y;
    const distToCenter = Math.hypot(pos.x - boss.pos.x, pos.y - boss.pos.y);
    const distToWeak = Math.hypot(pos.x - weakX, pos.y - weakY);

    let weakHit = distToWeak < radius + boss.weakPoint.radius;
    let bodyHit = distToCenter < radius + boss.radius!;

    if (weakHit || bodyHit) {
      const damage = finalDmg * (weakHit ? 2.5 : 1);
      boss.hp -= damage;
      boss.hitFlashTimer = 100;
      if (weakHit) {
        screenShake.current = 30;
        for (let i = 0; i < 20; i++) {
          effectsRef.current.push({
            pos: { x: weakX, y: weakY },
            vel: { x: (Math.random() - 0.5) * 24, y: (Math.random() - 0.5) * 24 },
            life: 1.2, color: '#fbbf24', size: 8 + Math.random() * 8
          });
        }
        effectsRef.current.push({ pos: { x: weakX, y: weakY }, vel: { x: 0, y: 0 }, life: 0.8, color: '#fbbf24', size: radius * 0.7, isRing: true });
      }
      tools.updateScore(Math.floor(damage));
      if (boss.hp <= 0) tools.onBossDefeat();
    }
  }
};

export const handleBossDefeat = (
  bossRef: MutableRefObject<Boss | null>,
  isBossDefeatedRef: MutableRefObject<boolean>,
  effectsRef: MutableRefObject<Effect[]>,
  screenShake: MutableRefObject<number>,
  tools: {
    createDeath: (x: number, y: number, c: string) => void,
    restoreAttrs: () => void,
    onWin: (p: Player) => void,
    playerRef: MutableRefObject<Player>,
    schedule: (run: () => void, delay: number) => void
  }
) => {
  if (isBossDefeatedRef.current) return;
  const b = bossRef.current;
  if (!b) return;
  isBossDefeatedRef.current = true;
  screenShake.current = 50;
  tools.createDeath(b.pos.x, b.pos.y, '#f43f5e'); 
  for(let i=0; i<5; i++) {
    tools.schedule(() => { effectsRef.current.push({ pos: { ...b.pos }, vel: { x: 0, y: 0 }, life: 1.0, color: '#fbbf24', size: 600, isRing: true }); }, i * 150);
  }
  tools.restoreAttrs();
  tools.schedule(() => { tools.onWin(tools.playerRef.current); }, 2000);
};

export const restoreAttributes = (
  playerRef: MutableRefObject<Player>,
  ballsRef: MutableRefObject<Entity[]>,
  originalAttrsRef: MutableRefObject<any>,
  burstTimerRef: MutableRefObject<number>,
  burstDurationRef: MutableRefObject<number>,
  pendingExplosionsRef: MutableRefObject<any[]>,
  character: Character,
  tools: {
    createAnnihilation: (x: number, y: number) => void,
    performExplosion: (pos: Vector2D, combo: number, mult: number) => void
  }
) => {
  if (originalAttrsRef.current) {
    const originalAttrs = originalAttrsRef.current;
    originalAttrsRef.current = null;
    if (character.abilities?.onBurstEnd) {
      character.abilities.onBurstEnd(playerRef.current, ballsRef.current, tools.createAnnihilation, tools.performExplosion);
    }
    playerRef.current.attrs = { ...originalAttrs };
  }
  burstTimerRef.current = 0;
  burstDurationRef.current = 0;
  pendingExplosionsRef.current = [];
};

export const triggerBurst = (
  playerRef: MutableRefObject<Player>,
  ballsRef: MutableRefObject<Entity[]>,
  effectsRef: MutableRefObject<Effect[]>,
  originalAttrsRef: MutableRefObject<any>,
  burstTimerRef: MutableRefObject<number>,
  burstDurationRef: MutableRefObject<number>,
  screenShake: MutableRefObject<number>,
  character: Character,
  tools: {
    performExplosion: (pos: Vector2D, combo: number, mult: number) => void
  }
) => {
  const p = playerRef.current;
  if (p.burstEnergy >= 100) {
    p.burstEnergy = 0; 
    const duration = (p.attrs.burstType === 'INVINC_5' || p.attrs.burstType === 'TIME_RELATIVITY' || p.attrs.burstType === 'QUANTUM_EXPLOSION' || p.attrs.burstType === 'QUANTUM_OVERLOAD' || p.attrs.burstType === 'QUANTUM_BLINK') ? 5000 : 3000; 
    p.invincibilityTimer = duration;
    burstTimerRef.current = duration;
    burstDurationRef.current = duration;
    screenShake.current = 25; 
    originalAttrsRef.current = { ...p.attrs };

    if (character.abilities?.onBurstStart) {
      character.abilities.onBurstStart(p, ballsRef.current);
    } else {
      if (p.attrs.burstType === 'TEMPORARY_BALLS') {
         for(let i=0; i<2; i++) {
            ballsRef.current.push({ 
              pos: { x: p.pos.x, y: p.pos.y - 20 }, 
              vel: { x: (Math.random() - 0.5) * 6, y: -p.attrs.ballSpeed }, 
              radius: p.attrs.ballSize, isTemporary: true, gravityCooldown: 400 
            });
         }
      }
    }

    switch (p.attrs.burstType) {
      case 'PADDLE_XL': p.attrs.paddleWidth += 100; break;
      case 'BALL_XL': p.attrs.ballSize += 15; break;
      case 'STATS_UP': p.attrs.attack += 6; p.attrs.defense += 1.5; break;
      case 'QUANTUM_EXPLOSION':
        ballsRef.current.forEach(ball => {
          tools.performExplosion(ball.pos, ball.bounceCount || 0, 2.0);
        });
        break;
    }

    for(let i=0; i<30; i++) {
        effectsRef.current.push({
            pos: { x: p.pos.x, y: p.pos.y }, vel: { x: (Math.random()-0.5)*15, y: (Math.random()-0.5)*15 },
            life: 1.5, color: '#22d3ee', size: 8
        });
    }
  }
};
