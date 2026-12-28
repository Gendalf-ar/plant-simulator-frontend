import { getDefaultForm } from './forms';
import type { FruitForm } from './forms';
import { expressColor } from './genetics';
import type { FruitColor } from './genetics';
import { findStrain } from './registry';
import type { Habit, SeedStrain } from './types';

export const HABIT_NAMES: Record<Habit, string> = { indica: 'Индика', sativa: 'Сатива', hybrid: 'Гибрид' };

export interface StrainLook {
  variety: string;
  fruit: FruitColor;
  habit?: Habit;
  form?: FruitForm;
}

/** Цвет и форма плодов, вид куста */
export const getLook = (strain: SeedStrain): StrainLook =>
  ({ variety: strain.category, fruit: expressColor(strain.genes.color), habit: strain.habit, form: strain.form ?? getDefaultForm(strain.category) });

/** undefined – сорт неизвестен */
export const getStrainLook = (strainId?: string): StrainLook | undefined => {
  const strain = findStrain(strainId);
  return strain && getLook(strain);
};
