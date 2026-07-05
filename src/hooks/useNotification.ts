// src/hooks/useNotification.ts

import { useNotificationStore } from '../store/notificationStore';

export const useNotification = () => {
  const show = useNotificationStore((state) => state.show);
  return {
    success: (msg: string) => show(msg, 'success'),
    error: (msg: string) => show(msg, 'error'),
    info: (msg: string) => show(msg, 'info'),
    warning: (msg: string) => show(msg, 'warning'),
  };
};