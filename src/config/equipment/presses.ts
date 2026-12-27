import type { CuringJars, DryingRack, Press, PressBag, PressPaper } from '../../types/equipment';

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

export const DRYING_CABINET: DryingRack = {
  id: 'drying-cabinet', name: 'Сушильный шкаф', price: 60000, requiredLevel: 11,
  description: 'Держит температуру и влажность, которые вы зададите. Медленная сушка в прохладе сохраняет аромат, быстрая в тепле экономит время.',
  dryingPlaces: 6, dryingMinutes: 40, climateSet: true,
};

/** От простого к лучшему: работает лучшее из купленного */
export const dryingRacks: (DryingRack | CuringJars)[] = [
  {
    id: 'drying-net', name: 'Сушильная сетка', price: 6000, requiredLevel: 6,
    description: 'Подвесная сетка с полками. Сушит больше урожаев сразу и быстрее, чем верёвка.',
    dryingPlaces: 6, dryingMinutes: 40,
  },
  DRYING_CABINET,
  {
    id: 'curing-jars', name: 'Банки для выдержки', price: 8000, requiredLevel: 7,
    description: 'Стеклянные банки с плотной крышкой. Сухие цветы в них дозревают и дорожают, но банку нужно проветривать.',
    curingPlaces: 3, stepsPerAiring: 1,
  },
  {
    id: 'curing-jars-pro', name: 'Банки с регулятором влаги', price: 75000, requiredLevel: 13,
    description: 'Пакетик внутри сам держит влажность 62%, поэтому проветривать приходится вдвое реже.',
    curingPlaces: 6, stepsPerAiring: 2,
  },
];
