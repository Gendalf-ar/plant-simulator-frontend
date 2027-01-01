import type { StoreApi } from 'zustand';
import { SOIL_LEVEL } from '../data/soil';
import { getComponentLock, getComponents, getMixId, getMixPrice, getPotLiters, parseMix } from '../utils/soil';
import type { Recipe } from '../utils/soil';
import { getLeaves, getSoilLoss, getStartLife, isSalted, MAX_COMPOST, planCompost, settleCompost, tenth } from '../utils/soilLife';
import type { Compost } from '../utils/soilLife';
import type { PlantState } from '../types/plant';
import { getNow } from '../utils/clock';

export const MAX_MIXES = 12;
export const MAX_MIX_NAME = 24;
/** Больше на складе не держим: запас на десяток самых больших горшков */
export const MAX_LITERS = 200;

export interface SoilMix {
  /** Рецепт в виде номера, см. utils/soil.ts */
  id: string;
  name: string;
  liters: number;
  /** Плодородие, 0–100. Нет у смесей, замешанных до его появления */
  life?: number;
}

/** Что осталось от растения, когда горшок освободился */
export interface SoilReturn {
  /** Название смеси, в которую вернулась земля, и её плодородие. Нет – росло не в своей смеси */
  mix?: { name: string; life: number };
  /** Литры ботвы для компоста */
  leaves: number;
  isSalted: boolean;
}

export const getMixLife = (mix: SoilMix): number => mix.life ?? getStartLife(parseMix(mix.id));
/** Старая и новая земля перемешиваются, плодородие – среднее */
const blendLife = (mix: SoilMix | undefined, liters: number, life: number) =>
  tenth(mix?.liters ? (getMixLife(mix) * mix.liters + life * liters) / (mix.liters + liters) : life);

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
  compost: Compost;
  /** Земля после растения возвращается в свою смесь, а ботва ложится в компост */
  returnSoil: (plant: PlantState) => SoilReturn | null;
  /** Кормит смесь готовым компостом, за монеты – вместе с микробами */
  feedMix: (id: string, withMicrobes: boolean) => boolean;
}

interface Owner extends SoilState {
  profile: { coins: number; level: number };
  inventory: { id: string; quantity: number }[];
}

export const createSoil = <T extends Owner>(setState: StoreApi<T>['setState'], get: () => T): SoilState => {
  const set = (change: Partial<Owner>) => setState(change as Partial<T>);
  return {
    mixes: [],
    compost: { raw: 0, ready: 0, at: 0 },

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
      const mixed = { id, name: name.trim().slice(0, MAX_MIX_NAME) || same?.name || 'Моя смесь', liters: (same?.liters ?? 0) + liters, life: blendLife(same, liters, getStartLife(recipe)) };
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

    returnSoil: (plant) => {
      const { mixes, compost, profile } = get();
      const liters = getPotLiters(plant.potId);
      const leaves = profile.level >= SOIL_LEVEL ? getLeaves(plant, liters) : 0;
      if (leaves > 0) {
        const heap = settleCompost(compost, getNow());
        set({ compost: { ...heap, raw: Math.min(MAX_COMPOST, heap.raw + leaves) } });
      }
      const recipe = parseMix(plant.substrateId);
      const same = mixes.find((m) => m.id === plant.substrateId);
      if (!recipe || (!same && mixes.length >= MAX_MIXES)) return leaves > 0 ? { leaves, isSalted: false } : null;
      const life = Math.max(0, (plant.soilLife ?? getStartLife(recipe)) - getSoilLoss(plant));
      const returned: SoilMix = {
        id: plant.substrateId!,
        name: same?.name ?? 'Земля из горшка',
        liters: Math.min(MAX_LITERS, (same?.liters ?? 0) + liters),
        life: blendLife(same, liters, life),
      };
      set({ mixes: same ? mixes.map((m) => (m === same ? returned : m)) : [...mixes, returned] });
      return { mix: { name: returned.name, life: returned.life! }, leaves, isSalted: isSalted(plant) };
    },

    feedMix: (id, withMicrobes) => {
      const { mixes, compost, profile } = get();
      const mix = mixes.find((m) => m.id === id);
      const heap = settleCompost(compost, getNow());
      const plan = mix && planCompost({ liters: mix.liters, life: getMixLife(mix) }, heap.ready, withMicrobes);
      if (!plan || profile.coins < plan.price) return false;
      set({
        profile: { ...profile, coins: profile.coins - plan.price },
        compost: { ...heap, ready: Math.max(0, heap.ready - plan.liters) },
        mixes: mixes.map((m) => (m === mix ? { ...m, life: plan.life } : m)),
      });
      return true;
    },

    deleteMix: (id) => set({ mixes: get().mixes.filter((m) => m.id !== id) }),
  };
};
