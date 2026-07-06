import type { PHMeter } from '../../types/equipment';

export const phMeters: PHMeter[] = [
  {
    id: 'ph-meter-basic',
    name: 'PH-метр базовый',
    price: 50,
    requiredLevel: 3,
    accuracy: 0.2,
  },
  {
    id: 'ph-meter-pro',
    name: 'PH-метр PRO',
    price: 120,
    requiredLevel: 10,
    accuracy: 0.05,
  },
];