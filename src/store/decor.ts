import type { StoreApi } from 'zustand';
import { findDecor, getDecorPlaces, isGiftOnly } from '../data/decor';
import type { DecorPlace, DecorSetup } from '../data/decor';
import type { Achievement } from '../types/game';
import { updateRosinAchievements } from '../utils/rosinAchievements';
import type { BreedingState } from './breeding';
import type { ProcessingState } from './processing';

/** Украшения сада. Часть игрового хранилища */
export interface DecorState {
  /** Купленные украшения */
  decorOwned: string[];
  /** Что где стоит */
  decor: DecorSetup;
  /** Покупает и сразу ставит. place нужен только фигуркам */
  buyDecor: (id: string, place?: DecorPlace) => boolean;
  placeDecor: (id: string, place?: DecorPlace) => boolean;
  clearDecor: (place: DecorPlace) => void;
}

interface Owner extends DecorState, Pick<ProcessingState, 'rosinStats' | 'pressNotes'>, Pick<BreedingState, 'ownStrains'> {
  profile: { coins: number; experience: number; level: number; totalHarvests: number };
  achievements: Achievement[];
}

/** Набор, в котором украшение поставлено на место. Одна и та же фигурка не может стоять с двух сторон */
export const withDecor = (setup: DecorSetup, id: string, place?: DecorPlace): DecorSetup => {
  const item = findDecor(id);
  if (!item) return setup;
  const places = getDecorPlaces(item.kind);
  const target = place && places.includes(place) ? place : places.find((p) => setup[p] === id) ?? places.find((p) => !setup[p]) ?? places[0];
  const rest = Object.entries(setup).filter(([, value]) => value !== id);
  return { ...Object.fromEntries(rest), [target]: id };
};

export const createDecor = <T extends Owner>(setState: StoreApi<T>['setState'], get: () => T): DecorState => {
  const set = (change: Partial<Owner>) => setState(change as Partial<T>);
  return {
    decorOwned: [],
    decor: {},

    buyDecor: (id, place) => {
      const item = findDecor(id);
      const { profile, decorOwned, decor } = get();
      if (!item || isGiftOnly(item) || decorOwned.includes(id) || profile.level < item.level || profile.coins < item.price) return false;
      set({ profile: { ...profile, coins: profile.coins - item.price }, decorOwned: [...decorOwned, id], decor: withDecor(decor, id, place) });
      set({ achievements: updateRosinAchievements(get().achievements, get()) });
      return true;
    },

    placeDecor: (id, place) => {
      if (!get().decorOwned.includes(id)) return false;
      set({ decor: withDecor(get().decor, id, place) });
      return true;
    },

    clearDecor: (place) => set({ decor: Object.fromEntries(Object.entries(get().decor).filter(([key]) => key !== place)) }),
  };
};
