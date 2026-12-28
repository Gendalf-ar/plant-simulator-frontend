import { useEffect, useState } from 'react';

/** На обычной скорости весь опыт проходит за столько секунд */
const SECONDS = 24;

/** Проигрывает опыт от первого дня до последнего */
export const usePlayback = (maxDay: number, from = 0, isAuto = false) => {
  const [day, setDay] = useState(from);
  const [isPlaying, setIsPlaying] = useState(isAuto);
  const [speed, setSpeed] = useState(1);
  /** Досмотрено до конца хотя бы раз */
  const [isSeen, setIsSeen] = useState(false);

  useEffect(() => {
    if (!isPlaying) return;
    let last = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      // Пока игра свёрнута, опыт стоит на месте
      const passed = Math.min(100, now - last) / 1000;
      last = now;
      setDay((d) => Math.min(maxDay, d + (passed * speed * (maxDay - from)) / SECONDS));
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [isPlaying, speed, maxDay, from]);

  const isOver = day >= maxDay;
  if (isOver && isPlaying) setIsPlaying(false);
  if (isOver && !isSeen) setIsSeen(true);

  return {
    day, isPlaying, isOver, isSeen, speed, setSpeed,
    jump: (to: number) => { setIsPlaying(false); setDay(Math.min(maxDay, Math.max(from, to))); },
    toggle: () => { if (isOver) setDay(from); setIsPlaying(!isPlaying); },
    skip: () => setDay(maxDay),
  };
};
