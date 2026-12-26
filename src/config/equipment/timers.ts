// src/config/equipment/timers.ts

import type { Timer } from '../../types/equipment';

export const timers: Timer[] = [
  { id: 'timer-basic', name: 'Таймер механический', price: 1000, requiredLevel: 1 },
  { id: 'timer-digital', retired: true, name: 'Таймер цифровой', price: 2500, requiredLevel: 4 },
];