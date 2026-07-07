export interface Pot {
  id: string;
  name: string;
  size: 'small' | 'medium' | 'large';
  bonusHealth: number;
  bonusGrowth: number;
  volumeMultiplier: number;
  price: number;
  requiredLevel: number;
}

export interface Light {
  id: string;
  name: string;
  type: 'led' | 'hps' | 'fluorescent';
  power: number;
  lightEfficiency: number;
  heatOutput: number;
  spectrumType: 'veg' | 'flower' | 'full';
  tier: number;
  dimmable: boolean;
  spectrumModes: ('veg' | 'flower' | 'full')[];
  hasUV?: boolean;
  hasIR?: boolean;
  uvIntensity?: number;
  irIntensity?: number;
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
}

export interface Box {
  id: string;
  name: string;
  type: 'open' | 'growbox' | 'greenhouse';
  climateControl: boolean;
  protection: number;
  volume: number;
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

export interface Treatment {
  id: string;
  name: string;
  type: 'fungicide' | 'insecticide';
  price: number;
  requiredLevel: number;
}

export interface Automation {
  id: string;
  name: string;
  type: 'water' | 'fertilizer';
  price: number;
  requiredLevel: number;
}

export interface Cooler {
  id: string;
  name: string;
  coolingPower: number;
  price: number;
  requiredLevel: number;
}

export interface CO2Generator {
  id: string;
  name: string;
  type: 'bag' | 'cylinder';
  co2Boost: number;
  durationHours: number;
  price: number;
  requiredLevel: number;
}

export interface Timer {
  id: string;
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
  price: number;
  requiredLevel: number;
}

// 🔥 ОБНОВЛЁННЫЙ ИНТЕРФЕЙС УДОБРЕНИЯ
export interface Fertilizer {
  id: string;
  name: string;
  type: 'veg' | 'bloom';
  tier: 1 | 2 | 3;
  npk: { n: number; p: number; k: number };          // базовое соотношение (например, 3-1-2)
  npkPercent: { n: number; p: number; k: number };   // процентное содержание (например, 3% N, 1% P₂O₅, 2% K₂O)
  microElements?: string;                            // микроэлементы (описание)
  phEffect?: number;                                 // влияние на pH (положительное – кислое, отрицательное – щелочное)
  price: number;
  requiredLevel: number;
  consumptionPerLiter: number;                       // мл на литр воды
  volumePerUnit: number;                             // объём одной бутылки в мл
}

export interface PHAdjuster {
  id: string;
  name: string;
  type: 'up' | 'down';
  price: number;
  requiredLevel: number;
  strength: number;            // изменение pH на 1 мл
  volumePerUnit: number;       // объём одной бутылки в мл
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

// Обновлённый объединённый тип
export type Equipment =
  | Pot
  | Light
  | Substrate
  | Box
  | Ventilation
  | Treatment
  | Automation
  | Cooler
  | CO2Generator
  | Timer
  | Sensor
  | ClimateController
  | Humidifier
  | VariableExhaust
  | Fertilizer
  | PHAdjuster
  | PHMeter
  | TDSMeter
  | AutoPHMeter
  | AutoTDSMeter;