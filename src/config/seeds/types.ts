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
  autoflowerTransitionDays?: number;
  floweringDurationDays?: number;
  fruitingDurationDays?: number;
  seedDurationDays?: number;
  sproutDurationDays?: number;
  // 🔥 НОВОЕ ПОЛЕ
  /** Во сколько раз быстрее расходуются вода и питание: скороспелые сорта прожорливы */
  appetite?: number;
  /** Доля обычной награды: у скороспелых сортов урожай меньше */
  harvestFactor?: { coins: number; exp: number };
  minVegDaysForFlowering?: number; // минимальный возраст (в днях) для начала цветения у фотопериодов
}