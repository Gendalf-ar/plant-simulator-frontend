import type { Fertilizer } from '../types/equipment';
import type { PlantState } from '../types/plant';
import { EQUIPMENT_SHOP } from '../config/equipment';
import { getMicro } from './nutrition';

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
  // Выше подкормка из бутылки уже лишняя: половина ушла бы в соли
  Math.min(p.nutrition, p.nitrogen, p.phosphorus, p.potassium) >= 80;

/** Подкормка: вегетационное даёт больше азота, цветочное – больше калия */
export const applyFeeding = (plant: PlantState, fertilizer: Fertilizer, ml: number): PlantState => {
  const power = (ml / FEED_ML) * (1 + (fertilizer.tier - 1) * 0.25);
  const veg = fertilizer.type === 'veg';
  const add = (value: number, gain: number) => Math.min(100, value + gain * power);
  const extra = (value: number, gain: number) => Math.max(0, value + gain * power - 100);
  const potassium = veg ? 25 : 30;
  const phosphorus = veg ? 20 : 25;
  const lost = extra(plant.nitrogen, veg ? 30 : 20) + extra(plant.phosphorus, phosphorus) + extra(plant.potassium, potassium);
  return {
    ...plant,
    nutrition: add(plant.nutrition, 35),
    nitrogen: add(plant.nitrogen, veg ? 30 : 20),
    phosphorus: add(plant.phosphorus, phosphorus),
    potassium: add(plant.potassium, potassium),
    // Что не поместилось, остаётся в земле солями
    salts: Math.min(100, (plant.salts ?? 0) + lost * 0.15),
    micro: ((plant.micro ?? 0) + getMicro(fertilizer) / 2) / 2,
  };
};
