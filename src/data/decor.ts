/** Место в саду. У фигурок их два: слева и справа */
export type DecorPlace = 'view' | 'fence' | 'path' | 'wall' | 'rug' | 'garland' | 'left' | 'right';
export type DecorKind = Exclude<DecorPlace, 'left' | 'right'> | 'figure';
export type DecorSetup = Partial<Record<DecorPlace, string>>;

export interface DecorItem {
  id: string;
  kind: DecorKind;
  name: string;
  price: number;
  level: number;
  /** Награда за событие недели: в магазине не продаётся */
  isPrize?: boolean;
  /** Бывает только в лавке редкостей */
  isRare?: boolean;
  /** Новогодний подарок */
  isHoliday?: boolean;
}

/** Такое украшение не купить за монеты: его можно только получить */
export const isGiftOnly = ({ isPrize, isRare, isHoliday }: DecorItem): boolean => !!(isPrize || isRare || isHoliday);

/** Где украшение видно: под открытым небом (грунт и теплица), в комнате с гроубоксом или везде */
export const DECOR_KINDS: { kind: DecorKind; label: string; scene: 'outdoor' | 'room' | 'any' }[] = [
  { kind: 'figure', label: 'Фигурки', scene: 'any' },
  { kind: 'garland', label: 'Гирлянды', scene: 'any' },
  { kind: 'view', label: 'Вид', scene: 'any' },
  { kind: 'fence', label: 'Заборы', scene: 'outdoor' },
  { kind: 'path', label: 'Дорожки', scene: 'outdoor' },
  { kind: 'wall', label: 'Стены', scene: 'room' },
  { kind: 'rug', label: 'Ковры', scene: 'room' },
];

/** За каждые пять разных украшений качество урожая растёт на 1%, но не больше чем на 5% */
const DECOR_PER_BONUS = 5;
const MAX_DECOR_BONUS = 5;

/** Сколько процентов качества добавляют собранные украшения. Стоять в саду им не обязательно */
export const getDecorBonus = (owned: string[]): number => Math.min(MAX_DECOR_BONUS, Math.floor(owned.length / DECOR_PER_BONUS));

/** Сколько украшений осталось до следующего процента. 0 – бонус уже наибольший */
export const getDecorsToNextBonus = (owned: string[]): number =>
  getDecorBonus(owned) >= MAX_DECOR_BONUS ? 0 : DECOR_PER_BONUS - (owned.length % DECOR_PER_BONUS);

