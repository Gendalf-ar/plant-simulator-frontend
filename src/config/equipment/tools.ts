import type { GardenTool } from '../../types/equipment';

/** Лейка, которой поливают весь сад одним нажатием */
export const COPPER_CAN_ID = 'can-copper';

export const tools: GardenTool[] = [
  { id: COPPER_CAN_ID, name: 'Медная лейка', description: 'Поливает весь сад одним нажатием', retired: true, price: 0, requiredLevel: 1 },
];
