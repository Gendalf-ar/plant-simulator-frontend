// src/config/equipment/pots.ts

import type { Pot } from '../../types/equipment';

export const pots: Pot[] = [
  { id: 'pot-small', name: 'Маленький горшок', size: 'small', bonusHealth: 5, bonusGrowth: 1.07, bonusCrop: 0, volumeMultiplier: 0.7, price: 200, requiredLevel: 1 },
  { id: 'pot-medium', name: 'Средний горшок', size: 'medium', bonusHealth: 10, bonusGrowth: 1.07, bonusCrop: 4, volumeMultiplier: 1.0, price: 400, requiredLevel: 3 },
  { id: 'pot-large', name: 'Большой горшок', size: 'large', bonusHealth: 20, bonusGrowth: 1.07, bonusCrop: 13, volumeMultiplier: 1.3, price: 1200, requiredLevel: 6 },
  {
    id: 'pot-glazed',
    name: 'Расписной горшок',
    size: 'large',
    bonusHealth: 22,
    bonusGrowth: 1.07, bonusCrop: 16,
    volumeMultiplier: 1.3,
    retired: true,
    price: 0,
    requiredLevel: 6
  },
  {
    id: 'pot-xl',
    name: 'Гроубэг XL',
    size: 'large',
    bonusHealth: 24,
    bonusGrowth: 1.07, bonusCrop: 18,
    volumeMultiplier: 1.7,
    price: 11000,
    requiredLevel: 12
  },
  {
    id: 'pot-air',
    name: 'Аэропот',
    size: 'large',
    bonusHealth: 30,
    bonusGrowth: 1.07, bonusCrop: 22,
    volumeMultiplier: 1.9,
    price: 45000,
    requiredLevel: 18
  },
];