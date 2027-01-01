import { useEffect, useState } from 'react';
import { getNow } from '../utils/clock';

const getHour = () => new Date(getNow()).getHours();

/** Который час. Меняется сам, поэтому лампа гаснет по таймеру и в саду, где больше ничего не происходит */
export const useHour = (): number => {
  const [, setHour] = useState(getHour);
  useEffect(() => {
    const timer = setInterval(() => setHour(getHour()), 1000);
    return () => clearInterval(timer);
  }, []);
  return getHour();
};
