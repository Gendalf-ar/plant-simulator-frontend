import type { AutoTDSMeter } from '../../types/equipment';

export const autoTDSMeters: AutoTDSMeter[] = [
  {
    id: 'auto-tds-meter-basic',
    name: 'TDS-датчик для автодозатора (базовый)',
    price: 80,
    requiredLevel: 5,
    accuracy: 20,
  },
  {
    id: 'auto-tds-meter-pro',
    name: 'TDS-датчик для автодозатора PRO',
    price: 150,
    requiredLevel: 10,
    accuracy: 5,
  },
];