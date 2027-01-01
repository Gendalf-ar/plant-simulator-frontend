import type { StoreApi } from 'zustand';
import { findStrain } from '../config/seeds/registry';
import { getNow } from '../utils/clock';
import { EMPTY_TRAY, getDone, TRAY_SLOTS } from '../utils/sprouting';
import type { Tray, TraySeed } from '../utils/sprouting';

/** Блюдце, на котором семена проращивают до посадки. Часть игрового хранилища */
export interface TrayState {
  tray: Tray;
  /** Кладёт семя из инвентаря на салфетку */
  soakSeed: (strainId: string) => boolean;
  /** Меняет воду или место. Уже выросший корешок остаётся */
  setTray: (change: Partial<Pick<Tray, 'water' | 'place'>>) => void;
  /** Забирает семя для посадки. В done – насколько оно готово */
  takeSprout: (id: string) => TraySeed | null;
}

interface Owner extends TrayState {
  useSeed: (strainId: string) => boolean;
}

export const createTray = <T extends Owner>(setState: StoreApi<T>['setState'], get: () => T): TrayState => {
  /** Переводит всё, что выросло, на нынешнее время */
  const settle = (): Tray => {
    const now = getNow();
    const { tray } = get();
    return { ...tray, at: now, seeds: tray.seeds.map((s) => ({ ...s, done: getDone(s, findStrain(s.strainId), tray, now) })) };
  };
  const set = (tray: Tray) => setState({ tray } as Partial<T>);

  return {
    tray: EMPTY_TRAY,

    soakSeed: (strainId) => {
      if (!findStrain(strainId) || get().tray.seeds.length >= TRAY_SLOTS || !get().useSeed(strainId)) return false;
      const tray = settle();
      set({ ...tray, seeds: [...tray.seeds, { id: `${getNow().toString(36)}${Math.random().toString(36).slice(2, 6)}`, strainId, done: 0 }] });
      return true;
    },

    setTray: (change) => set({ ...settle(), ...change }),

    takeSprout: (id) => {
      const tray = settle();
      const seed = tray.seeds.find((s) => s.id === id);
      if (!seed) return null;
      set({ ...tray, seeds: tray.seeds.filter((s) => s !== seed) });
      return seed;
    },
  };
};
