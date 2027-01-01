import type { StoreApi } from 'zustand';
import type { Delivery } from '../api/rarityApi';
import { describeRarity, getGearType } from '../data/rarity';
import type { DecorState } from './decor';

/** Столько последних недель с полученным призом помнит игра */
const MAX_WEEKS = 10;

/** Вещи из лавки редкостей и то, за что сервер даёт жетоны. Часть игрового хранилища */
export interface RarityState {
  /** По этим числам сервер начисляет жетоны */
  activity: { orders: number; eventWeeks: number[]; recognized?: number };
  countOrder: () => void;
  countEventPrize: (week: number) => void;
  /** Номера вещей с сервера, которые уже лежат в этом сохранении */
  takenDeliveries: number[];
  /** Кладёт вещь игроку. false – она уже получена или игра такой ещё не знает */
  takeDelivery: (delivery: Delivery) => boolean;
  frames: string[];
  frame: string | null;
  setFrame: (id: string | null) => void;
}

interface Owner extends RarityState, Pick<DecorState, 'decorOwned'> {
  addSeed: (strainId: string) => boolean;
  buyEquipment: (type: string, id: string, price?: number) => boolean;
}

const withItem = (list: string[], id: string) => (list.includes(id) ? list : [...list, id]);

export const createRarity = <T extends Owner>(setState: StoreApi<T>['setState'], get: () => T): RarityState => {
  const set = (change: Partial<Owner>) => setState(change as Partial<T>);
  return {
    activity: { orders: 0, eventWeeks: [] },
    countOrder: () => set({ activity: { ...get().activity, orders: get().activity.orders + 1 } }),
    countEventPrize: (week) => set({ activity: { ...get().activity, eventWeeks: [...get().activity.eventWeeks, week].slice(-MAX_WEEKS) } }),

    takenDeliveries: [],
    takeDelivery: ({ id, itemId, kind, count }) => {
      if (get().takenDeliveries.includes(id) || !kind || !describeRarity(itemId, kind)) return false;
      set({ takenDeliveries: [...get().takenDeliveries, id] });
      if (kind === 'decor') set({ decorOwned: withItem(get().decorOwned, itemId) });
      else if (kind === 'frame') set({ frames: withItem(get().frames, itemId), frame: itemId });
      else for (let i = 0; i < count; i++) {
        if (kind === 'seeds') get().addSeed(itemId);
        else get().buyEquipment(getGearType(itemId), itemId, 0);
      }
      return true;
    },

    frames: [],
    frame: null,
    setFrame: (id) => {
      if (id === null || get().frames.includes(id)) set({ frame: id });
    },
  };
};
