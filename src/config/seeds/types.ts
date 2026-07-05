// src/config/seeds/types.ts

import { PlantVariety } from '../../types/plant';

export interface SeedStrain {
  id: string;
  name: string;
  category: PlantVariety;
  description: string;
  price: number;
  baseGrowthDays: number;
  isAutoflower?: boolean;
  thcContent?: string;
  requiredLevel: number; // ✅ добавлено
  idealConditions: {
    tempMin: number; tempMax: number;
    humidityMin: number; humidityMax: number;
    co2Min: number; co2Max: number;
    npk: { n: number; p: number; k: number };
    photoperiodVeg: number;
    photoperiodFlower: number;
    lightPreference: { veg: number; flower: number };
  };
}