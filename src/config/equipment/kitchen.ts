import type { KitchenDevice } from '../../types/equipment';

/** Стол есть у каждого: на нём готовят то, что не нужно греть */
export const TABLE = { places: 2, dishesPerPlace: 2 };

/** От простого к лучшему: плита и сушилка работают каждая своя, лучшая из купленных */
export const kitchen: KitchenDevice[] = [
  {
    id: 'kitchen-plate', name: 'Плитка на одну конфорку', price: 2500, requiredLevel: 3, station: 'stove',
    description: 'Настольная плитка с регулятором. Для чая, соуса и первых банок с вареньем.',
    cookingPlaces: 1, dishesPerPlace: 1,
  },
  {
    id: 'kitchen-dryer', name: 'Сушилка для трав и овощей', price: 9000, requiredLevel: 5, station: 'dryer',
    description: 'Тёплый воздух проходит через поддоны. Сушит мяту, базилик, томаты и цукаты.',
    cookingPlaces: 2, dishesPerPlace: 1,
  },
  {
    id: 'kitchen-stove', name: 'Плита на четыре конфорки', price: 40000, requiredLevel: 9, station: 'stove',
    description: 'Четыре блюда сразу, и в каждую кастрюлю помещается двойная порция.',
    cookingPlaces: 4, dishesPerPlace: 2,
  },
  {
    id: 'kitchen-dryer-pro', name: 'Сушильный шкаф для кухни', price: 70000, requiredLevel: 12, station: 'dryer',
    description: 'Шесть широких поддонов и ровный обдув. Удобно ставить на ночь.',
    cookingPlaces: 6, dishesPerPlace: 2,
  },
  {
    id: 'kitchen-range', name: 'Ресторанная плита', price: 190000, requiredLevel: 15, station: 'stove',
    description: 'Шесть мощных конфорок и большие кастрюли: хватит на целое кафе.',
    cookingPlaces: 6, dishesPerPlace: 4,
  },
];
