// src/types/plant.ts

export enum PlantStage {
  SEED = 'seed',
  SPROUT = 'sprout',
  YOUNG = 'young',
  MATURE = 'mature',
  FLOWERING = 'flowering',
  FRUITING = 'fruiting'
}

export enum PlantVariety {
  TOMATO = 'tomato',
  PEPPER = 'pepper',
  CUCUMBER = 'cucumber',
  WEED = 'weed',
  CACTUS = 'cactus'
}

export interface PlantState {
  plantId: string;
  variety: PlantVariety;
  strainId: string;
  isAutoflower: boolean;
  stage: PlantStage;
  progress: number;
  plantedAt: number;
  plantedAtDay: number;
  totalGrowthTime: number;
  totalDays: number;

  health: number;
  waterLevel: number;
  nutrition: number;
  lightLevel: number;

  temperature: number;
  humidity: number;
  co2: number;

  nitrogen: number;
  phosphorus: number;
  potassium: number;

  potId?: string;
  lightId?: string;
  substrateId?: string;
  boxId?: string;
  exhaustId?: string;
  fanId?: string;

  diseases: string[];
  quality: number | null;
  photoperiod: number;
  humidifierWater: number;
  lastAutoWaterTime: number;
  substrateMoisture: number;

  // ✅ UV/IR бонусы (множители)
  uvBonus?: number;  // множитель качества (1 + бонус)
  irBonus?: number;  // множитель урожайности (1 + бонус)
}