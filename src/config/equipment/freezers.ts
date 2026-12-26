import type { Freezer } from '../../types/equipment';

/** От меньшей к большей: работает лучшая из купленных */
export const freezers: Freezer[] = [
  {
    id: 'freezer-small', name: 'Морозилка', price: 35000, requiredLevel: 10, freezerPlaces: 2,
    description: 'Замораживает свежесрезанные цветы и сохраняет их аромат. Из них делают лайв хэш и лайв розин.',
  },
  {
    id: 'freezer-chest', name: 'Морозильный ларь', price: 180000, requiredLevel: 15, freezerPlaces: 5,
    description: 'Большой ларь для свежих цветов: хватит на несколько стирок.',
  },
];
