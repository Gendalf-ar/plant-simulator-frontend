import { useEffect, useState } from 'react';

/** Текущее время, которое обновляется раз в несколько секунд */
export const useNow = (everyMs = 5000): number => {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), everyMs);
    return () => clearInterval(timer);
  }, [everyMs]);
  return now;
};
