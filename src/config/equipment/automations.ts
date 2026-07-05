// src/config/equipment/automations.ts

import type { Automation } from '../../types/equipment';

export const automations: Automation[] = [
  { id: 'auto-water', name: 'Капельный полив', type: 'water', price: 2000, requiredLevel: 4 },
  { id: 'auto-fertilizer', name: 'Дозатор удобрений', type: 'fertilizer', price: 2500, requiredLevel: 6 },
];