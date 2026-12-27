/** Уровень N, P и K (0–100), с которого растению хватает питания */
export const NPK_ENOUGH = 60;

/** 1 – значение в норме, вне нормы оценка падает и доходит до нуля на расстоянии width */
export const rangeScore = (value: number, min: number, max: number, width = 10): number => {
  if (value < min) return Math.max(0, (value - (min - width)) / width);
  if (value > max) return Math.max(0, (max + width - value) / width);
  return 1;
};

/** Оценка уровня одного элемента питания: 0 при 10 и ниже, 1 при 60 и выше */
export const npkLevelScore = (level: number): number =>
  Math.min(1, Math.max(0, (level - 10) / (NPK_ENOUGH - 10)));
