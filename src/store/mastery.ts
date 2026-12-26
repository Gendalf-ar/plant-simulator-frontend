import type { StoreApi } from 'zustand';
import { getMasteryPrice, MASTERY_LEVEL, MAX_RANK } from '../data/mastery';
import type { Mastery, MasteryId } from '../data/mastery';

/** Мастерство: постоянные прибавки за монеты. Часть игрового хранилища */
export interface MasteryState {
  mastery: Mastery;
  buyMastery: (id: MasteryId) => boolean;
}

interface Owner extends MasteryState {
  profile: { coins: number; experience: number; level: number; totalHarvests: number };
}

export const createMastery = <T extends Owner>(setState: StoreApi<T>['setState'], get: () => T): MasteryState => ({
  mastery: {},

  buyMastery: (id) => {
    const { mastery, profile } = get();
    const rank = mastery[id] ?? 0;
    const price = getMasteryPrice(rank);
    if (profile.level < MASTERY_LEVEL || rank >= MAX_RANK || profile.coins < price) return false;
    setState({ mastery: { ...mastery, [id]: rank + 1 }, profile: { ...profile, coins: profile.coins - price } } as Partial<T>);
    return true;
  },
});
