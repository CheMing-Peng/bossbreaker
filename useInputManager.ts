import React, { useRef, useEffect } from 'react';
import { Vector2D, Player } from './types';

// Add React import to fix 'Cannot find namespace React' error when using RefObject and MutableRefObject
export const useInputManager = (
  canvasRef: React.RefObject<HTMLCanvasElement | null>,
  playerRef: React.MutableRefObject<Player>,
  enabled: boolean,
  onBurstTrigger: () => void
) => {
  const isPressing = useRef<boolean>(false);
  const lastTouchPos = useRef<Vector2D | null>(null);
  const lastTouchTime = useRef<number>(0);
  const touchStartPos = useRef<Vector2D | null>(null);
  const burstTriggeredThisPress = useRef<boolean>(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const handleStart = (e: TouchEvent | MouseEvent) => {
      if (!enabled) return;
      if ('touches' in e) e.preventDefault();
      
      const rect = canvas.getBoundingClientRect();
      const x = ('touches' in e ? e.touches[0].clientX : (e as MouseEvent).clientX) - rect.left;
      const y = ('touches' in e ? e.touches[0].clientY : (e as MouseEvent).clientY) - rect.top;
      
      lastTouchPos.current = { x, y };
      lastTouchTime.current = performance.now();
      touchStartPos.current = { x, y };
      isPressing.current = true;
      burstTriggeredThisPress.current = false;
    };

    const handleMove = (e: TouchEvent | MouseEvent) => {
      if (!enabled) return;
      if ('touches' in e) e.preventDefault();
      if (!isPressing.current) return;

      const rect = canvas.getBoundingClientRect();
      const x = ('touches' in e ? e.touches[0].clientX : (e as MouseEvent).clientX) - rect.left;
      const y = ('touches' in e ? e.touches[0].clientY : (e as MouseEvent).clientY) - rect.top;
      const now = performance.now();
      
      if (lastTouchPos.current && touchStartPos.current) {
        const deltaX = (x - lastTouchPos.current.x);
        const deltaY = (y - lastTouchPos.current.y);
        const deltaTime = now - lastTouchTime.current;
        const totalSwipeDownY = y - touchStartPos.current.y;

        // 爆裂手勢檢測
        if (!burstTriggeredThisPress.current && playerRef.current.burstEnergy >= 100) {
          if (deltaY / Math.max(1, deltaTime) > 0.5 && totalSwipeDownY >= 100) {
            onBurstTrigger();
            burstTriggeredThisPress.current = true;
          }
        }

        // 更新玩家位置
        const p = playerRef.current;
        p.pos.x = Math.max(
          p.attrs.hitboxWidth / 2, 
          Math.min(canvas.width - p.attrs.hitboxWidth / 2, p.pos.x + deltaX * 1.5)
        );
      }
      
      lastTouchPos.current = { x, y };
      lastTouchTime.current = now;
    };

    const handleEnd = () => {
      isPressing.current = false;
      lastTouchPos.current = null;
      touchStartPos.current = null;
    };
    if (!enabled) {
      handleEnd();
      return;
    }

    // 監聽器註冊
    window.addEventListener('mousedown', handleStart);
    window.addEventListener('mousemove', handleMove);
    window.addEventListener('mouseup', handleEnd);
    canvas.addEventListener('touchstart', handleStart, { passive: false });
    canvas.addEventListener('touchmove', handleMove, { passive: false });
    canvas.addEventListener('touchend', handleEnd, { passive: false });
    canvas.addEventListener('touchcancel', handleEnd);

    return () => {
      window.removeEventListener('mousedown', handleStart);
      window.removeEventListener('mousemove', handleMove);
      window.removeEventListener('mouseup', handleEnd);
      canvas.removeEventListener('touchstart', handleStart);
      canvas.removeEventListener('touchmove', handleMove);
      canvas.removeEventListener('touchend', handleEnd);
      canvas.removeEventListener('touchcancel', handleEnd);
    };
  }, [canvasRef, enabled, onBurstTrigger, playerRef]);

  return { isPressing };
};
