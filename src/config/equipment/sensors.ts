// src/config/equipment/sensors.ts

import type { Sensor } from '../../types/equipment';

export const sensors: Sensor[] = [
  // Простые
  { id: 'sensor-thermometer-basic', name: 'Термометр простой', type: 'temperature', accuracy: 0.7, price: 300, requiredLevel: 1 },
  { id: 'sensor-hygrometer-basic', name: 'Гигрометр простой', type: 'humidity', accuracy: 0.6, price: 300, requiredLevel: 1 },
  // Профессиональные
  { id: 'sensor-temp', name: 'Датчик температуры', type: 'temperature', accuracy: 0.9, price: 1500, requiredLevel: 3 },
  { id: 'sensor-humidity', name: 'Датчик влажности воздуха', type: 'humidity', accuracy: 0.9, price: 1500, requiredLevel: 3 },
  { id: 'sensor-substrate', name: 'Датчик влажности субстрата', type: 'substrate-moisture', accuracy: 0.85, price: 2000, requiredLevel: 5 },
  { id: 'sensor-co2', name: 'Датчик CO₂', type: 'co2', accuracy: 0.95, price: 4000, requiredLevel: 7 },
];