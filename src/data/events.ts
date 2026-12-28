import { getNow } from '../utils/clock';
import { SEED_STRAINS } from '../config/seeds';
import type { SeedStrain } from '../config/seeds/types';
import { PlantVariety } from '../types/plant';
import { isOutdoorOnly } from '../utils/neighbors';

/** Что сделал игрок. Из этого складываются задания недели */
export type EventAction =
  | { kind: 'harvest'; variety: PlantVariety; strainId: string; quality: number; isKept: boolean; isStored: boolean }
  | { kind: 'water' | 'feed' | 'order' | 'press' | 'pollen' | 'pollinate' | 'cook' };

export interface EventTask {
  id: string;
  title: string;
  target: number;
  /** Подходит ли действие. Разные сорта считает поле isDistinct */
  fits: (action: EventAction) => boolean;
  /** Считать каждый сорт один раз */
  isDistinct?: boolean;
}

export interface WeekEvent {
  id: string;
  name: string;
  about: string;
  /** Чьи семена дарят. Без вида – лучшие по уровню игрока */
  variety?: PlantVariety;
  tasks: EventTask[];
  /** Украшение за неделю. В магазине украшений его не купить */
  prize: string;
}

/** Сколько заданий нужно для главного приза. Одно можно пропустить */
export const TASKS_FOR_PRIZE = 3;
const GOOD_QUALITY = 75;

const { TOMATO, WEED, PEPPER, CUCUMBER, CACTUS, STRAWBERRY, BASIL, MINT } = PlantVariety;

const harvest = (title: string, target: number, ...varieties: PlantVariety[]): EventTask => ({
  id: 'harvest', title, target, fits: (a) => a.kind === 'harvest' && (varieties.length === 0 || varieties.includes(a.variety)),
});
const quality = (target: number, ...varieties: PlantVariety[]): EventTask => ({
  id: 'quality', title: `Урожаи с качеством от ${GOOD_QUALITY}%`, target,
  fits: (a) => a.kind === 'harvest' && varieties.includes(a.variety) && a.quality >= GOOD_QUALITY,
});
const strains = (...varieties: PlantVariety[]): EventTask => ({
  id: 'strains', title: 'Соберите разные сорта', target: 2, isDistinct: true, fits: (a) => a.kind === 'harvest' && varieties.includes(a.variety),
});
const simple = (kind: Exclude<EventAction['kind'], 'harvest'>, title: string, target: number): EventTask => ({
  id: kind, title, target, fits: (a) => a.kind === kind,
});
const water = (target: number) => simple('water', 'Полейте растения сами', target);
const feed = (target: number) => simple('feed', 'Подкормите растения', target);
const orders = (target: number) => simple('order', 'Выполните заказы', target);

