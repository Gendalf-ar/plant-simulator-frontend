// src/config/equipment/humidifiers.ts

import type { Humidifier } from '../../types/equipment';

export const humidifiers: Humidifier[] = [
  { id: 'humidifier-3l', name: 'Увлажнитель 3л', capacity: 3, evaporationRate: 0.2, price: 3000, requiredLevel: 5 },
  { id: 'humidifier-5l', name: 'Увлажнитель 5л', capacity: 5, evaporationRate: 0.3, price: 15000, requiredLevel: 8 },
  {
    id: 'humidifier-12l',
    name: 'Увлажнитель 12л',
    capacity: 12,
    evaporationRate: 0.4,
    price: 63000,
    requiredLevel: 12
  },
];