import { getNow } from '../utils/clock';
import { useEffect, useState } from 'react';

/** Текущее время, которое обновляется раз в несколько секунд */
export const useNow = (everyMs = 5000): number => {
  const [now, setNow] = useState(() => getNow());
  useEffect(() => {
    const timer = setInterval(() => setNow(getNow()), everyMs);
    return () => clearInterval(timer);
  }, [everyMs]);
  return now;
};
