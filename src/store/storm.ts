import type { StoreApi } from 'zustand';
import { getNow } from '../utils/clock';
import { getLocalDate } from '../utils/localDate';
import { getGround, MULCH_LEAVES, planStorm, SHELTERS, STORM_LEVEL, STRAW_PRICE } from '../utils/storm';
import type { Calendar, ShelterId, Storm, StormGear, StormKind } from '../utils/storm';
import { MAX_COMPOST, settleCompost } from '../utils/soilLife';
import type { Compost } from '../utils/soilLife';

/** Чем закончилась непогода. Показывается один раз */
export interface StormReport { kind: StormKind; /** Растений под защитой и без неё */ safe: number; hurt: number; /** Сколько закалилось */ hard: number; /** Игрока не было, и никто не пострадал */ isAway: boolean }

/** Непогода и защита от неё. Часть игрового хранилища */
export interface StormState {
  storm: Storm | null;
  /** День, на который непогода уже назначена */
  stormDay: string;
  /** Купленные средства защиты */
  shelters: ShelterId[];
  /** Просит ли игрок бота предупреждать */
  stormAlert: boolean;
  stormReport: StormReport | null;
  /** Назначает непогоду на сегодня */
  refreshStorm: () => void;
  buyShelter: (id: ShelterId) => boolean;
  /** Готовит сад к непогоде. count – сколько растений мульчировать */
  useShelter: (id: ShelterId, count: number) => boolean;
  setStormAlert: (isOn: boolean) => void;
  closeStormReport: () => void;
}

interface Owner extends StormState, Calendar {
  profile: { coins: number; level: number };
  selectedEquipment: StormGear;
  compost: Compost;
}

/** Цена мульчи: сначала ботва из кучи, чего не хватило – солома за монеты */
export const getMulchCost = (compost: Compost, count: number, now: number): { leaves: number; coins: number } => {
  const need = count * MULCH_LEAVES;
  const leaves = Math.min(need, settleCompost(compost, now).raw);
  return { leaves, coins: Math.ceil(((need - leaves) / MULCH_LEAVES) * STRAW_PRICE - 1e-6) };
};

export const createStorm = <T extends Owner>(setState: StoreApi<T>['setState'], get: () => T): StormState => {
  const set = (change: Partial<Owner>) => setState(change as Partial<T>);
  return {
    storm: null,
    stormDay: '',
    shelters: [],
    stormAlert: false,
    stormReport: null,

    refreshStorm: () => {
      const { profile, selectedEquipment, storm, stormDay } = get();
      const ground = getGround(selectedEquipment.boxId);
      const now = getNow();
      const today = getLocalDate(now);
      if (storm || stormDay >= today || profile.level < STORM_LEVEL || ground === 'inside') return;
      set({ storm: planStorm(get(), ground, now), stormDay: today });
    },

    buyShelter: (id) => {
      const { profile, shelters } = get();
      const price = SHELTERS[id]?.price;
      if (!price || shelters.includes(id) || profile.coins < price) return false;
      set({ profile: { ...profile, coins: profile.coins - price }, shelters: [...shelters, id] });
      return true;
    },

    useShelter: (id, count) => {
      const { storm, shelters, compost, profile } = get();
      const now = getNow();
      if (!storm || now >= storm.until || storm.done.includes(id)) return false;
      const ready = { storm: { ...storm, done: [...storm.done, id] } };
      if (id !== 'mulch') {
        if (!shelters.includes(id)) return false;
        set(ready);
        return true;
      }
      const cost = getMulchCost(compost, count, now);
      if (count <= 0 || profile.coins < cost.coins) return false;
      const heap = settleCompost(compost, now);
      set({
        ...ready,
        profile: { ...profile, coins: profile.coins - cost.coins },
        ...(cost.leaves > 0 && { compost: { ...heap, raw: Math.min(MAX_COMPOST, Math.max(0, heap.raw - cost.leaves)) } }),
      });
      return true;
    },

    setStormAlert: (stormAlert) => set({ stormAlert }),
    closeStormReport: () => set({ stormReport: null }),
  };
};
