export type CitrusKindId = 'lemon' | 'mandarin' | 'kumquat' | 'lime' | 'orange' | 'grapefruit';

export interface CitrusKind {
  id: CitrusKindId;
  name: string;
  /** Плод: один, два, пять */
  fruit: [string, string, string];
  about: string;
  level: number;
  price: number;
  /** Сколько часов прохлады нужно перед цветением. 0 – цветёт и без неё */
  restHours: number;
  /** Не любит прохладу: на веранде замирает */
  hatesCold?: boolean;
  /** За сколько часов плоды созревают в тепле */
  ripenHours: number;
  /** Сколько плодов тянет взрослое дерево */
  maxFruits: number;
  /** Вес обычного плода, граммы, и его цена */
  grams: number;
  coins: number;
}

/** Домашние цитрусовые. Часы настоящие, а не игровые */
export const CITRUS: CitrusKind[] = [
  {
    id: 'lemon', name: 'Лимон', fruit: ['лимон', 'лимона', 'лимонов'], level: 6, price: 6000, restHours: 0, ripenHours: 120, maxFruits: 18, grams: 120, coins: 1200,
    about: 'Самый простой для начала. Цветёт несколько раз в год и без прохладного отдыха.',
  },
  {
    id: 'mandarin', name: 'Мандарин', fruit: ['мандарин', 'мандарина', 'мандаринов'], level: 6, price: 9000, restHours: 24, ripenHours: 108, maxFruits: 24, grams: 80, coins: 1000,
    about: 'Плодов много, но цветёт он только после прохладного отдыха.',
  },
  {
    id: 'kumquat', name: 'Кумкват', fruit: ['кумкват', 'кумквата', 'кумкватов'], level: 8, price: 12_000, restHours: 18, ripenHours: 84, maxFruits: 56, grams: 15, coins: 420,
    about: 'Плоды крошечные, их едят вместе с кожурой. Зреет быстрее всех.',
  },
  {
    id: 'lime', name: 'Лайм', fruit: ['лайм', 'лайма', 'лаймов'], level: 8, price: 15_000, restHours: 0, hatesCold: true, ripenHours: 96, maxFruits: 26, grams: 65, coins: 850,
    about: 'Самый теплолюбивый. Отдых ему не нужен, а на прохладной веранде он замирает.',
  },
  {
    id: 'orange', name: 'Апельсин', fruit: ['апельсин', 'апельсина', 'апельсинов'], level: 10, price: 20_000, restHours: 24, ripenHours: 168, maxFruits: 14, grams: 180, coins: 1900,
    about: 'Зреет долго. Перед цветением ему нужна прохлада.',
  },
  {
    id: 'grapefruit', name: 'Грейпфрут', fruit: ['грейпфрут', 'грейпфрута', 'грейпфрутов'], level: 12, price: 30_000, restHours: 24, ripenHours: 192, maxFruits: 8, grams: 380, coins: 3600,
    about: 'Плодов мало, но каждый почти в полкило. Перед цветением нужна прохлада.',
  },
];

export const findCitrus = (id: string): CitrusKind => CITRUS.find((k) => k.id === id) ?? CITRUS[0];

export interface Tub {
  liters: number;
  /** До какого размера дорастёт дерево, 1 – взрослое */
  limit: number;
  price: number;
  potId: string;
}

export const TUBS: Tub[] = [
  { liters: 5, limit: 0.3, price: 0, potId: 'pot-small' },
  { liters: 10, limit: 0.52, price: 4000, potId: 'pot-medium' },
  { liters: 20, limit: 0.77, price: 12_000, potId: 'pot-large' },
  { liters: 40, limit: 1, price: 30_000, potId: 'pot-xl' },
];

export const FEED_PRICE = 300;
