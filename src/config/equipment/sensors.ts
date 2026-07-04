// src/config/equipment/sensors.ts

import type { Sensor } from '../../types/equipment';

export const sensors: Sensor[] = [
  // Существующие (если есть)
  { id: 'sensor-co2', name: 'Датчик CO₂', type: 'co2', accuracy: 0.95, price: 4000 },
  { id: 'sensor-temp', name: 'Датчик температуры', type: 'temperature', accuracy: 0.9, price: 1500 },
  { id: 'sensor-humidity', name: 'Датчик влажности воздуха', type: 'humidity', accuracy: 0.9, price: 1500 },
  { id: 'sensor-substrate', name: 'Датчик влажности субстрата', type: 'substrate-moisture', accuracy: 0.85, price: 2000 },

  // ===== НОВЫЕ ДЕШЁВЫЕ ДАТЧИКИ =====
  { id: 'sensor-thermometer-basic', name: 'Термометр простой', type: 'temperature', accuracy: 0.7, price: 300 },
  { id: 'sensor-hygrometer-basic', name: 'Гигрометр простой', type: 'humidity', accuracy: 0.6, price: 300 },
];