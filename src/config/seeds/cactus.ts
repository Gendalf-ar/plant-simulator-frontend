// src/config/seeds/cactus.ts

import { PlantVariety } from '../../types/plant';
import type { SeedStrain } from './types';

const getLightPreference = () => ({ veg: 0.6, flower: 0.7 });

export const cactusSeeds: SeedStrain[] = [
  // ... существующие сорта (оставляем без изменений)
  {
    id: 'cactus-mammillaria',
    name: 'Маммилярия',
    category: PlantVariety.CACTUS,
    description: 'До 20 см, самый популярный комнатный, неприхотлив.',
    price: 150,
    baseGrowthDays: 14,
    idealConditions: {
      tempMin: 25, tempMax: 35,
      humidityMin: 10, humidityMax: 30,
      co2Min: 300, co2Max: 800,
      npk: { n: 1, p: 2, k: 1 },
      photoperiodVeg: 14,
      photoperiodFlower: 10,
      lightPreference: getLightPreference(),
    },
  },
  {
    id: 'cactus-echinopsis',
    name: 'Эхинопсис',
    category: PlantVariety.CACTUS,
    description: 'Шаровидный, крупные цветы, требует много света.',
    price: 300,
    baseGrowthDays: 14,
    idealConditions: {
      tempMin: 25, tempMax: 35,
      humidityMin: 10, humidityMax: 30,
      co2Min: 300, co2Max: 800,
      npk: { n: 1, p: 2, k: 1 },
      photoperiodVeg: 14,
      photoperiodFlower: 10,
      lightPreference: getLightPreference(),
    },
  },
  {
    id: 'cactus-schlumbergera',
    name: 'Шлюмбергера (Декабрист)',
    category: PlantVariety.CACTUS,
    description: 'Цветёт зимой, требует более влажного воздуха.',
    price: 300,
    baseGrowthDays: 14,
    idealConditions: {
      tempMin: 20, tempMax: 28,
      humidityMin: 40, humidityMax: 60,
      co2Min: 300, co2Max: 800,
      npk: { n: 1, p: 2, k: 1 },
      photoperiodVeg: 14,
      photoperiodFlower: 10,
      lightPreference: getLightPreference(),
    },
  },
  {
    id: 'cactus-ferocactus',
    name: 'Ферокактус',
    category: PlantVariety.CACTUS,
    description: 'Золотые колючки, декоративный, медленный рост.',
    price: 300,
    baseGrowthDays: 14,
    idealConditions: {
      tempMin: 25, tempMax: 35,
      humidityMin: 10, humidityMax: 30,
      co2Min: 300, co2Max: 800,
      npk: { n: 1, p: 2, k: 1 },
      photoperiodVeg: 14,
      photoperiodFlower: 10,
      lightPreference: getLightPreference(),
    },
  },
  {
    id: 'cactus-astrophytum',
    name: 'Астрофитум',
    category: PlantVariety.CACTUS,
    description: '«Морской еж», медленный рост, требует хорошего дренажа.',
    price: 450,
    baseGrowthDays: 14,
    idealConditions: {
      tempMin: 25, tempMax: 35,
      humidityMin: 10, humidityMax: 30,
      co2Min: 300, co2Max: 800,
      npk: { n: 1, p: 2, k: 1 },
      photoperiodVeg: 14,
      photoperiodFlower: 10,
      lightPreference: getLightPreference(),
    },
  },
  // ✅ НОВЫЙ СОРТ: Эхинопсис розовый
  {
    id: 'cactus-echinopsis-pink',
    name: 'Эхинопсис розовый',
    category: PlantVariety.CACTUS,
    description: 'Крупные розовые цветы, длительное цветение. Требует хорошего освещения.',
    price: 400,
    baseGrowthDays: 15,
    idealConditions: {
      tempMin: 25, tempMax: 35,
      humidityMin: 10, humidityMax: 30,
      co2Min: 300, co2Max: 800,
      npk: { n: 1, p: 2, k: 1 },
      photoperiodVeg: 14,
      photoperiodFlower: 10,
      lightPreference: getLightPreference(),
    },
  },
];