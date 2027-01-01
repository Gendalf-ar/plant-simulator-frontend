export interface Pot {
  id: string;
  name: string;
  size: 'small' | 'medium' | 'large';
  bonusHealth: number;
  bonusGrowth: number;
  volumeMultiplier: number;
  /** На сколько процентов тяжелее урожай: корням просторно, и куст вырастает крупнее */
  bonusCrop?: number;
  /** В магазине нет: снято с продажи или бывает только в лавке редкостей */
  retired?: boolean;
  price: number;
  requiredLevel: number;
}

/** Система без земли: ставится вместо горшка */
export interface HydroSystem extends Pot {
  description: string;
  hydro: {
    /** Прибавка к скорости роста при точном растворе */
    bonus: number;
    /** Во сколько раз дороже обходятся ошибки в ppm и pH */
    strictness: number;
    /** Какие расходники подходят, от выгодных к простым */
    parts: string[];
  };
}

/** Наполнитель или сменная деталь гидропоники */
export interface HydroPart {
  id: string;
  name: string;
  description: string;
  /** Тратится на урожай, служит вечно или изнашивается по часам роста */
  use: 'harvest' | 'forever' | 'hours';
  packSize: number;
  retention: number;
  price: number;
  requiredLevel: number;
}

export interface Light {
  id: string;
  name: string;
  type: 'led' | 'hps' | 'fluorescent';
  power: number;
  lightEfficiency: number;
  spectrumType: 'veg' | 'flower' | 'full';
  tier: number;
  dimmable: boolean;
  spectrumModes: ('veg' | 'flower' | 'full')[];
  hasUV?: boolean;
  hasIR?: boolean;
  uvIntensity?: number;
  irIntensity?: number;
  /** В магазине нет: снято с продажи или бывает только в лавке редкостей */
  retired?: boolean;
  price: number;
  requiredLevel: number;
}

/** Инструмент: работает, пока лежит в инвентаре */
export interface GardenTool {
  id: string;
  name: string;
  description: string;
  /** В магазине нет: снято с продажи или бывает только в лавке редкостей */
  retired?: boolean;
  price: number;
  requiredLevel: number;
}

export interface Substrate {
  id: string;
  name: string;
  nutritionBonus: number;
  waterRetention: number;
  initialNPK: { n: number; p: number; k: number };
  price: number;
  requiredLevel: number;
  // 🔥 НОВОЕ ПОЛЕ
  cec: number; // катионообменная ёмкость
}

export interface Box {
  id: string;
  name: string;
  type: 'open' | 'growbox' | 'greenhouse';
  climateControl: boolean;
  protection: number;
  volume: number;
  /** Сколько растений помещается */
  plantSlots: number;
  insulation: number;
  price: number;
  requiredLevel: number;
}

export interface Ventilation {
  id: string;
  name: string;
  type: 'exhaust' | 'fan';
  power: number;
  noiseLevel: number;
  bonusHealth: number;
  bonusGrowth: number;
  price: number;
  requiredLevel: number;
}

/** Живые помощники: насекомые, хищные клещи и полезная бактерия */
export type HelperKind = 'ladybugs' | 'phytoseiulus' | 'encarsia' | 'bacillus';

export interface Treatment {
  id: string;
  name: string;
  type: 'fungicide' | 'insecticide' | 'acaricide' | 'helper';
  /** Кого выпускают в сад. Есть только у помощников */
  helper?: HelperKind;
  description?: string;
  price: number;
  requiredLevel: number;
}

export interface Automation {
  id: string;
  name: string;
  type: 'water' | 'fertilizer';
  /** Бак, из которого поливаются растения */
  tankLiters: number;
  /** Бак наполняется сам */
  autoRefill?: boolean;
  price: number;
  requiredLevel: number;
}

export interface Cooler {
  id: string;
  name: string;
  coolingPower: number;
  /** В холод греет комнату до той же температуры */
  heats?: boolean;
  /** Ровная температура ускоряет рост */
  bonusGrowth?: number;
  price: number;
  requiredLevel: number;
}

export interface Heater {
  id: string;
  name: string;
  /** Сколько тепла даёт, Вт */
  heatingPower: number;
  price: number;
  requiredLevel: number;
}

export interface CO2Generator {
  id: string;
  name: string;
  type: 'bag' | 'cylinder';
  /** Сколько ppm в секунду даёт открытый клапан в боксе на 200 литров */
  co2Boost: number;
  durationHours: number;
  price: number;
  requiredLevel: number;
}

export interface Timer {
  id: string;
  /** Больше не продаётся: работал так же, как механический */
  retired?: boolean;
  name: string;
  price: number;
  requiredLevel: number;
}

export interface Sensor {
  id: string;
  name: string;
  type: 'co2' | 'temperature' | 'humidity' | 'substrate-moisture' | 'ph' | 'tds';
  accuracy: number;
  price: number;
  requiredLevel: number;
}

export interface ClimateController {
  id: string;
  /** Сам подбирает климат под растения */
  autoTargets?: boolean;
  name: string;
  price: number;
  requiredLevel: number;
}

export interface Humidifier {
  id: string;
  name: string;
  capacity: number;
  evaporationRate: number;
  price: number;
  requiredLevel: number;
}

