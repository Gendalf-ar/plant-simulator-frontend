// src/config/equipment/climateControllers.ts

import type { ClimateController } from '../../types/equipment';

export const climateControllers: ClimateController[] = [
  { id: 'climate-basic', name: 'Климат-контроль базовый', price: 30000, requiredLevel: 8 },
  { id: 'climate-pro', autoTargets: true, name: 'Климат-контроль PRO', price: 140000, requiredLevel: 14 },
];