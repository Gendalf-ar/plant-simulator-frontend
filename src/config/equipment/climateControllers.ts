// src/config/equipment/climateControllers.ts

import type { ClimateController } from '../../types/equipment';

export const climateControllers: ClimateController[] = [
  { id: 'climate-basic', name: 'Климат-контроль базовый', price: 12000, requiredLevel: 8 },
  { id: 'climate-pro', autoTargets: true, name: 'Климат-контроль PRO', price: 26000, requiredLevel: 14 },
];