export const DECOR: DecorItem[] = [
  { id: 'figure-mushrooms', kind: 'figure', name: 'Мухоморы', price: 300, level: 1 },
  { id: 'figure-gnome', kind: 'figure', name: 'Садовый гном', price: 600, level: 1 },
  { id: 'figure-frog', kind: 'figure', name: 'Лягушка на камне', price: 900, level: 2 },
  { id: 'figure-lamp', kind: 'figure', name: 'Садовый фонарь', price: 1500, level: 3 },
  { id: 'figure-birdhouse', kind: 'figure', name: 'Скворечник', price: 1800, level: 4 },
  { id: 'figure-scarecrow', kind: 'figure', name: 'Пугало', price: 2500, level: 5 },
  { id: 'figure-cart', kind: 'figure', name: 'Тележка с цветами', price: 4000, level: 7 },
  { id: 'figure-toro', kind: 'figure', name: 'Каменный фонарь', price: 6000, level: 9 },
  { id: 'figure-cat', kind: 'figure', name: 'Рыжий кот', price: 9000, level: 11 },
  { id: 'figure-fountain', kind: 'figure', name: 'Фонтан', price: 15000, level: 14 },
  { id: 'figure-gold-can', kind: 'figure', name: 'Золотая лейка', price: 40000, level: 18 },

  { id: 'garland-flags', kind: 'garland', name: 'Флажки', price: 800, level: 2 },
  { id: 'garland-warm', kind: 'garland', name: 'Тёплые огоньки', price: 1500, level: 4 },
  { id: 'garland-color', kind: 'garland', name: 'Цветные огоньки', price: 3000, level: 7 },
  { id: 'garland-paper', kind: 'garland', name: 'Бумажные фонарики', price: 7000, level: 11 },

  { id: 'view-mountains', kind: 'view', name: 'Горы', price: 3000, level: 4 },
  { id: 'view-sea', kind: 'view', name: 'Море', price: 6000, level: 7 },
  { id: 'view-lavender', kind: 'view', name: 'Лавандовое поле', price: 9000, level: 10 },
  { id: 'view-city', kind: 'view', name: 'Большой город', price: 14000, level: 13 },
  { id: 'view-fuji', kind: 'view', name: 'Фудзи и сакура', price: 25000, level: 16 },

  { id: 'fence-picket', kind: 'fence', name: 'Белый штакетник', price: 1000, level: 2 },
  { id: 'fence-wattle', kind: 'fence', name: 'Плетень', price: 2000, level: 5 },
  { id: 'fence-hedge', kind: 'fence', name: 'Живая изгородь', price: 5000, level: 8 },
  { id: 'fence-iron', kind: 'fence', name: 'Кованая ограда', price: 12000, level: 13 },

  { id: 'path-stone', kind: 'path', name: 'Каменная дорожка', price: 700, level: 1 },
  { id: 'path-planks', kind: 'path', name: 'Деревянный настил', price: 1500, level: 4 },
  { id: 'path-flowers', kind: 'path', name: 'Газон с цветами', price: 3500, level: 7 },
  { id: 'path-mosaic', kind: 'path', name: 'Мозаика', price: 9000, level: 12 },

  { id: 'wall-brick', kind: 'wall', name: 'Кирпич', price: 2000, level: 5 },
  { id: 'wall-tile', kind: 'wall', name: 'Белая плитка', price: 3500, level: 7 },
  { id: 'wall-leaves', kind: 'wall', name: 'Обои с листьями', price: 5000, level: 9 },
  { id: 'wall-loft', kind: 'wall', name: 'Тёмный лофт', price: 10000, level: 13 },

  { id: 'rug-stripes', kind: 'rug', name: 'Полосатый половик', price: 1200, level: 5 },
  { id: 'rug-grass', kind: 'rug', name: 'Травяной коврик', price: 2500, level: 7 },
  { id: 'rug-persian', kind: 'rug', name: 'Восточный ковёр', price: 8000, level: 12 },

  // За события недели
  { id: 'figure-basket', kind: 'figure', name: 'Корзина урожая', price: 0, level: 1, isPrize: true },
  { id: 'figure-tomato', kind: 'figure', name: 'Царь-томат', price: 0, level: 1, isPrize: true },
  { id: 'figure-leaf', kind: 'figure', name: 'Золотой лист', price: 0, level: 1, isPrize: true },
  { id: 'garland-peppers', kind: 'garland', name: 'Связка перцев', price: 0, level: 1, isPrize: true },
  { id: 'figure-rosin', kind: 'figure', name: 'Банка розина', price: 0, level: 1, isPrize: true },
  { id: 'figure-barrel', kind: 'figure', name: 'Бочка с огурцами', price: 0, level: 1, isPrize: true },
  { id: 'figure-hive', kind: 'figure', name: 'Улей', price: 0, level: 1, isPrize: true },
  { id: 'figure-cactus', kind: 'figure', name: 'Кактус в сомбреро', price: 0, level: 1, isPrize: true },
  { id: 'figure-samovar', kind: 'figure', name: 'Самовар', price: 0, level: 1, isPrize: true },
  { id: 'figure-strawberry', kind: 'figure', name: 'Клубничный домик', price: 0, level: 1, isPrize: true },
  { id: 'figure-herbs', kind: 'figure', name: 'Лейка с травами', price: 0, level: 1, isPrize: true },

  // Из лавки редкостей
  { id: 'figure-fox', kind: 'figure', name: 'Спящая лиса', price: 0, level: 1, isRare: true },
  { id: 'figure-windmill', kind: 'figure', name: 'Ветряная мельница', price: 0, level: 1, isRare: true },
  { id: 'garland-stars', kind: 'garland', name: 'Звёздное небо', price: 0, level: 1, isRare: true },

  // Новогодние подарки
  { id: 'figure-newyear-tree', kind: 'figure', name: 'Новогодняя ёлка', price: 0, level: 1, isHoliday: true },
  { id: 'figure-snowman', kind: 'figure', name: 'Снеговик', price: 0, level: 1, isHoliday: true },
  { id: 'garland-newyear', kind: 'garland', name: 'Новогодняя гирлянда', price: 0, level: 1, isHoliday: true },
];

export const findDecor = (id?: string | null) => DECOR.find((d) => d.id === id);

/** Фигурки, которые заметно выше остальных */
export const TALL_FIGURES = ['figure-lamp', 'figure-birdhouse', 'figure-newyear-tree'];

export const getDecorPlaces = (kind: DecorKind): DecorPlace[] => (kind === 'figure' ? ['left', 'right'] : [kind]);
