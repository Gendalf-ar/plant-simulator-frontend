import type { PlantState } from '../types/plant';
import { SALT_LIMIT } from './nutrition';
import { getBushSize } from './pots';
import { getTrainingLook } from './training';

/** Чего не хватает листьям: азота, калия, фосфора. b – обожжены солями */
export type LeafSign = 'n' | 'k' | 'p' | 'b';

/** Ниже этого запаса нехватка видна на листьях. Тогда же игра просит подкормить */
const HUNGRY = 35;
/** Обычно голодают сразу по всему, и первым виден азот */
const NITROGEN_LEAD = 5;

type Fed = Pick<PlantState, 'stage' | 'nitrogen' | 'phosphorus' | 'potassium' | 'salts' | 'health'>;

/** Что видно на листьях и насколько сильно, от 0 до 1 */
export const getLeafSign = (plant: Fed): { sign: LeafSign; power: number } | null => {
  if (plant.stage === 'seed' || plant.health <= 0) return null;
  const toPower = (value: number) => Math.min(1, Math.max(0.2, Math.round(value * 10) / 10));
  const salts = plant.salts ?? 0;
  if (salts > SALT_LIMIT) return { sign: 'b', power: toPower(0.2 + (salts - SALT_LIMIT) / 40) };
  const levels: [LeafSign, number][] = [['n', plant.nitrogen - NITROGEN_LEAD], ['k', plant.potassium], ['p', plant.phosphorus]];
  const [sign, level] = levels.reduce((a, b) => (b[1] < a[1] ? b : a));
  const real = sign === 'n' ? level + NITROGEN_LEAD : level;
  return real < HUNGRY ? { sign, power: toPower(0.2 + (HUNGRY - real) / 25) } : null;
};

/** Всё, что в облике растения зависит от ухода: формировка, признаки на листьях и размер по горшку */
export const getPlantLook = (plant: PlantState) => {
  const found = getLeafSign(plant);
  return { ...getTrainingLook(plant), ...(plant.graft && plant.stage !== 'seed' && { grafted: true }), sign: found?.sign, signPower: found?.power, size: Math.round(getBushSize(plant) * 100) / 100 };
};
