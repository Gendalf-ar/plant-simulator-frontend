// src/config/seeds/pepper.ts

import { PlantVariety } from '../../types/plant';
import type { SeedStrain } from './types';

const getLightPreference = () => ({ veg: 0.7, flower: 0.9 });

export const pepperSeeds: SeedStrain[] = [
  // ... существующие сорта (оставляем без изменений)
  {
    id: 'pepper-vinni-pukh',
    name: 'Винни Пух',
    category: PlantVariety.PEPPER,
    description: 'Устойчив к заболеваниям, компактный куст, идеален для теплиц.',
    price: 250,
    baseGrowthDays: 7,
    idealConditions: {
      tempMin: 22, tempMax: 30,
      humidityMin: 50, humidityMax: 70,
      co2Min: 400, co2Max: 1200,
      npk: { n: 2, p: 1, k: 2 },
      photoperiodVeg: 16,
      photoperiodFlower: 12,
      lightPreference: getLightPreference(),
    },
  },
  {
    id: 'pepper-california-wonder',
    name: 'Калифорнийское чудо',
    category: PlantVariety.PEPPER,
    description: 'Классический сорт, плоды до 250 г, стенка 8 мм.',
    price: 400,
    baseGrowthDays: 7,
    idealConditions: {
      tempMin: 22, tempMax: 30,
      humidityMin: 55, humidityMax: 75,
      co2Min: 400, co2Max: 1200,
      npk: { n: 2, p: 1, k: 2 },
      photoperiodVeg: 16,
      photoperiodFlower: 12,
      lightPreference: getLightPreference(),
    },
  },
  {
    id: 'pepper-sibirskiy-knyaz',
    name: 'Сибирский Князь',
    category: PlantVariety.PEPPER,
    description: 'Устойчив к стрессовым условиям, 4–6 кг/м², плоды до 160 г.',
    price: 400,
    baseGrowthDays: 7,
    idealConditions: {
      tempMin: 20, tempMax: 28,
      humidityMin: 50, humidityMax: 70,
      co2Min: 400, co2Max: 1100,
      npk: { n: 2, p: 1, k: 2 },
      photoperiodVeg: 16,
      photoperiodFlower: 12,
      lightPreference: getLightPreference(),
    },
  },
  {
    id: 'pepper-abrikosovaya-favoritka',
    name: 'Абрикосовая фаворитка',
    category: PlantVariety.PEPPER,
    description: 'Ранний сорт, плоды 100–120 г, стенка 7 мм.',
    price: 400,
    baseGrowthDays: 7,
    idealConditions: {
      tempMin: 22, tempMax: 30,
      humidityMin: 55, humidityMax: 75,
      co2Min: 400, co2Max: 1200,
      npk: { n: 2, p: 1, k: 2 },
      photoperiodVeg: 16,
      photoperiodFlower: 12,
      lightPreference: getLightPreference(),
    },
  },
  {
    id: 'pepper-korol-sibiri',
    name: 'Король Сибири',
    category: PlantVariety.PEPPER,
    description: 'Устойчив к холоду, плоды до 200 г, длина до 13 см, высокая урожайность.',
    price: 550,
    baseGrowthDays: 7,
    idealConditions: {
      tempMin: 20, tempMax: 28,
      humidityMin: 50, humidityMax: 70,
      co2Min: 400, co2Max: 1100,
      npk: { n: 2, p: 1, k: 3 },
      photoperiodVeg: 16,
      photoperiodFlower: 12,
      lightPreference: getLightPreference(),
    },
  },
  // ✅ НОВЫЙ СОРТ: Халапеньо
  {
    id: 'pepper-jalapeno',
    name: 'Халапеньо',
    category: PlantVariety.PEPPER,
    description: 'Острый перец, устойчив к болезням. Плоды 5–8 см, хорошо растёт в теплицах.',
    price: 300,
    baseGrowthDays: 6,
    idealConditions: {
      tempMin: 22, tempMax: 30,
      humidityMin: 50, humidityMax: 70,
      co2Min: 400, co2Max: 1200,
      npk: { n: 2, p: 1, k: 2 },
      photoperiodVeg: 16,
      photoperiodFlower: 12,
      lightPreference: getLightPreference(),
    },
  },
];