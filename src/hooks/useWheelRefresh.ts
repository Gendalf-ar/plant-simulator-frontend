import { useEffect } from 'react';
import { useCloudStore } from '../store/cloudStore';
import { useWheelStore } from '../store/wheelStore';
import { getNow } from '../utils/clock';

/** Узнаёт у сервера, можно ли крутить колесо: при входе в игру и когда наступит новый день */
export const useWheelRefresh = () => {
  const { info, refresh } = useWheelStore();
  const isSynced = useCloudStore((s) => s.status === 'saved');
  const nextAt = info?.nextAt;

  useEffect(() => {
    if (isSynced) void refresh();
  }, [isSynced, refresh]);

  useEffect(() => {
    if (nextAt === undefined) return;
    const timer = setTimeout(() => void refresh(), Math.max(60_000, nextAt - getNow() + 1000));
    return () => clearTimeout(timer);
  }, [nextAt, refresh]);
};
