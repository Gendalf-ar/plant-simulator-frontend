// src/config/equipment/humidifiers.ts

import type { Humidifier } from '../../types/equipment';

export const humidifiers: Humidifier[] = [
  { id: 'humidifier-3l', name: 'Увлажнитель 3л', capacity: 3, evaporationRate: 0.2, price: 3000, requiredLevel: 5 },
  { id: 'humidifier-5l', name: 'Увлажнитель 5л', capacity: 5, evaporationRate: 0.3, price: 6000, requiredLevel: 8 },
];