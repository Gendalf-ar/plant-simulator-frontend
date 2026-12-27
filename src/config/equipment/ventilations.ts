// src/config/equipment/ventilations.ts

import type { Ventilation } from '../../types/equipment';

export const ventilations: Ventilation[] = [
  { id: 'vent-exhaust-small', name: 'Вытяжка малая', type: 'exhaust', power: 100, noiseLevel: 30, bonusHealth: 5, bonusGrowth: 1.05, price: 3000, requiredLevel: 5 },
  { id: 'vent-exhaust-medium', name: 'Вытяжка средняя', type: 'exhaust', power: 200, noiseLevel: 40, bonusHealth: 10, bonusGrowth: 1.1, price: 14000, requiredLevel: 8 },
  { id: 'vent-exhaust-large', name: 'Вытяжка мощная', type: 'exhaust', power: 400, noiseLevel: 50, bonusHealth: 15, bonusGrowth: 1.2, price: 40000, requiredLevel: 11 },
  { id: 'vent-fan-small', name: 'Вентилятор малый', type: 'fan', power: 50, noiseLevel: 25, bonusHealth: 3, bonusGrowth: 1.02, price: 2000, requiredLevel: 2 },
  { id: 'vent-fan-medium', name: 'Вентилятор средний', type: 'fan', power: 100, noiseLevel: 35, bonusHealth: 6, bonusGrowth: 1.05, price: 3500, requiredLevel: 4 },
  { id: 'vent-fan-large', name: 'Вентилятор мощный', type: 'fan', power: 200, noiseLevel: 45, bonusHealth: 10, bonusGrowth: 1.1, price: 12000, requiredLevel: 7 },
  {
    id: 'vent-fan-orbit',
    name: 'Вентилятор с поворотом',
    type: 'fan',
    power: 200,
    noiseLevel: 40,
    bonusHealth: 13,
    bonusGrowth: 1.13,
    price: 82000,
    requiredLevel: 14
  },
  {
    // Раньше у неё был встроенный угольный фильтр. Номер остался прежним, чтобы вещь не пропала у игроков
    id: 'vent-exhaust-carbon',
    name: 'Вытяжка канальная',
    type: 'exhaust',
    power: 400,
    noiseLevel: 35,
    bonusHealth: 20,
    bonusGrowth: 1.25,
    price: 200000,
    requiredLevel: 17
  },
];