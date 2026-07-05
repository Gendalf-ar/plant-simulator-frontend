// src/config/equipment/treatments.ts

import type { Treatment } from '../../types/equipment';

export const treatments: Treatment[] = [
  { id: 'treatment-fungicide', name: 'Фунгицид', type: 'fungicide', price: 500, requiredLevel: 1 },
  { id: 'treatment-insecticide', name: 'Инсектицид', type: 'insecticide', price: 500, requiredLevel: 1 },
];