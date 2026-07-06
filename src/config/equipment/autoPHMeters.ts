import type { AutoPHMeter } from '../../types/equipment';

export const autoPHMeters: AutoPHMeter[] = [
  {
    id: 'auto-ph-meter-basic',
    name: 'PH-датчик для автодозатора (базовый)',
    price: 80,
    requiredLevel: 5,
    accuracy: 0.2,
  },
  {
    id: 'auto-ph-meter-pro',
    name: 'PH-датчик для автодозатора PRO',
    price: 150,
    requiredLevel: 10,
    accuracy: 0.05,
  },
];