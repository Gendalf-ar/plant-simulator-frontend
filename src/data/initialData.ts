// src/data/initialData.ts

import { PlantVariety } from '../types/plant';
import type {
  Pot,
  Light,
  Substrate,
  Box,
  Ventilation,
  Treatment,
  Automation,
  Cooler,
  CO2Generator,
  Timer,
  Sensor,
  ClimateController,
  Humidifier,
  VariableExhaust,
} from '../types/equipment';

export const INITIAL_PROFILE = {
  coins: 500,
  experience: 0,
  level: 1,
  totalHarvests: 0,
};

export const SEED_SHOP: { variety: PlantVariety; price: number }[] = [
  { variety: PlantVariety.TOMATO, price: 200 },
  { variety: PlantVariety.PEPPER, price: 250 },
  { variety: PlantVariety.CUCUMBER, price: 200 },
  { variety: PlantVariety.WEED, price: 800 },
  { variety: PlantVariety.CACTUS, price: 150 },
];

export const EQUIPMENT_SHOP = {
  pots: [
    { id: 'pot-small', name: 'Маленький горшок', size: 'small', bonusHealth: 5, bonusGrowth: 1.05, volumeMultiplier: 0.7, price: 200 },
    { id: 'pot-medium', name: 'Средний горшок', size: 'medium', bonusHealth: 10, bonusGrowth: 1.1, volumeMultiplier: 1.0, price: 400 },
    { id: 'pot-large', name: 'Большой горшок', size: 'large', bonusHealth: 20, bonusGrowth: 1.2, volumeMultiplier: 1.3, price: 800 },
  ] as Pot[],

  lights: [
    // LED
    { id: 'led-t1', name: 'LED T1 (базовая)', type: 'led', power: 50, lightEfficiency: 1.1, heatOutput: 0.08, spectrumType: 'full', tier: 1, dimmable: false, spectrumModes: ['full'], price: 1500 },
    { id: 'led-t2', name: 'LED T2 (начальная)', type: 'led', power: 80, lightEfficiency: 1.2, heatOutput: 0.1, spectrumType: 'full', tier: 2, dimmable: false, spectrumModes: ['full'], price: 3000 },
    { id: 'led-t3', name: 'LED T3 (средняя)', type: 'led', power: 100, lightEfficiency: 1.3, heatOutput: 0.12, spectrumType: 'full', tier: 3, dimmable: true, spectrumModes: ['veg', 'flower', 'full'], price: 6500 },
    { id: 'led-t4', name: 'LED T4 (продвинутая)', type: 'led', power: 150, lightEfficiency: 1.5, heatOutput: 0.15, spectrumType: 'full', tier: 4, dimmable: true, spectrumModes: ['veg', 'flower', 'full'], price: 15000 },
    { id: 'led-t5', name: 'LED T5 (топовая)', type: 'led', power: 200, lightEfficiency: 1.8, heatOutput: 0.18, spectrumType: 'full', tier: 5, dimmable: true, spectrumModes: ['veg', 'flower', 'full'], price: 30000 },
    // HPS
    { id: 'hps-t2', name: 'HPS T2 (начальная)', type: 'hps', power: 150, lightEfficiency: 1.3, heatOutput: 0.3, spectrumType: 'flower', tier: 2, dimmable: false, spectrumModes: ['flower'], price: 2500 },
    { id: 'hps-t3', name: 'HPS T3 (средняя)', type: 'hps', power: 250, lightEfficiency: 1.5, heatOutput: 0.4, spectrumType: 'flower', tier: 3, dimmable: false, spectrumModes: ['flower'], price: 4500 },
    { id: 'hps-t4', name: 'HPS T4 (продвинутая)', type: 'hps', power: 400, lightEfficiency: 1.7, heatOutput: 0.5, spectrumType: 'flower', tier: 4, dimmable: false, spectrumModes: ['flower'], price: 7000 },
    // Люминесцентные
    { id: 'fluo-t1', name: 'Люминесцентная T1 (базовая)', type: 'fluorescent', power: 40, lightEfficiency: 0.9, heatOutput: 0.15, spectrumType: 'veg', tier: 1, dimmable: false, spectrumModes: ['veg'], price: 1200 },
    { id: 'fluo-t2', name: 'Люминесцентная T2 (средняя)', type: 'fluorescent', power: 60, lightEfficiency: 1.1, heatOutput: 0.2, spectrumType: 'veg', tier: 2, dimmable: false, spectrumModes: ['veg'], price: 2500 },
    // Старые лампы для совместимости с инвентарём
    { id: 'light-led', name: 'LED лампа (старая)', type: 'led', power: 100, lightEfficiency: 1.3, heatOutput: 0.1, spectrumType: 'full', tier: 3, dimmable: false, spectrumModes: ['full'], price: 3000 },
    { id: 'light-hps', name: 'HPS лампа (старая)', type: 'hps', power: 250, lightEfficiency: 1.5, heatOutput: 0.4, spectrumType: 'flower', tier: 3, dimmable: false, spectrumModes: ['flower'], price: 4500 },
    { id: 'light-fluorescent', name: 'Люминесцентная лампа (старая)', type: 'fluorescent', power: 60, lightEfficiency: 1.1, heatOutput: 0.2, spectrumType: 'veg', tier: 2, dimmable: false, spectrumModes: ['veg'], price: 2500 },
  ] as Light[],

  substrates: [
    { id: 'substrate-soil', name: 'Земля', nutritionBonus: 10, waterRetention: 0.6, initialNPK: { n: 60, p: 40, k: 50 }, price: 150 },
    { id: 'substrate-coconut', name: 'Кокос', nutritionBonus: 5, waterRetention: 0.8, initialNPK: { n: 10, p: 5, k: 10 }, price: 250 },
    { id: 'substrate-hydro', name: 'Гидропоника', nutritionBonus: 20, waterRetention: 0.3, initialNPK: { n: 0, p: 0, k: 0 }, price: 500 },
  ] as Substrate[],

  boxes: [
    { id: 'box-open', name: 'Открытый грунт', type: 'open', climateControl: false, protection: 0, price: 0 },
    { id: 'box-growbox', name: 'Гроубокс', type: 'growbox', climateControl: true, protection: 50, price: 12000 },
    { id: 'box-greenhouse', name: 'Теплица', type: 'greenhouse', climateControl: true, protection: 70, price: 25000 },
  ] as Box[],

  ventilations: [
    { id: 'vent-exhaust-small', name: 'Вытяжка малая', type: 'exhaust', power: 100, noiseLevel: 30, bonusHealth: 5, bonusGrowth: 1.05, price: 3000 },
    { id: 'vent-exhaust-medium', name: 'Вытяжка средняя', type: 'exhaust', power: 200, noiseLevel: 40, bonusHealth: 10, bonusGrowth: 1.1, price: 5500 },
    { id: 'vent-exhaust-large', name: 'Вытяжка мощная', type: 'exhaust', power: 400, noiseLevel: 50, bonusHealth: 15, bonusGrowth: 1.2, price: 10000 },
    { id: 'vent-fan-small', name: 'Вентилятор малый', type: 'fan', power: 50, noiseLevel: 25, bonusHealth: 3, bonusGrowth: 1.02, price: 2000 },
    { id: 'vent-fan-medium', name: 'Вентилятор средний', type: 'fan', power: 100, noiseLevel: 35, bonusHealth: 6, bonusGrowth: 1.05, price: 3500 },
    { id: 'vent-fan-large', name: 'Вентилятор мощный', type: 'fan', power: 200, noiseLevel: 45, bonusHealth: 10, bonusGrowth: 1.1, price: 6000 },
  ] as Ventilation[],

  treatments: [
    { id: 'treatment-fungicide', name: 'Фунгицид', type: 'fungicide', price: 500 },
    { id: 'treatment-insecticide', name: 'Инсектицид', type: 'insecticide', price: 500 },
  ] as Treatment[],

  automations: [
    { id: 'auto-water', name: 'Капельный полив', type: 'water', price: 2000 },
    { id: 'auto-fertilizer', name: 'Дозатор удобрений', type: 'fertilizer', price: 2500 },
  ] as Automation[],

  coolers: [
    { id: 'cooler-small', name: 'Кондиционер малый', coolingPower: 50, price: 8000 },
    { id: 'cooler-medium', name: 'Кондиционер средний', coolingPower: 80, price: 15000 },
    { id: 'cooler-large', name: 'Кондиционер мощный', coolingPower: 120, price: 30000 },
  ] as Cooler[],

  co2Generators: [
    { id: 'co2-bag', name: 'Пакет CO₂ (24ч)', type: 'bag', co2Boost: 200, durationHours: 24, price: 3200 },
    { id: 'co2-cylinder', name: 'Баллон CO₂ (7д)', type: 'cylinder', co2Boost: 200, durationHours: 168, price: 8000 },
  ] as CO2Generator[],

  timers: [
    { id: 'timer-basic', name: 'Таймер механический', price: 1000 },
    { id: 'timer-digital', name: 'Таймер цифровой', price: 2500 },
  ] as Timer[],

  sensors: [
    { id: 'sensor-co2', name: 'Датчик CO₂', type: 'co2', accuracy: 0.95, price: 4000 },
    { id: 'sensor-temp', name: 'Датчик температуры', type: 'temperature', accuracy: 0.9, price: 1500 },
    { id: 'sensor-humidity', name: 'Датчик влажности воздуха', type: 'humidity', accuracy: 0.9, price: 1500 },
    { id: 'sensor-substrate', name: 'Датчик влажности субстрата', type: 'substrate-moisture', accuracy: 0.85, price: 2000 },
  ] as Sensor[],

  climateControllers: [
    { id: 'climate-basic', name: 'Климат-контроль базовый', price: 12000 },
    { id: 'climate-pro', name: 'Климат-контроль PRO', price: 26000 },
  ] as ClimateController[],

  humidifiers: [
    { id: 'humidifier-3l', name: 'Увлажнитель 3л', capacity: 3, evaporationRate: 0.2, price: 3000 },
    { id: 'humidifier-5l', name: 'Увлажнитель 5л', capacity: 5, evaporationRate: 0.3, price: 6000 },
  ] as Humidifier[],

  variableExhausts: [
    { id: 'vexhaust-small', name: 'Вытяжка Vario 100', minPower: 50, maxPower: 150, speedControl: true, price: 5000 },
    { id: 'vexhaust-medium', name: 'Вытяжка Vario 200', minPower: 100, maxPower: 250, speedControl: true, price: 8500 },
    { id: 'vexhaust-large', name: 'Вытяжка Vario 400', minPower: 200, maxPower: 400, speedControl: true, price: 15000 },
  ] as VariableExhaust[],
};