// src/config/equipment/co2Generators.ts

import type { CO2Generator } from '../../types/equipment';

export const co2Generators: CO2Generator[] = [
  { id: 'co2-bag', name: 'Пакет CO₂ (24ч)', type: 'bag', co2Boost: 200, durationHours: 24, price: 3200, requiredLevel: 5 },
  { id: 'co2-cylinder', name: 'Баллон CO₂ (7д)', type: 'cylinder', co2Boost: 200, durationHours: 168, price: 24000, requiredLevel: 9 },
  {
    id: 'co2-station',
    name: 'Станция CO₂ (30д)',
    type: 'cylinder',
    co2Boost: 200,
    durationHours: 720,
    price: 140000,
    requiredLevel: 15
  },
];