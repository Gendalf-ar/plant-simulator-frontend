// src/config/equipment/boxes.ts

import type { Box } from '../../types/equipment';

export const boxes: Box[] = [
  {
    id: 'box-open',
    name: 'Открытый грунт',
    type: 'open',
    climateControl: false,
    protection: 0,
    volume: 10000,    // очень большой объём
    insulation: 0.1,  // почти нет изоляции
    price: 0,
  },
  {
    id: 'box-growbox-small',
    name: 'Гроубокс S (100л)',
    type: 'growbox',
    climateControl: true,
    protection: 50,
    volume: 100,
    insulation: 0.7,
    price: 8000,
  },
  {
    id: 'box-growbox-medium',
    name: 'Гроубокс M (200л)',
    type: 'growbox',
    climateControl: true,
    protection: 60,
    volume: 200,
    insulation: 0.8,
    price: 15000,
  },
  {
    id: 'box-growbox-large',
    name: 'Гроубокс L (400л)',
    type: 'growbox',
    climateControl: true,
    protection: 70,
    volume: 400,
    insulation: 0.85,
    price: 25000,
  },
  {
    id: 'box-growbox-xl',
    name: 'Гроубокс XL (800л)',
    type: 'growbox',
    climateControl: true,
    protection: 80,
    volume: 800,
    insulation: 0.9,
    price: 40000,
  },
  {
    id: 'box-greenhouse-small',
    name: 'Теплица S (1000л)',
    type: 'greenhouse',
    climateControl: true,
    protection: 70,
    volume: 1000,
    insulation: 0.6,
    price: 20000,
  },
  {
    id: 'box-greenhouse-large',
    name: 'Теплица L (2000л)',
    type: 'greenhouse',
    climateControl: true,
    protection: 80,
    volume: 2000,
    insulation: 0.7,
    price: 40000,
  },
];