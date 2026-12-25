import type { Fertilizer } from '../types/equipment';
import type { PlantState } from '../types/plant';
import { EQUIPMENT_SHOP } from '../config/equipment';

/** Сколько миллилитров уходит на одну подкормку */
export const FEED_ML = 100;

type Stock = { id: string; type: string; quantity: number };

/** Лучшее удобрение для стадии растения, а если такого нет – любое другое */
export const pickFertilizer = (inventory: Stock[], stage: string): { config: Fertilizer; quantity: number } | null => {
  const wanted = stage === 'flowering' || stage === 'fruiting' ? 'bloom' : 'veg';
  const score = (f: Fertilizer) => (f.type === wanted ? 10 : 0) + f.tier;
  return inventory
    .filter((i) => i.type === 'fertilizer' && i.quantity > 0)
    .flatMap((i) => {
      const config = EQUIPMENT_SHOP.fertilizers.find((f) => f.id === i.id);
      return config ? [{ config, quantity: i.quantity }] : [];
    })
    .sort((a, b) => score(b.config) - score(a.config))[0] ?? null;
};

export const isWellFed = (p: PlantState): boolean =>
  Math.min(p.nutrition, p.nitrogen, p.phosphorus, p.potassium) >= 95;

/** Подкормка: вегетационное даёт больше азота, цветочное – больше фосфора */
export const applyFeeding = (plant: PlantState, fertilizer: Fertilizer, ml: number): PlantState => {
  const power = (ml / FEED_ML) * (1 + (fertilizer.tier - 1) * 0.25);
  const veg = fertilizer.type === 'veg';
  const add = (value: number, gain: number) => Math.min(100, value + gain * power);
  return {
    ...plant,
    nutrition: add(plant.nutrition, 35),
    nitrogen: add(plant.nitrogen, veg ? 30 : 20),
    phosphorus: add(plant.phosphorus, veg ? 20 : 30),
    potassium: add(plant.potassium, 25),
  };
};
