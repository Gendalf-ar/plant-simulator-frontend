// src/config/equipment/automations.ts

import type { Automation } from '../../types/equipment';

/** Бак без автоматики: полив только вручную */
export const MANUAL_TANK_LITERS = 5;

export const automations: Automation[] = [
  { id: 'auto-water', name: 'Капельный полив', type: 'water', tankLiters: 10, price: 2000, requiredLevel: 4 },
  { id: 'auto-fertilizer', name: 'Дозатор удобрений', type: 'fertilizer', tankLiters: 10, price: 3800, requiredLevel: 6 },
  {
    id: 'auto-water-pro',
    name: 'Капельный полив PRO',
    type: 'water',
    tankLiters: 30,
    price: 48000,
    requiredLevel: 11
  },
  {
    id: 'auto-water-mains',
    name: 'Полив от водопровода',
    type: 'water',
    tankLiters: 60,
    autoRefill: true,
    price: 360000,
    requiredLevel: 19
  },
];