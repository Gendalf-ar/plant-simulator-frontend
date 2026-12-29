import { create } from 'zustand';
import { getInitData } from '../api/http';
import { choosePrize, loadWheel, spinWheel } from '../api/wheelApi';
import type { WheelInfo } from '../api/wheelApi';
import { syncNow } from '../services/cloudSave';
import { useRarityStore } from './rarityStore';

interface WheelState {
  info: WheelInfo | null;
  failed: boolean;
  refresh: () => Promise<void>;
  /** Спрашивает у сервера, что выпало. Сам выигрыш приходит в сад только после collect. false – не получилось */
  spin: () => Promise<boolean>;
  /** Забирает выигрыш в сад */
  collect: () => Promise<void>;
  choose: (id: string) => Promise<boolean>;
}

/** Колесо удачи. Что выпало, решает сервер */
export const useWheelStore = create<WheelState>()((set, get) => ({
  info: null,
  failed: false,

  refresh: async () => {
    if (!getInitData()) return;
    try {
      set({ info: await loadWheel(), failed: false });
    } catch {
      set({ failed: true });
    }
  },

  spin: async () => {
    try {
      // Приз зависит от уровня и вещей, поэтому сервер должен знать о последних
      if (!(await syncNow())) return false;
      const { result, ...info } = await spinWheel();
      set({ info, failed: false });
      return result === 'ok';
    } catch {
      return false;
    }
  },

  collect: async () => {
    if (get().info?.last?.tokens) await useRarityStore.getState().refresh();
    else await syncNow();
  },

  choose: async (id) => {
    try {
      const { result, ...info } = await choosePrize(id);
      set({ info });
      if (result !== 'ok') return false;
      await syncNow();
      return true;
    } catch {
      return false;
    }
  },
}));

/** Главный приз выпал, но вещь ещё не выбрана */
export const isChoosing = (info: WheelInfo | null): boolean => !!info?.isOpen && !!info.last?.options && !info.last.chosen;
export const useWheelReady = (): boolean => useWheelStore(({ info }) => !!info?.canSpin || isChoosing(info));
