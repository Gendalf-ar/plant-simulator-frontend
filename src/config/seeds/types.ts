import { PlantVariety } from '../../types/plant';
import type { Genes } from './genetics';

/** То, что задано для сорта вручную. Остальное считается в build.ts */
export interface SeedConfig {
  id: string;
  name: string;
  category: PlantVariety;
  description: string;
  /** Обычное время роста в минутах. Точное зависит ещё и от гена скорости */
  growth: 20 | 60 | 180 | 480 | 1440;
  genes: Genes;
  isAutoflower?: boolean;
  thcContent?: string;
  requiredLevel: number;
  idealConditions: {
    tempMin: number; tempMax: number;
    humidityMin: number; humidityMax: number;
    co2Min: number; co2Max: number;
    npk: { n: number; p: number; k: number };
    photoperiodVeg: number;
    photoperiodFlower: number;
    lightPreference: { veg: number; flower: number };
  };
  floweringType?: 'auto' | 'photoperiod';
}

export interface SeedStrain extends SeedConfig {
  price: number;
  growthMinutes: number;
  /** Награда за урожай обычного качества без надбавок */
  harvest: { coins: number; exp: number };
  /** Во сколько раз быстрее обычного расходуются вода и питание */
  appetite: number;
  /** Во сколько раз сильнее обычного вредят плохие условия */
  stress: number;
  seedDurationDays: number;
  sproutDurationDays: number;
  autoflowerTransitionDays: number;
  /** Минимальный возраст в днях для начала цветения у фотопериодных сортов */
  minVegDaysForFlowering: number;
  floweringDurationDays: number;
  fruitingDurationDays: number;
}