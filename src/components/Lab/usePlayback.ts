import { useEffect, useState } from 'react';

/** На обычной скорости весь опыт проходит за столько секунд */
const SECONDS = 24;

/** Проигрывает опыт от первого дня до последнего */
export const usePlayback = (maxDay: number) => {
  const [day, setDay] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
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
      setDay((d) => Math.min(maxDay, d + (passed * speed * maxDay) / SECONDS));
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [isPlaying, speed, maxDay]);

  const isOver = day >= maxDay;
  if (isOver && isPlaying) setIsPlaying(false);
  if (isOver && !isSeen) setIsSeen(true);

  return {
    day, isPlaying, isOver, isSeen, speed, setSpeed,
    jump: (to: number) => { setIsPlaying(false); setDay(Math.min(maxDay, Math.max(0, to))); },
    toggle: () => { if (isOver) setDay(0); setIsPlaying(!isPlaying); },
    skip: () => setDay(maxDay),
  };
};
