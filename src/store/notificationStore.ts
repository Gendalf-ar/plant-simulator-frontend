// src/store/notificationStore.ts

import { create } from 'zustand';

export type NotificationType = 'success' | 'error' | 'info' | 'warning';

interface NotificationState {
  message: string | null;
  type: NotificationType | null;
  visible: boolean;
  show: (message: string, type?: NotificationType) => void;
  hide: () => void;
}

export const useNotificationStore = create<NotificationState>((set) => ({
  message: null,
  type: null,
  visible: false,
  show: (message, type = 'info') =>
    set({ message, type, visible: true }),
  hide: () =>
    set({ visible: false, message: null, type: null }),
}));