export interface VariableExhaust {
  id: string;
  name: string;
  minPower: number;
  maxPower: number;
  speedControl: boolean;
  bonusHealth: number;
  bonusGrowth: number;
  price: number;
  requiredLevel: number;
}

export interface CarbonFilter {
  id: string;
  name: string;
  /** Сколько воздуха успевает очистить, м³/ч */
  airflow: number;
  bonusHealth: number;
  bonusGrowth: number;
  /** Прибавка к качеству урожая, % */
  bonusQuality: number;
  price: number;
  requiredLevel: number;
}

export interface Fertilizer {
  id: string;
  name: string;
  type: 'veg' | 'bloom';
  tier: 1 | 2 | 3;
  npk: { n: number; p: number; k: number };
  npkPercent: { n: number; p: number; k: number };
  microElements?: string;
  phEffect?: number;
  price: number;
  requiredLevel: number;
  volumePerUnit: number;
}

export interface PHAdjuster {
  id: string;
  name: string;
  type: 'up' | 'down';
  price: number;
  requiredLevel: number;
  strength: number;
  volumePerUnit: number;
}

export interface PHMeter {
  id: string;
  name: string;
  price: number;
  requiredLevel: number;
  accuracy: number;
}

export interface TDSMeter {
  id: string;
  name: string;
  price: number;
  requiredLevel: number;
  accuracy: number;
}

export interface AutoPHMeter {
  id: string;
  name: string;
  price: number;
  requiredLevel: number;
  accuracy: number;
}

export interface AutoTDSMeter {
  id: string;
  name: string;
  price: number;
  requiredLevel: number;
  accuracy: number;
}

export interface Press {
  id: string;
  name: string;
  description: string;
  price: number;
  requiredLevel: number;
  maxTons: number;
  /** Размер плит для карточки в магазине */
  plates: string;
  /** Сколько граммов цветов помещается за один отжим */
  loadGrams: number;
  /** На сколько градусов плиты могут отличаться от настройки */
  tempError: number;
}

interface PressSupply {
  id: string;
  name: string;
  description: string;
  price: number;
  requiredLevel: number;
  /** Штук в упаковке */
  packSize: number;
}

export interface PressBag extends PressSupply {
  micron: 25 | 50 | 75 | 120;
}

export type PressPaper = PressSupply;

/** Сеялка или машинка для стирки: отделяет трихомы от сухих цветов */
export interface Separator {
  id: string;
  name: string;
  description: string;
  price: number;
  requiredLevel: number;
  /** Сколько граммов цветов помещается за раз */
  loadGrams: number;
}

/** Мешок для стирки: служит долго и собирает свою фракцию хэша */
export interface WashBag {
  id: string;
  name: string;
  description: string;
  price: number;
  requiredLevel: number;
  micron: 25 | 50 | 75 | 120;
}

export type Ice = PressSupply;

/** Удобрение с особым действием. Одна порция на растение */
export type BoosterKind = 'organic' | 'root' | 'bloom' | 'resin';
export interface Booster {
  id: string;
  kind: BoosterKind;
  name: string;
  description: string;
  price: number;
  requiredLevel: number;
}

export interface Freezer {
  id: string;
  name: string;
  description: string;
  price: number;
  requiredLevel: number;
  /** Сколько урожаев хранится одновременно */
  freezerPlaces: number;
}

export interface DryingRack {
  id: string;
  name: string;
  description: string;
  price: number;
  requiredLevel: number;
  /** Сколько урожаев сохнет одновременно */
  dryingPlaces: number;
  dryingMinutes: number;
  /** Климат выставляет игрок, от него зависят время сушки и качество */
  climateSet?: boolean;
}

/** Банки, в которых выдерживают сухие цветы */
export interface CuringJars {
  id: string;
  name: string;
  description: string;
  price: number;
  requiredLevel: number;
  /** Сколько урожаев выдерживается одновременно */
  curingPlaces: number;
  /** Сколько недель выдержки проходит между проветриваниями */
  stepsPerAiring: number;
}

/** table – без нагрева, stove – плита и духовка, dryer – сушилка */
export type KitchenStation = 'table' | 'stove' | 'dryer';

export interface KitchenDevice {
  id: string;
  name: string;
  description: string;
  price: number;
  requiredLevel: number;
  station: KitchenStation;
  /** Сколько блюд готовится одновременно */
  cookingPlaces: number;
  /** Сколько одинаковых блюд помещается на одном месте */
  dishesPerPlace: number;
}

export type Equipment =
  | KitchenDevice
  | Press
  | PressBag
  | PressPaper
  | Freezer
  | Booster
  | Separator
  | WashBag
  | Ice
  | DryingRack
  | CuringJars
  | Pot
  | Light
  | Substrate
  | Box
  | Ventilation
  | Treatment
  | Automation
  | Cooler
  | Heater
  | CO2Generator
  | Timer
  | Sensor
  | ClimateController
  | Humidifier
  | VariableExhaust
  | CarbonFilter
  | Fertilizer
  | PHAdjuster
  | PHMeter
  | TDSMeter
  | AutoPHMeter
  | AutoTDSMeter;