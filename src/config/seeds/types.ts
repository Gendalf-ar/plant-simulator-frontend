import { PlantVariety } from '../../types/plant';
import type { OwnStrain } from './breeding';
import type { FruitForm } from './forms';
import type { Genes } from './genetics';
import type { Aroma } from './scents';

/** Вид куста: индика низкая с широкими листьями, сатива высокая с узкими */
export type Habit = 'indica' | 'sativa' | 'hybrid';

/** То, что задано для сорта вручную. Остальное считается в build.ts */
export interface SeedConfig {
  id: string;
  name: string;
  category: PlantVariety;
  description: string;
  /** Обычное время роста в минутах. Точное зависит ещё и от гена скорости */
  growth: number;
  genes: Genes;
  isAutoflower?: boolean;
  thcContent?: string;
  /** Только у канны */
  habit?: Habit;
  /** Форма плодов или кактуса. Не задана – обычная для культуры */
  form?: FruitForm;
  /** Смолистость: от неё зависят выход и цена розина. Только у канны */
  resin?: number;
  /** Главный запах и нотка. Только у канны */
  aroma?: Aroma;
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
  /** Есть только у сортов, которые вывел игрок */
  own?: OwnStrain;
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