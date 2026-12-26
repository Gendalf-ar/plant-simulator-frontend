// src/config/equipment/treatments.ts

import type { Treatment } from '../../types/equipment';

export const treatments: Treatment[] = [
  { id: 'treatment-fungicide', name: 'Фунгицид', type: 'fungicide', price: 150, requiredLevel: 1 },
  { id: 'treatment-insecticide', name: 'Инсектицид', type: 'insecticide', price: 150, requiredLevel: 1 },
];