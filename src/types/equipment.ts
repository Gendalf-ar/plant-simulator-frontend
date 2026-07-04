// src/types/equipment.ts

export interface Pot {
  id: string;
  name: string;
  size: 'small' | 'medium' | 'large';
  bonusHealth: number;
  bonusGrowth: number;
  volumeMultiplier: number;
  price: number;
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
  price: number;
}

export interface Substrate {
  id: string;
  name: string;
  nutritionBonus: number;
  waterRetention: number;
  initialNPK: { n: number; p: number; k: number };
  price: number;
}

export interface Box {
  id: string;
  name: string;
  type: 'open' | 'growbox' | 'greenhouse';
  climateControl: boolean;
  protection: number;        // защита от внешних воздействий (%)
  volume: number;            // объём в литрах
  insulation: number;        // 0–1 (1 – идеальная изоляция)
  price: number;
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
}

export interface Treatment {
  id: string;
  name: string;
  type: 'fungicide' | 'insecticide';
  price: number;
}

export interface Automation {
  id: string;
  name: string;
  type: 'water' | 'fertilizer';
  price: number;
}

export interface Cooler {
  id: string;
  name: string;
  coolingPower: number;
  price: number;
}

export interface CO2Generator {
  id: string;
  name: string;
  type: 'bag' | 'cylinder';
  co2Boost: number;
  durationHours: number;
  price: number;
}

export interface Timer {
  id: string;
  name: string;
  price: number;
}

export interface Sensor {
  id: string;
  name: string;
  type: 'co2' | 'temperature' | 'humidity' | 'substrate-moisture';
  accuracy: number;
  price: number;
}

export interface ClimateController {
  id: string;
  name: string;
  price: number;
}

export interface Humidifier {
  id: string;
  name: string;
  capacity: number;          // литры воды
  evaporationRate: number;   // литров в час
  price: number;
}

export interface VariableExhaust {
  id: string;
  name: string;
  minPower: number;
  maxPower: number;
  speedControl: boolean;
  price: number;
}

export type Equipment = Pot | Light | Substrate | Box | Ventilation | Treatment | Automation | Cooler | CO2Generator | Timer | Sensor | ClimateController | Humidifier | VariableExhaust;