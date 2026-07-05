// src/config/equipment/coolers.ts

import type { Cooler } from '../../types/equipment';

export const coolers: Cooler[] = [
  { id: 'cooler-small', name: 'Кондиционер малый', coolingPower: 50, price: 8000, requiredLevel: 9 },
  { id: 'cooler-medium', name: 'Кондиционер средний', coolingPower: 80, price: 15000, requiredLevel: 13 },
  { id: 'cooler-large', name: 'Кондиционер мощный', coolingPower: 120, price: 30000, requiredLevel: 18 },
];