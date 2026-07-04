// src/utils/constants.ts

import { PlantVariety } from '../types/plant';

export const TOTAL_GROWTH_TIME = 86400; // устареет, но пока оставим

export const DAY_DURATION_SECONDS = 86400; // 24 часа в секундах

export const BASE_GROWTH_DAYS: Record<PlantVariety, number> = {
  [PlantVariety.TOMATO]: 7,
  [PlantVariety.PEPPER]: 7,
  [PlantVariety.CUCUMBER]: 7,
  [PlantVariety.WEED]: 7,
  [PlantVariety.CACTUS]: 14,
};

// Базовые награды за урожай
export const BASE_REWARDS: Record<PlantVariety, { coins: number; exp: number; varietyMultiplier: number }> = {
  [PlantVariety.TOMATO]: { coins: 200, exp: 40, varietyMultiplier: 1.0 },
  [PlantVariety.PEPPER]: { coins: 250, exp: 50, varietyMultiplier: 1.2 },
  [PlantVariety.CUCUMBER]: { coins: 200, exp: 40, varietyMultiplier: 1.0 },
  [PlantVariety.WEED]: { coins: 600, exp: 120, varietyMultiplier: 2.0 },
  [PlantVariety.CACTUS]: { coins: 150, exp: 30, varietyMultiplier: 0.8 },
};

export const PLANT_VARIETIES: Record<PlantVariety, { name: string; baseTime: number; emoji: string }> = {
  [PlantVariety.TOMATO]: { name: 'Помидор', baseTime: 72000, emoji: '🍅' },
  [PlantVariety.PEPPER]: { name: 'Перец', baseTime: 86400, emoji: '🌶️' },
  [PlantVariety.CUCUMBER]: { name: 'Огурец', baseTime: 64800, emoji: '🥒' },
  [PlantVariety.WEED]: { name: 'Конопля', baseTime: 108000, emoji: '🌿' },
  [PlantVariety.CACTUS]: { name: 'Кактус', baseTime: 129600, emoji: '🌵' },
};

export const IDEAL_CONDITIONS: Record<PlantVariety, {
  tempMin: number; tempMax: number;
  humidityMin: number; humidityMax: number;
  co2Min: number; co2Max: number;
  npk: { n: number; p: number; k: number };
  lightPreference: { veg: number; flower: number };
  photoperiodVeg: number;
  photoperiodFlower: number;
}> = {
  [PlantVariety.TOMATO]: {
    tempMin: 20, tempMax: 28,
    humidityMin: 60, humidityMax: 80,
    co2Min: 400, co2Max: 1200,
    npk: { n: 2, p: 1, k: 3 },
    lightPreference: { veg: 0.8, flower: 0.9 },
    photoperiodVeg: 16,
    photoperiodFlower: 12,
  },
  [PlantVariety.PEPPER]: {
    tempMin: 22, tempMax: 30,
    humidityMin: 50, humidityMax: 70,
    co2Min: 400, co2Max: 1200,
    npk: { n: 2, p: 1, k: 2 },
    lightPreference: { veg: 0.7, flower: 0.9 },
    photoperiodVeg: 16,
    photoperiodFlower: 12,
  },
  [PlantVariety.CUCUMBER]: {
    tempMin: 20, tempMax: 26,
    humidityMin: 70, humidityMax: 90,
    co2Min: 400, co2Max: 1000,
    npk: { n: 3, p: 1, k: 4 },
    lightPreference: { veg: 0.8, flower: 0.8 },
    photoperiodVeg: 16,
    photoperiodFlower: 12,
  },
  [PlantVariety.WEED]: {
    tempMin: 22, tempMax: 28,
    humidityMin: 40, humidityMax: 60,
    co2Min: 400, co2Max: 1500,
    npk: { n: 3, p: 1, k: 2 },
    lightPreference: { veg: 0.9, flower: 1.0 },
    photoperiodVeg: 18,
    photoperiodFlower: 12,
  },
  [PlantVariety.CACTUS]: {
    tempMin: 25, tempMax: 35,
    humidityMin: 10, humidityMax: 30,
    co2Min: 300, co2Max: 800,
    npk: { n: 1, p: 2, k: 1 },
    lightPreference: { veg: 0.6, flower: 0.7 },
    photoperiodVeg: 14,
    photoperiodFlower: 10,
  },
};