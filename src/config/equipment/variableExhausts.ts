// src/config/equipment/variableExhausts.ts

import type { VariableExhaust } from '../../types/equipment';

export const variableExhausts: VariableExhaust[] = [
  { id: 'vexhaust-small', name: 'Вытяжка Vario 100', minPower: 50, maxPower: 150, bonusHealth: 5, bonusGrowth: 1.02, speedControl: true, price: 7500, requiredLevel: 6 },
  { id: 'vexhaust-medium', name: 'Вытяжка Vario 200', minPower: 100, maxPower: 250, bonusHealth: 8, bonusGrowth: 1.04, speedControl: true, price: 30000, requiredLevel: 10 },
  { id: 'vexhaust-large', name: 'Вытяжка Vario 400', minPower: 200, maxPower: 400, bonusHealth: 12, bonusGrowth: 1.06, speedControl: true, price: 82000, requiredLevel: 14 },
];