import { SIMULATION } from '../config/simulation';

/** Уровень N, P и K (0–100), с которого растению хватает питания */
export const NPK_ENOUGH = 60;

/** 1 – значение в норме, вне нормы оценка падает и доходит до нуля на расстоянии width */
export const rangeScore = (value: number, min: number, max: number, width = 10): number => {
  if (value < min) return Math.max(0, (value - (min - width)) / width);
  if (value > max) return Math.max(0, (max + width - value) / width);
  return 1;
};

/** Выше этой влажности заводится гниль. То, что культуре по вкусу, ей не вредит */
export const getMoldHumidity = ({ humidityMax }: { humidityMax: number }): number => Math.max(SIMULATION.diseases.triggerHumidity, humidityMax);
/** Суше этого на слабое растение нападает тля */
export const getPestHumidity = ({ humidityMin }: { humidityMin: number }): number => Math.min(SIMULATION.diseases.triggerHumidityLow, humidityMin);

/** Оценка уровня одного элемента питания: 0 при 10 и ниже, 1 при 60 и выше */
export const npkLevelScore = (level: number): number =>
  Math.min(1, Math.max(0, (level - 10) / (NPK_ENOUGH - 10)));
