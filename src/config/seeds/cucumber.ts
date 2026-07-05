// src/config/seeds/cucumber.ts

import { PlantVariety } from '../../types/plant';
import type { SeedStrain } from './types';

const getLightPreference = () => ({ veg: 0.8, flower: 0.8 });

export const cucumberSeeds: SeedStrain[] = [
  // ... существующие сорта (оставляем без изменений)
  {
    id: 'cucumber-german-f1',
    name: 'Герман F1',
    category: PlantVariety.CUCUMBER,
    description: 'Ультраранний, корнишоны 8–10 см, урожайность до 12 кг/м², без горечи.',
    price: 200,
    baseGrowthDays: 7,
    idealConditions: {
      tempMin: 20, tempMax: 26,
      humidityMin: 70, humidityMax: 90,
      co2Min: 400, co2Max: 1000,
      npk: { n: 3, p: 1, k: 4 },
      photoperiodVeg: 16,
      photoperiodFlower: 12,
      lightPreference: getLightPreference(),
    },
  },
  {
    id: 'cucumber-masha-f1',
    name: 'Маша F1',
    category: PlantVariety.CUCUMBER,
    description: 'Суперранний, до 12 кг/м², подходит для открытого грунта и теплиц.',
    price: 350,
    baseGrowthDays: 7,
    idealConditions: {
      tempMin: 20, tempMax: 26,
      humidityMin: 70, humidityMax: 85,
      co2Min: 400, co2Max: 1000,
      npk: { n: 3, p: 1, k: 4 },
      photoperiodVeg: 16,
      photoperiodFlower: 12,
      lightPreference: getLightPreference(),
    },
  },
  {
    id: 'cucumber-zozulya-f1',
    name: 'Зозуля F1',
    category: PlantVariety.CUCUMBER,
    description: 'Салатный, длинные плоды, срок 40–45 дней.',
    price: 350,
    baseGrowthDays: 7,
    idealConditions: {
      tempMin: 20, tempMax: 26,
      humidityMin: 65, humidityMax: 80,
      co2Min: 400, co2Max: 1000,
      npk: { n: 3, p: 1, k: 4 },
      photoperiodVeg: 16,
      photoperiodFlower: 12,
      lightPreference: getLightPreference(),
    },
  },
  {
    id: 'cucumber-murashka-f1',
    name: 'Мурашка F1',
    category: PlantVariety.CUCUMBER,
    description: 'Плотная мякоть, хрустящий, ранний сорт.',
    price: 350,
    baseGrowthDays: 7,
    idealConditions: {
      tempMin: 20, tempMax: 26,
      humidityMin: 70, humidityMax: 85,
      co2Min: 400, co2Max: 1000,
      npk: { n: 3, p: 1, k: 4 },
      photoperiodVeg: 16,
      photoperiodFlower: 12,
      lightPreference: getLightPreference(),
    },
  },
  {
    id: 'cucumber-tryukach',
    name: 'Трюкач',
    category: PlantVariety.CUCUMBER,
    description: 'Самоопыляемый, плоды до 60 г, длина до 10 см, устойчив к мучнистой росе.',
    price: 500,
    baseGrowthDays: 7,
    idealConditions: {
      tempMin: 20, tempMax: 26,
      humidityMin: 65, humidityMax: 80,
      co2Min: 400, co2Max: 1000,
      npk: { n: 3, p: 1, k: 4 },
      photoperiodVeg: 16,
      photoperiodFlower: 12,
      lightPreference: getLightPreference(),
    },
  },
  // ✅ НОВЫЙ СОРТ: Тепличный огурец
  {
    id: 'cucumber-greenhouse',
    name: 'Тепличный огурец',
    category: PlantVariety.CUCUMBER,
    description: 'Высокая урожайность, требует высокой влажности. Плоды 12–15 см.',
    price: 250,
    baseGrowthDays: 6,
    idealConditions: {
      tempMin: 22, tempMax: 28,
      humidityMin: 80, humidityMax: 95,
      co2Min: 400, co2Max: 1100,
      npk: { n: 3, p: 1, k: 4 },
      photoperiodVeg: 16,
      photoperiodFlower: 12,
      lightPreference: getLightPreference(),
    },
  },
];