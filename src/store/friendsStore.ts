import { create } from 'zustand';
import { getInitData } from '../api/http';
import { loadFriends, removeFriend } from '../api/friendsApi';
import type { FriendsInfo, Gift } from '../api/friendsApi';
import { useGameStore } from './gameStore';

interface FriendsState {
  info: FriendsInfo | null;
  failed: boolean;
  refresh: () => Promise<void>;
  /** Возвращает false, если сервер не ответил */
  remove: (id: number) => Promise<boolean>;
}

export const useFriendsStore = create<FriendsState>()((set) => ({
  info: null,
  failed: false,
  refresh: async () => {
    if (!getInitData()) return;
    try {
      set({ info: await loadFriends(), failed: false });
    } catch {
      set({ failed: true });
    }
  },
  remove: async (id) => {
    try {
      set({ info: await removeFriend(id), failed: false });
      return true;
    } catch {
      return false;
    }
  },
}));

const NO_GIFTS: Gift[] = [];

/** Подарки, которые игрок ещё не забрал */
export const useNewGifts = (): Gift[] => {
  const gifts = useFriendsStore((s) => s.info?.gifts ?? NO_GIFTS);
  const received = useGameStore((s) => s.receivedGifts);
  return gifts.filter((g) => !received.includes(g.id));
};