/** Темы идут по кругу. Новую тему ставим после текущей недели: место темы в списке – это её неделя */
export const WEEK_EVENTS: WeekEvent[] = [
  {
    id: 'big-harvest', name: 'Большой сбор', about: 'Подойдёт любой урожай: овощи, канна и кактусы.', prize: 'figure-basket',
    tasks: [harvest('Соберите урожай', 10), orders(3), water(25), feed(12)],
  },
  {
    id: 'tomato', name: 'Неделя томатов', about: 'Время красных, жёлтых и чёрных томатов.', variety: TOMATO, prize: 'figure-tomato',
    tasks: [harvest('Соберите томаты', 8, TOMATO), quality(4, TOMATO), strains(TOMATO), water(25)],
  },
  {
    id: 'kitchen', name: 'Неделя кухни', about: 'Откладывайте урожай в кладовую и готовьте. Кухня открывается на 3 уровне.', variety: TOMATO, prize: 'figure-samovar',
    tasks: [
      { id: 'stored', title: 'Отложите урожай в кладовую', target: 4, fits: (a) => a.kind === 'harvest' && a.isStored },
      simple('cook', 'Приготовьте блюда', 4),
      orders(2),
      water(20),
    ],
  },
  {
    id: 'weed', name: 'Неделя канны', about: 'Подойдут все сорта, и ваши собственные тоже.', variety: WEED, prize: 'figure-leaf',
    tasks: [harvest('Соберите канну', 6, WEED), quality(3, WEED), strains(WEED), feed(10)],
  },
  {
    id: 'strawberry', name: 'Клубничная неделя', about: 'Один куст даёт ягоды несколько раз. Клубника открывается на 4 уровне.', variety: STRAWBERRY, prize: 'figure-strawberry',
    tasks: [harvest('Соберите клубнику', 5, STRAWBERRY), quality(3, STRAWBERRY), water(25), feed(12)],
  },
  {
    id: 'pepper', name: 'Острая неделя', about: 'Перцы любят тепло и терпеливых садоводов.', variety: PEPPER, prize: 'garland-peppers',
    tasks: [harvest('Соберите перцы', 6, PEPPER), quality(3, PEPPER), strains(PEPPER), water(25)],
  },
  {
    id: 'herbs', name: 'Неделя трав', about: 'Базилик и мята созревают быстро. Базилик открывается на 2 уровне, мята на 3.', variety: BASIL, prize: 'figure-herbs',
    tasks: [harvest('Соберите базилик и мяту', 8, BASIL, MINT), quality(4, BASIL, MINT), strains(BASIL, MINT), water(20)],
  },
  {
    id: 'rosin', name: 'Неделя розина', about: 'Сушите канну и отжимайте розин в мастерской.', variety: WEED, prize: 'figure-rosin',
    tasks: [
      harvest('Соберите канну', 5, WEED),
      { id: 'kept', title: 'Отправьте урожай в мастерскую', target: 3, fits: (a) => a.kind === 'harvest' && a.isKept },
      simple('press', 'Отожмите розин', 3),
      feed(10),
    ],
  },
  {
    id: 'cucumber', name: 'Огуречная неделя', about: 'Огурцы растут быстро, а пить хотят ещё быстрее.', variety: CUCUMBER, prize: 'figure-barrel',
    tasks: [harvest('Соберите огурцы', 8, CUCUMBER), quality(4, CUCUMBER), strains(CUCUMBER), water(30)],
  },
  {
    id: 'breeding', name: 'Неделя селекции', about: 'Опыляйте цветущие растения и выводите свои сорта. Скрещивание открывается на 3 уровне.', prize: 'figure-hive',
    tasks: [simple('pollen', 'Соберите пыльцу', 2), simple('pollinate', 'Опылите растения', 2), harvest('Соберите урожай', 8), water(20)],
  },
  {
    id: 'cactus', name: 'Неделя кактусов', about: 'Кактусы растут долго, зато почти не требуют ухода.', variety: CACTUS, prize: 'figure-cactus',
    tasks: [harvest('Соберите кактусы', 4, CACTUS), quality(2, CACTUS), strains(CACTUS), orders(2)],
  },
];

const DAY_MS = 24 * 3600 * 1000;
/** Дней между 1 января 1970 года, это четверг, и понедельником той же недели */
const MONDAY_SHIFT = 3;
/** С этой недели начался круг тем */
const FIRST_WEEK = 2973;

const getLocalDays = (now: Date) => Math.floor((now.getTime() - now.getTimezoneOffset() * 60_000) / DAY_MS);

/** Номер недели. Меняется в полночь понедельника по часам игрока */
export const getWeek = (now = new Date(getNow())): number => Math.floor((getLocalDays(now) + MONDAY_SHIFT) / 7);

/** Сколько дней ещё идёт неделя, считая сегодняшний */
export const getDaysLeft = (now = new Date(getNow())): number => 7 - ((getLocalDays(now) + MONDAY_SHIFT) % 7);

export const getWeekEvent = (week: number): WeekEvent => {
  const { length } = WEEK_EVENTS;
  return WEEK_EVENTS[(((week - FIRST_WEEK) % length) + length) % length];
};

/** Семя в подарок: лучший сорт темы, можно чуть раньше его уровня */
const EARLY_LEVELS = 2;
export const getEventSeed = ({ variety }: WeekEvent, level: number): SeedStrain => {
  const allowed = SEED_STRAINS.filter((s) => (variety ? s.category === variety && s.requiredLevel <= level + EARLY_LEVELS : s.requiredLevel <= level && !isOutdoorOnly(s.category)));
  // Новичку, которому эта культура ещё не открыта, достаётся самый ранний сорт
  if (allowed.length === 0) return SEED_STRAINS.filter((s) => s.category === variety).reduce((a, b) => (b.requiredLevel < a.requiredLevel ? b : a));
  return allowed.reduce((a, b) => (b.price > a.price ? b : a));
};

export const getTaskReward = (level: number) => ({ coins: 100 + 60 * level, exp: 15 + 20 * level });
/** Семена вместе с украшением */
export const PRIZE_SEEDS = 3;
/** Если украшение уже есть, вместо него монеты */
export const getRepeatCoins = (level: number) => 5 * getTaskReward(level).coins;
