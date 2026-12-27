export type KitId = 'harvest' | 'subscribe';

export interface KitItem {
  id: string;
  /** seed или тип оборудования для buyEquipment */
  type: string;
  label: string;
  count: number;
}

/** Набор новичка из двух частей: за первый урожай и за подписку на канал */
export const STARTER_KITS: Record<KitId, readonly KitItem[]> = {
  harvest: [
    { id: 'pot-small', type: 'pot', label: 'Горшки', count: 2 },
    { id: 'tomato-skorospelka', type: 'seed', label: 'Семена', count: 3 },
    { id: 'fertilizer-bloom-basic', type: 'fertilizer', label: 'Удобрение', count: 1 },
  ],
  subscribe: [
    { id: 'led-t1', type: 'light', label: 'Лампа', count: 1 },
    { id: 'timer-basic', type: 'timer', label: 'Таймер', count: 1 },
    { id: 'sensor-thermometer-basic', type: 'sensor', label: 'Термометр', count: 1 },
    { id: 'sensor-hygrometer-basic', type: 'sensor', label: 'Гигрометр', count: 1 },
    { id: 'treatment-fungicide', type: 'treatment', label: 'Фунгицид', count: 1 },
    { id: 'treatment-insecticide', type: 'treatment', label: 'От тли', count: 1 },
  ],
};
