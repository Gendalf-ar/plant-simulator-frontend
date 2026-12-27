import { useEffect, useRef } from 'react';

/** Свёрнутая игра стоит на паузе: дольше этого кадр не длится */
const MAX_FRAME_SECONDS = 0.1;

/** Вызывает onFrame на каждом кадре и говорит, сколько секунд прошло */
export const useFrames = (isRunning: boolean, onFrame: (seconds: number) => void) => {
  const latest = useRef(onFrame);
  useEffect(() => { latest.current = onFrame; }, [onFrame]);
  useEffect(() => {
    if (!isRunning) return;
    let last: number | null = null;
    let id = 0;
    const step = (now: number) => {
      if (last !== null) latest.current(Math.min(MAX_FRAME_SECONDS, (now - last) / 1000));
      last = now;
      id = requestAnimationFrame(step);
    };
    id = requestAnimationFrame(step);
    return () => cancelAnimationFrame(id);
  }, [isRunning]);
};
