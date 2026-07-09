// src/utils/constants.ts
import { SIMULATION } from '../config/simulation';

// Основные константы вынесены в simulation.ts
export const DAY_DURATION_SECONDS = SIMULATION.time.dayDurationSeconds;

// Награды за сбор урожая
export const BASE_REWARDS = {
  tomato: { coins: 20, exp: 15, varietyMultiplier: 1.0 },
  pepper: { coins: 25, exp: 18, varietyMultiplier: 1.1 },
  cucumber: { coins: 22, exp: 16, varietyMultiplier: 1.0 },
  weed: { coins: 50, exp: 30, varietyMultiplier: 1.5 },
  cactus: { coins: 15, exp: 10, varietyMultiplier: 0.8 },
};

// Идеальные условия для сортов (по умолчанию, если не заданы в конфиге)
export const IDEAL_CONDITIONS = {
  tomato: { tempMin: 20, tempMax: 28, humidityMin: 60, humidityMax: 80, co2Min: 400, co2Max: 1200, npk: { n: 2, p: 1, k: 3 }, photoperiodVeg: 16, photoperiodFlower: 12, lightPreference: { veg: 0.8, flower: 0.9 } },
  pepper: { tempMin: 22, tempMax: 30, humidityMin: 50, humidityMax: 70, co2Min: 400, co2Max: 1200, npk: { n: 2, p: 1, k: 2 }, photoperiodVeg: 16, photoperiodFlower: 12, lightPreference: { veg: 0.7, flower: 0.9 } },
  cucumber: { tempMin: 20, tempMax: 26, humidityMin: 70, humidityMax: 90, co2Min: 400, co2Max: 1000, npk: { n: 3, p: 1, k: 4 }, photoperiodVeg: 16, photoperiodFlower: 12, lightPreference: { veg: 0.8, flower: 0.8 } },
  weed: { tempMin: 22, tempMax: 28, humidityMin: 40, humidityMax: 60, co2Min: 400, co2Max: 1500, npk: { n: 3, p: 1, k: 2 }, photoperiodVeg: 18, photoperiodFlower: 12, lightPreference: { veg: 0.9, flower: 1.0 } },
  cactus: { tempMin: 25, tempMax: 35, humidityMin: 10, humidityMax: 30, co2Min: 300, co2Max: 800, npk: { n: 1, p: 2, k: 1 }, photoperiodVeg: 14, photoperiodFlower: 10, lightPreference: { veg: 0.6, flower: 0.7 } },
};