/** Соседнее значение на сетке шага: с 23,3 при шаге 0,5 вверх – 23,5 */
export const getNextStep = (value: number, direction: 1 | -1, { min, max, step }: { min: number; max: number; step: number }): number => {
  const cells = (value - min) / step;
  const next = min + (direction > 0 ? Math.floor(cells + 1e-6) + 1 : Math.ceil(cells - 1e-6) - 1) * step;
  // Дробные шаги копят ошибку: 0,1 + 0,2
  return Math.min(max, Math.max(min, Number(next.toFixed(4))));
};
