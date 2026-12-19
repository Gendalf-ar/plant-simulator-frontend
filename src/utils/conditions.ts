/** Уровень N, P и K (0–100), с которого растению хватает питания */
export const NPK_ENOUGH = 60;

/** 1 – значение в норме, за каждый градус или процент вне нормы оценка падает на 0,1 */
export const rangeScore = (value: number, min: number, max: number): number => {
  if (value < min) return Math.max(0, (value - (min - 10)) / 10);
  if (value > max) return Math.max(0, (max + 10 - value) / 10);
  return 1;
};

/** Оценка уровня одного элемента питания: 0 при 10 и ниже, 1 при 60 и выше */
export const npkLevelScore = (level: number): number =>
  Math.min(1, Math.max(0, (level - 10) / (NPK_ENOUGH - 10)));
