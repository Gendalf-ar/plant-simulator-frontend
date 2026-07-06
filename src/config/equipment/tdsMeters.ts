import type { TDSMeter } from '../../types/equipment';

export const tdsMeters: TDSMeter[] = [
  {
    id: 'tds-meter-basic',
    name: 'TDS-метр базовый',
    price: 50,
    requiredLevel: 3,
    accuracy: 20,
  },
  {
    id: 'tds-meter-pro',
    name: 'TDS-метр PRO',
    price: 120,
    requiredLevel: 10,
    accuracy: 5,
  },
];