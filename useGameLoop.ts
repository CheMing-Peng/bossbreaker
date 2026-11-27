
import { useRef, useEffect } from 'react';

/**
 * useGameLoop Hook
 * @param callback 每一影格執行的邏輯函數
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

    const animate = (time: number) => {
      if (callbackRef.current) {
        callbackRef.current(time);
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
