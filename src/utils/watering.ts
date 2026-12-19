import type { PlantState } from '../types/plant';

type Fed = Pick<PlantState, 'waterLevel' | 'nutrition' | 'nitrogen' | 'phosphorus' | 'potassium'>;

/** Один полив из бака: вода и растворённые в ней удобрения (npk в мг/л) */
export const applyWatering = (plant: Fed, volume: number, npk: { n: number; p: number; k: number }): Fed => {
  const gain = (ppm: number) => Math.min(20, (ppm * volume) / 10);
  const n = gain(npk.n);
  const p = gain(npk.p);
  const k = gain(npk.k);
  return {
    waterLevel: Math.min(100, plant.waterLevel + 20),
    nutrition: Math.min(100, plant.nutrition + n + p + k),
    nitrogen: Math.min(100, (plant.nitrogen || 0) + n),
    phosphorus: Math.min(100, (plant.phosphorus || 0) + p),
    potassium: Math.min(100, (plant.potassium || 0) + k),
  };
};
