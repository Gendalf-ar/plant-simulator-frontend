import type { StoreApi } from 'zustand';
import { isUnnamed, toUnnamed } from '../config/seeds/unnamed';
import { getNow } from '../utils/clock';
import type { TraySeed } from '../utils/sprouting';
import { chooseUnnamed } from '../utils/unnamed';
import type { Album } from '../data/album';

/** С этого уровня в урожае попадаются семена без подписи */
export const UNNAMED_LEVEL = 3;
/** Новое семя найдётся не раньше чем через столько дней */
const PAUSE_MS = 3 * 86_400_000;

/** Семена неизвестных сортов. Часть игрового хранилища */
export interface UnnamedState {
  /** Когда нашлось последнее семя */
  unnamedAt: number;
  /** Ищет семя в собранном урожае. isGrowing – такое растение уже есть в саду. true – нашлось */
  findUnnamed: (isGrowing: boolean) => boolean;
  /** Игрок узнал сорт: сервер даст жетон, а пакет семян этого сорта остаётся игроку */
  noteRecognized: (strainId: string) => void;
}

interface Owner extends UnnamedState {
  profile: { level: number };
  album: Album;
  inventory: { id: string; quantity: number }[];
  tray: { seeds: TraySeed[] };
  activity: { orders: number; eventWeeks: number[]; recognized?: number };
  addSeed: (strainId: string) => boolean;
}

export const createUnnamed = <T extends Owner>(setState: StoreApi<T>['setState'], get: () => T): UnnamedState => {
  const set = (change: Partial<Owner>) => setState(change as Partial<T>);
  return {
    unnamedAt: 0,

    findUnnamed: (isGrowing) => {
      const { profile, album, inventory, tray, unnamedAt } = get();
      const now = getNow();
      const hasOne = isGrowing || inventory.some((i) => i.quantity > 0 && isUnnamed(i.id)) || tray.seeds.some((s) => isUnnamed(s.strainId));
      if (profile.level < UNNAMED_LEVEL || hasOne || now < unnamedAt + PAUSE_MS) return false;
      if (!get().addSeed(toUnnamed(chooseUnnamed(profile.level, album).id))) return false;
      set({ unnamedAt: now });
      return true;
    },

    noteRecognized: (strainId) => {
      set({ activity: { ...get().activity, recognized: (get().activity.recognized ?? 0) + 1 } });
      get().addSeed(strainId);
    },
  };
};
