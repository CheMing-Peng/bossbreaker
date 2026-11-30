
import { useRef, useEffect } from 'react';

const STEP_MS = 1000 / 60;
const MAX_FRAME_MS = 3 * STEP_MS;
const STEP_TOLERANCE_MS = 0.001;

/**
 * useGameLoop Hook
 * @param callback 每個固定遊戲步長執行的邏輯函數
 * @param isActive 是否啟用循環控制
 */
export const useGameLoop = (callback: (time: number) => void, isActive: boolean) => {
  const requestRef = useRef<number | null>(null);
  const callbackRef = useRef(callback);

  // 每次組件渲染後更新 callback 引用
  // 這樣在 animate 的遞迴閉包中，callbackRef.current 永遠指向最新生成的邏輯函數
  useEffect(() => {
    callbackRef.current = callback;
  }, [callback]);

  useEffect(() => {
    if (!isActive) {
      if (requestRef.current !== null) {
        cancelAnimationFrame(requestRef.current);
        requestRef.current = null;
      }
      return;
    }

    let previousFrameTime: number | null = null;
    let accumulatedTime = 0;

    const animate = (time: number) => {
      // 球速與碰撞以每步為單位。固定每秒 60 步，長時間中斷後最多補三步。
      const elapsed = previousFrameTime === null ? STEP_MS : time - previousFrameTime;
      previousFrameTime = time;
      accumulatedTime = Math.min(accumulatedTime + elapsed, MAX_FRAME_MS);

      while (accumulatedTime + STEP_TOLERANCE_MS >= STEP_MS) {
        accumulatedTime -= STEP_MS;
        callbackRef.current(Math.min(time, time - accumulatedTime));
      }
      requestRef.current = requestAnimationFrame(animate);
    };

    // 啟動循環
    requestRef.current = requestAnimationFrame(animate);

    // 清理機制：組件卸載或暫停時停止循環
    return () => {
      if (requestRef.current !== null) {
        cancelAnimationFrame(requestRef.current);
        requestRef.current = null;
      }
    };
  }, [isActive]);
};
