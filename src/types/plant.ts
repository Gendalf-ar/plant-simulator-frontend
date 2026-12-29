import type { BoosterKind } from './equipment';

export enum PlantVariety {
  TOMATO = 'tomato',
  PEPPER = 'pepper',
  CUCUMBER = 'cucumber',
  WEED = 'weed',
  CACTUS = 'cactus',
  STRAWBERRY = 'strawberry',
  BASIL = 'basil',
  MINT = 'mint',
  SUNFLOWER = 'sunflower',
}

export type PlantStage = 'seed' | 'sprout' | 'vegetative' | 'flowering' | 'fruiting';

export type DiaryPoint = [day: number, temperature: number, humidity: number, co2: number, water: number, feed: number, health: number];
export interface PlantCare { pours: number; excess: number; feeds: number; sick: number; flooded: number; slept: number }

/** Формировка куста: прищипки, подвязка, убранные пасынки, первый цветок и усы. crop – прибавка к урожаю в процентах, healsAt – возраст, с которого куст снова растёт в полную силу */
export interface PlantTraining { crop: number; tops?: number; tied?: boolean; shoots?: number; bud?: boolean; runners?: boolean; healsAt?: number }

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
  lightLevel: number;
  nutrition: number;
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
  /** Соли от слишком крепкого раствора, 0–100. С 30 жгут корни */
  salts?: number;
  /** Микроэлементы из удобрений: 0 – нет, 1 – полный набор */
  micro?: number;
  /** Дневник питания: суммы за прожитые дни */
  feedLog?: { days: number; score: number; burn: number; micro: number };
  /** Дневник климата: суммы за прожитые дни */
  climateLog?: { days: number; temperature: number; humidity: number; litDays: number; co2: number; rays: number };
  /** Насколько залиты корни, 0–100. С 30 растение слабеет, с 70 корни гниют */
  flood?: number;
  /** Записи дневника: возраст, температура, влажность воздуха, CO₂, вода, питание, здоровье */
  diary?: DiaryPoint[];
  /** Уход за всю жизнь: поливы вручную, из них лишние, подкормки; дни с болезнью и с залитыми корнями; минуты сна */
  care?: PlantCare;
  training?: PlantTraining;
  /** Когда урожай созрел. Сутки он ждёт без потерь */
  ripeAt?: number;
  /** Сколько урожаев с этого куста уже собрано */
  wavesDone?: number;
  /** Светло ли сейчас растению: от лампы или от солнца */
  isLit?: boolean;
  diseases: string[];
  /** Насколько близка каждая напасть: 1 – растение уже болеет */
  pests?: Partial<Record<string, number>>;
  /** С какими напастями уже справляются полезные насекомые */
  helped?: string[];
  // До какого возраста (growthDays) действует защита после лечения
  diseaseProtection?: Record<string, number>;
  quality: number | null;
  /** Внесённые особые удобрения: 1 – вовремя, меньше – не вовремя */
  boosters?: Partial<Record<BoosterKind, number>>;
  /** С цветов уже собрали пыльцу */
  pollenTaken?: boolean;
  /** Сколько игровых дней цветения рядом летали шмели */
  beeDays?: number;
  /** Чьей пыльцой опылено и как назвать потомков */
  pollinated?: { fatherId: string; name: string };
  photoperiod: number;
  humidifierWater: number;
  lastAutoWaterTime: number;
  substrateMoisture: number;
  uvBonus: number;
  irBonus: number;
  // 🔥 Длительности стадий (фиксируются при посадке)
  seedDurationDays: number;
  sproutDurationDays: number;
  vegDurationDays: number | null;     // для фотопериодов может быть null (бесконечная вегетация)
  floweringDurationDays: number;
  fruitingDurationDays: number;
  // 🔥 Вспомогательные поля для отслеживания дней
  seedElapsedDays: number;
  sproutElapsedDays: number;
  daysInVeg: number;
  floweringTriggerDay: number | null;
  daysInFlowering: number;
  daysInFruiting: number;
  isPhotoperiod: boolean;
  // Накопленный возраст в игровых днях с учётом ускорения от оборудования.
  // Нет у растений из старых сохранений
  growthDays?: number;
  lastGrowthUpdate?: number;
}

export const PlantStage = {
  SEED: 'seed',
  SPROUT: 'sprout',
  VEGETATIVE: 'vegetative',
  FLOWERING: 'flowering',
  FRUITING: 'fruiting',
} as const;