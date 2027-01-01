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

/** Этапы жизни, на которых за растением ухаживают по-разному: росток, рост и цветение вместе с плодами */
export type CareStage = 'young' | 'growth' | 'bloom';
/** Что было не так на каждом этапе: суммы за дни, порядок в careLog.ts */
export type CareLog = Partial<Record<CareStage, number[]>>;
export type MistakeKind = 'hot' | 'cold' | 'damp' | 'arid' | 'hungry' | 'salty' | 'flooded' | 'dry';
/** amount – на сколько градусов или процентов в среднем вышли за норму, а для остального – доля этапа */
export interface CareMistake { stage: CareStage; kind: MistakeKind; amount: number }

export type DiaryPoint = [day: number, temperature: number, humidity: number, co2: number, water: number, feed: number, health: number];
export interface PlantCare { pours: number; excess: number; feeds: number; sick: number; flooded: number; slept: number }

/** Формировка куста: прищипки, подвязка, убранные пасынки. crop – прибавка к урожаю в процентах, healsAt – возраст, с которого куст снова растёт в полную силу */
export interface PlantTraining { crop: number; tops?: number; tied?: boolean; shoots?: number; healsAt?: number }

/** Чем растение отличается от обычного своего сорта, в процентах. Плюс всегда лучше */
export interface PlantNature { crop: number; speed: number; hardy: number; thrift: number }

/** Чужие корни. nature – что они меняют в кусте, days и good – сколько дней срасталось и сколько из них в хороших условиях */
export interface PlantGraft { rootId: string; nature: PlantNature; days: number; good: number }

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
  /** Замёрзло: не растёт, пока не станет теплее */
  frozen?: boolean;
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
  careLog?: CareLog;
  /** Созревание канны: прожитые дни и сумма лишних градусов. От них зависит сила запаха */
  scentLog?: [days: number, heat: number];
  training?: PlantTraining;
  /** Нет у растений, посаженных до появления характера и новичками */
  nature?: PlantNature;
  /** Какой сорт назвал игрок, если не угадал. none – не стал отвечать */
  guessed?: string;
  /** Томат привит на корни другого сорта */
  graft?: PlantGraft;
  /** Сколько черенков с куста взято */
  cuts?: number;
  /** Из чьего черенка выросло: карточка в питомнике */
  lineId?: string;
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
  /** Чьей пыльцой опылено, как назвать потомков и какой характер был у отца */
  pollinated?: { fatherId: string; name: string; nature?: PlantNature };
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
  /** Сколько дней роста урожай ждёт после полной спелости */
  ripeDays?: number;
  isPhotoperiod: boolean;
  // Накопленный возраст в игровых днях с учётом ускорения от оборудования.
  // Нет у растений из старых сохранений
  growthDays?: number;
  /** Непогода: сколько принято без защиты за жизнь и за нынешнюю, сколько раз закалилось */
  storms?: { hit?: number; now?: number; hard?: number };
  /** Плодородие своей смеси при посадке. Нет – обычная земля */
  soilLife?: number;
  /** 2 – горшок меняет размер куста и урожай. Нет у растений, посаженных, когда он ускорял рост */
  potRules?: 2;
  lastGrowthUpdate?: number;
}

export const PlantStage = {
  SEED: 'seed',
  SPROUT: 'sprout',
  VEGETATIVE: 'vegetative',
  FLOWERING: 'flowering',
  FRUITING: 'fruiting',
} as const;