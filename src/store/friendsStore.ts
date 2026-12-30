import { create } from 'zustand';
import { getInitData } from '../api/http';
import { helpFriend, loadFriends, removeFriend, sendTip } from '../api/friendsApi';
import type { FriendsInfo, Gift, HelpResult, Tip, TipResult } from '../api/friendsApi';
import type { TroubleId } from '../data/knowledge';
import { useGameStore } from './gameStore';

interface FriendsState {
  info: FriendsInfo | null;
  failed: boolean;
  refresh: () => Promise<void>;
  /** Возвращает false, если сервер не ответил */
  remove: (id: number) => Promise<boolean>;
  /** Поливает сад друга. null, если сервер не ответил */
  help: (id: number) => Promise<HelpResult | null>;
  /** Подсказывает другу, что с растением. null, если сервер не ответил */
  tip: (id: number, plant: number, trouble: TroubleId) => Promise<TipResult | null>;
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
  help: async (id) => {
    try {
      const { result, ...info } = await helpFriend(id);
      set({ info, failed: false });
      return result;
    } catch {
      return null;
    }
  },
  tip: async (id, plant, trouble) => {
    try {
      const { result, ...info } = await sendTip(id, plant, trouble);
      set({ info, failed: false });
      return result;
    } catch {
      return null;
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

/** Что друг подсказал об этой беде */
export const useTip = (plantId: string, trouble: TroubleId | undefined): Tip | undefined =>
  useFriendsStore((s) => s.info?.tips?.find((t) => t.plantId === plantId && t.trouble === trouble));

const NO_GIFTS: Gift[] = [];

/** Подарки, которые игрок ещё не забрал */
export const useNewGifts = (): Gift[] => {
  const gifts = useFriendsStore((s) => s.info?.gifts ?? NO_GIFTS);
  const received = useGameStore((s) => s.receivedGifts);
  return gifts.filter((g) => !received.includes(g.id));
};
