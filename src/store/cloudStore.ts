import { create } from 'zustand';

export type CloudStatus =
  | 'off' // игра открыта не в Telegram
  | 'loading'
  | 'saved'
  | 'offline'
  | 'expired' // Telegram-вход устарел, игру нужно открыть заново
  | 'outdated' // сохранение сделано более новой версией игры
  | 'conflict'
  | 'deleted'; // игрок удалил свои данные

export interface ProgressSummary {
  level: number;
  coins: number;
  harvests: number;
  plants: number;
  savedAt: number | null;
}

interface CloudState {
  status: CloudStatus;
  /** Можно показывать игру: сохранение загружено или ждать его больше нет смысла */
  ready: boolean;
  savedAt: number | null;
  conflict: { local: ProgressSummary; server: ProgressSummary } | null;
  /** Игрок ввёл код бета-тестера */
  isTester: boolean;
}

export const useCloudStore = create<CloudState>()(() => ({
  status: 'off',
  ready: true,
  savedAt: null,
  conflict: null,
  isTester: false,
}));
