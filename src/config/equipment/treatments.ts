// src/config/equipment/treatments.ts

import type { Treatment } from '../../types/equipment';

export const treatments: Treatment[] = [
  { id: 'treatment-fungicide', name: 'Фунгицид', type: 'fungicide', price: 150, requiredLevel: 1, description: 'Лечит одно растение от фитофторы и мучнистой росы. Полезным насекомым не вредит.' },
  { id: 'treatment-insecticide', name: 'Инсектицид', type: 'insecticide', price: 150, requiredLevel: 1, description: 'Убирает с одного растения тлю и белокрылку. Губит и полезных насекомых.' },
  { id: 'treatment-acaricide', name: 'Акарицид', type: 'acaricide', price: 180, requiredLevel: 4, description: 'Убирает с одного растения паутинного клеща. Губит и хищных клещей.' },
  { id: 'treatment-ladybugs', name: 'Божьи коровки', type: 'helper', helper: 'ladybugs', price: 350, requiredLevel: 2, description: 'Час едят тлю во всём саду и не дают ей появиться. Время идёт, только пока вы в игре.' },
  { id: 'treatment-bacillus', name: 'Сенная палочка', type: 'helper', helper: 'bacillus', price: 400, requiredLevel: 3, description: 'Полезная бактерия. Час защищает весь сад от фитофторы и мучнистой росы, а больные растения вылечит. Время идёт, только пока вы в игре.' },
  { id: 'treatment-phytoseiulus', name: 'Хищные клещи', type: 'helper', helper: 'phytoseiulus', price: 400, requiredLevel: 4, description: 'Час охотятся на паутинного клеща во всём саду. Быстрее всего работают во влажном воздухе. Время идёт, только пока вы в игре.' },
  { id: 'treatment-encarsia', name: 'Энкарзия', type: 'helper', helper: 'encarsia', price: 400, requiredLevel: 6, description: 'Крошечный наездник, человеку не опасен. Час ищет личинок белокрылки во всём саду. Время идёт, только пока вы в игре.' },
];
