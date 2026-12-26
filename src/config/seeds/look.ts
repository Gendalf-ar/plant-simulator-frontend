import { expressColor } from './genetics';
import type { FruitColor } from './genetics';
import { findStrain } from './registry';
import type { Habit } from './types';

export const FRUIT_COLORS: Record<FruitColor, string> = {
  red: '#e0352b', purple: '#7a3b8f', green: '#4f9a3c', orange: '#f08a24', yellow: '#f0c52e', pink: '#ee6f9c', white: '#f3efe4',
};

export const HABIT_NAMES: Record<Habit, string> = { indica: 'Индика', sativa: 'Сатива', hybrid: 'Гибрид' };

export interface StrainLook {
  variety: string;
  color: string;
  habit?: Habit;
}

/** Цвет плодов и форма куста. undefined – сорт неизвестен */
export const getStrainLook = (strainId?: string): StrainLook | undefined => {
  const strain = findStrain(strainId);
  return strain && { variety: strain.category, color: FRUIT_COLORS[expressColor(strain.genes.color)], habit: strain.habit };
};
