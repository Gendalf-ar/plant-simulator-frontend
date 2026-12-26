// src/config/equipment/coolers.ts

import type { Cooler } from '../../types/equipment';

export const coolers: Cooler[] = [
  { id: 'cooler-small', name: 'Кондиционер малый', coolingPower: 50, price: 24000, requiredLevel: 9 },
  { id: 'cooler-medium', name: 'Кондиционер средний', coolingPower: 80, bonusGrowth: 1.03, price: 75000, requiredLevel: 13 },
  { id: 'cooler-large', name: 'Кондиционер мощный', coolingPower: 120, bonusGrowth: 1.06, price: 220000, requiredLevel: 18 },
  {
    id: 'cooler-split',
    name: 'Сплит-система',
    coolingPower: 160,
    heats: true,
    bonusGrowth: 1.1,
    price: 580000,
    requiredLevel: 21
  },
];