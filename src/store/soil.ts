import type { StoreApi } from 'zustand';
import { SOIL_LEVEL } from '../data/soil';
import { getComponentLock, getComponents, getMixId, getMixPrice, parseMix } from '../utils/soil';
import type { Recipe } from '../utils/soil';

export const MAX_MIXES = 12;
export const MAX_MIX_NAME = 24;
/** Больше на складе не держим: запас на десяток самых больших горшков */
export const MAX_LITERS = 200;

export interface SoilMix {
  /** Рецепт в виде номера, см. utils/soil.ts */
  id: string;
  name: string;
  liters: number;
}

/** Свои смеси земли. Часть игрового хранилища */
export interface SoilState {
  mixes: SoilMix[];
  /** Почему замесить нельзя. null – можно */
  getMixProblem: (recipe: Recipe, liters: number) => string | null;
  /** Покупает компоненты и кладёт смесь на склад. Прежняя смесь с тем же рецептом пополняется */
  mixSoil: (recipe: Recipe, liters: number, name: string) => boolean;
  /** Берёт землю на один горшок */
  spendMix: (id: string, liters: number) => boolean;
  deleteMix: (id: string) => void;
}

interface Owner extends SoilState {
  profile: { coins: number; level: number };
  inventory: { id: string; quantity: number }[];
}

export const createSoil = <T extends Owner>(setState: StoreApi<T>['setState'], get: () => T): SoilState => {
  const set = (change: Partial<Owner>) => setState(change as Partial<T>);
  return {
    mixes: [],

    getMixProblem: (recipe, liters) => {
      const { mixes, profile, inventory } = get();
      const id = getMixId(recipe);
      if (profile.level < SOIL_LEVEL) return `Замесы откроются на ${SOIL_LEVEL} уровне`;
      if (!parseMix(id)) return 'Соберите ровно 100% хотя бы из двух компонентов';
      if (getComponents(recipe).some(({ component }) => getComponentLock(component, profile.level, inventory))) return 'Не все компоненты вам доступны';
      const same = mixes.find((m) => m.id === id);
      if (!same && mixes.length >= MAX_MIXES) return 'Рецептов слишком много: удалите лишний';
      if (!Number.isInteger(liters) || liters <= 0) return 'Выберите, сколько замесить';
      if ((same?.liters ?? 0) + liters > MAX_LITERS) return `Хранить можно до ${MAX_LITERS} л каждой смеси`;
      return profile.coins < getMixPrice(recipe, liters) ? 'Не хватает монет' : null;
    },

    mixSoil: (recipe, liters, name) => {
      if (get().getMixProblem(recipe, liters)) return false;
      const { mixes, profile } = get();
      const id = getMixId(recipe);
      const same = mixes.find((m) => m.id === id);
      const mixed = { id, name: name.trim().slice(0, MAX_MIX_NAME) || same?.name || 'Моя смесь', liters: (same?.liters ?? 0) + liters };
      set({
        profile: { ...profile, coins: profile.coins - getMixPrice(recipe, liters) },
        mixes: same ? mixes.map((m) => (m === same ? mixed : m)) : [...mixes, mixed],
      });
      return true;
    },

    spendMix: (id, liters) => {
      const mix = get().mixes.find((m) => m.id === id);
      if (!mix || mix.liters < liters) return false;
      set({ mixes: get().mixes.map((m) => (m === mix ? { ...m, liters: m.liters - liters } : m)) });
      return true;
    },

    deleteMix: (id) => set({ mixes: get().mixes.filter((m) => m.id !== id) }),
  };
};
