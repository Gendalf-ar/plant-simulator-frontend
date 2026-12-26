import type { DryingRack, Press, PressBag, PressPaper } from '../../types/equipment';

export const presses: Press[] = [
  {
    id: 'press-neo', name: 'Extraction Point NEO', price: 6000, requiredLevel: 5,
    description: 'Компактный пресс с ручным домкратом: удобно носить и пробовать небольшие порции.',
    maxTons: 6, plates: '130×80 мм', loadGrams: 15, tempError: 3,
  },
  {
    id: 'press-basilisk', name: 'Extraction Point «Василиск»', price: 110000, requiredLevel: 12,
    description: 'Мощный пресс на четырёх колоннах: ровно греет большие порции и точнее держит температуру.',
    maxTons: 10, plates: '140×100 мм', loadGrams: 25, tempError: 1,
  },
];

const bag = (micron: PressBag['micron'], description: string): PressBag => ({
  id: `press-bag-${micron}`, name: `Мешки для пресса ${micron} мкм`, micron, packSize: 10, price: 150, requiredLevel: 5, description,
});

export const pressSupplies: (PressBag | PressPaper)[] = [
  { id: 'press-paper', name: 'Бумага для пресса', packSize: 20, price: 100, requiredLevel: 5, description: 'На неё вытекает розин. На один отжим уходит лист.' },
  bag(120, 'Крупная сетка: розина больше всего, но в него попадает немного растения.'),
  bag(75, 'Хороший выбор для цветов: чистый розин почти без потерь.'),
  bag(50, 'Мелкая сетка: из цветов выйдет меньше розина.'),
  bag(25, 'Самая мелкая сетка. Цветы через неё отдают розин неохотно.'),
];

/** Верёвка есть у каждого, сетку можно купить */
export const FREE_RACK: Pick<DryingRack, 'name' | 'dryingPlaces' | 'dryingMinutes'> = { name: 'Верёвка для сушки', dryingPlaces: 3, dryingMinutes: 60 };

export const dryingRacks: DryingRack[] = [
  {
    id: 'drying-net', name: 'Сушильная сетка', price: 6000, requiredLevel: 6,
    description: 'Подвесная сетка с полками. Сушит больше урожаев сразу и быстрее, чем верёвка.',
    dryingPlaces: 6, dryingMinutes: 40,
  },
];
