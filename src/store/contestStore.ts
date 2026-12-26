import { create } from 'zustand';
import { loadContest, sendContestPress, sendNameHidden } from '../api/contestApi';
import type { ContestInfo, ContestPrize, ContestSettings } from '../api/contestApi';
import { getInitData } from '../api/http';
import { useGameStore } from './gameStore';

interface ContestState {
  info: ContestInfo | null;
  failed: boolean;
  refresh: () => Promise<void>;
  /** Возвращают false, если сервер не ответил */
  press: (settings: ContestSettings) => Promise<boolean>;
  setHidden: (hidden: boolean) => Promise<boolean>;
}

export const useContestStore = create<ContestState>()((set) => {
  const update = async (load: () => Promise<ContestInfo>) => {
    try {
      set({ info: await load(), failed: false });
      return true;
    } catch {
      return false;
    }
  };
  return {
    info: null,
    failed: false,
    refresh: async () => {
      if (getInitData() && !(await update(loadContest))) set({ failed: true });
    },
    press: (settings) => update(() => sendContestPress(settings)),
    setHidden: (hidden) => update(() => sendNameHidden(hidden)),
  };
});

const NO_PRIZES: ContestPrize[] = [];

/** Призы за прошлые недели, которые игрок ещё не забрал */
export const useNewPrizes = (): ContestPrize[] => {
  const prizes = useContestStore((s) => s.info?.prizes ?? NO_PRIZES);
  const received = useGameStore((s) => s.receivedGifts);
  return prizes.filter((p) => !received.includes(p.giftId));
};
