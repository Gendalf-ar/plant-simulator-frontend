// src/config/seeds/tomato.ts

import { PlantVariety } from '../../types/plant';
import type { SeedStrain } from './types';

const getLightPreference = () => ({ veg: 0.8, flower: 0.9 });

export const tomatoSeeds: SeedStrain[] = [
  // ... существующие сорта (оставляем без изменений)
  {
    id: 'tomato-de-barao',
    name: 'Де Барао',
    category: PlantVariety.TOMATO,
    description: 'Неприхотливый, стрессоустойчивый сорт. Даёт 2.7–3.4 кг с растения. Идеален для начинающих.',
    price: 200,
    baseGrowthDays: 7,
    idealConditions: {
      tempMin: 20, tempMax: 28,
      humidityMin: 60, humidityMax: 80,
      co2Min: 400, co2Max: 1200,
      npk: { n: 2, p: 1, k: 3 },
      photoperiodVeg: 16,
      photoperiodFlower: 12,
      lightPreference: getLightPreference(),
    },
  },
  {
    id: 'tomato-bychie-serdtse',
    name: 'Бычье сердце',
    category: PlantVariety.TOMATO,
    description: 'Крупные плоды до 500 г, салатный сорт. Требует подвязки и хорошего освещения.',
    price: 350,
    baseGrowthDays: 8,
    idealConditions: {
      tempMin: 22, tempMax: 28,
      humidityMin: 60, humidityMax: 75,
      co2Min: 400, co2Max: 1200,
      npk: { n: 2, p: 1, k: 4 },
      photoperiodVeg: 16,
      photoperiodFlower: 12,
      lightPreference: getLightPreference(),
    },
  },
  {
    id: 'tomato-cherny-prince',
    name: 'Чёрный принц',
    category: PlantVariety.TOMATO,
    description: 'Плоды тёмного цвета, мясистые, 200–300 г. Один из самых популярных сортов.',
    price: 350,
    baseGrowthDays: 7,
    idealConditions: {
      tempMin: 20, tempMax: 26,
      humidityMin: 55, humidityMax: 70,
      co2Min: 400, co2Max: 1100,
      npk: { n: 2, p: 1, k: 3 },
      photoperiodVeg: 16,
      photoperiodFlower: 12,
      lightPreference: getLightPreference(),
    },
  },
  {
    id: 'tomato-khurma',
    name: 'Хурма',
    category: PlantVariety.TOMATO,
    description: 'Оранжевые сладкие плоды, устойчив к перепадам температур.',
    price: 350,
    baseGrowthDays: 7,
    idealConditions: {
      tempMin: 22, tempMax: 28,
      humidityMin: 60, humidityMax: 80,
      co2Min: 400, co2Max: 1200,
      npk: { n: 3, p: 1, k: 4 },
      photoperiodVeg: 16,
      photoperiodFlower: 12,
      lightPreference: getLightPreference(),
    },
  },
  {
    id: 'tomato-chio-chio-san',
    name: 'Чио-Чио-Сан',
    category: PlantVariety.TOMATO,
    description: 'Идеален для консервации, урожайный, среднерослый.',
    price: 500,
    baseGrowthDays: 7,
    idealConditions: {
      tempMin: 20, tempMax: 26,
      humidityMin: 55, humidityMax: 70,
      co2Min: 400, co2Max: 1100,
      npk: { n: 2, p: 1, k: 3 },
      photoperiodVeg: 16,
      photoperiodFlower: 12,
      lightPreference: getLightPreference(),
    },
  },
  // ✅ НОВЫЙ СОРТ: Черри-томат
  {
    id: 'tomato-cherry',
    name: 'Черри-томат',
    category: PlantVariety.TOMATO,
    description: 'Быстрый рост, мелкие сладкие плоды. Идеален для салатов и закусок.',
    price: 150,
    baseGrowthDays: 4,
    idealConditions: {
      tempMin: 20, tempMax: 26,
      humidityMin: 60, humidityMax: 80,
      co2Min: 400, co2Max: 1200,
      npk: { n: 2, p: 1, k: 3 },
      photoperiodVeg: 16,
      photoperiodFlower: 12,
      lightPreference: getLightPreference(),
    },
  },
];