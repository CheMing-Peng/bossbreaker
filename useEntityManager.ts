
import { useRef } from 'react';
import { Entity, Boss, Effect, LevelPhase, Vector2D } from './types';

export const useEntityManager = () => {
  const ballsRef = useRef<Entity[]>([]);
  const bossRef = useRef<Boss | null>(null);
  const minionsRef = useRef<Entity[]>([]);
  const bulletsRef = useRef<Entity[]>([]);
  const effectsRef = useRef<Effect[]>([]);
  const phaseRef = useRef<LevelPhase>(LevelPhase.MINIONS);
  const phaseTimerRef = useRef<number>(0);
  const isBossDefeatedRef = useRef<boolean>(false);
  
  const spawnedMinionsCountRef = useRef<number>(0);
  const lastMinionSpawnTimeRef = useRef<number>(0);
  const totalMinionsQuotaRef = useRef<number>(0);

  const pendingExplosionsRef = useRef<{ball: Entity, time: number, combo: number, lastPos: Vector2D}[]>([]);

  const reset = () => {
    ballsRef.current = [];
    bossRef.current = null;
    minionsRef.current = [];
    bulletsRef.current = [];
    effectsRef.current = [];
    phaseRef.current = LevelPhase.MINIONS;
    phaseTimerRef.current = 0;
    isBossDefeatedRef.current = false;
    spawnedMinionsCountRef.current = 0;
    lastMinionSpawnTimeRef.current = 0;
    pendingExplosionsRef.current = [];
  };

  return {
    ballsRef,
    bossRef,
    minionsRef,
    bulletsRef,
    effectsRef,
    phaseRef,
    phaseTimerRef,
    isBossDefeatedRef,
    spawnedMinionsCountRef,
    lastMinionSpawnTimeRef,
    totalMinionsQuotaRef,
    pendingExplosionsRef,
    reset
  };
};
