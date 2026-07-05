// src/config/equipment/pots.ts

import type { Pot } from '../../types/equipment';

export const pots: Pot[] = [
  { id: 'pot-small', name: 'Маленький горшок', size: 'small', bonusHealth: 5, bonusGrowth: 1.05, volumeMultiplier: 0.7, price: 200, requiredLevel: 1 },
  { id: 'pot-medium', name: 'Средний горшок', size: 'medium', bonusHealth: 10, bonusGrowth: 1.1, volumeMultiplier: 1.0, price: 400, requiredLevel: 3 },
  { id: 'pot-large', name: 'Большой горшок', size: 'large', bonusHealth: 20, bonusGrowth: 1.2, volumeMultiplier: 1.3, price: 800, requiredLevel: 6 },
];