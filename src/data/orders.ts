import { getNow } from '../utils/clock';
import { HOLIDAY_CUSTOMERS, HOLIDAY_ORDER_BONUS, isHoliday } from './holiday';
import { SEED_STRAINS } from './seedData';
import { VARIETY_NAMES } from './seasons';
import type { SeedStrain } from '../config/seeds/types';
import { PlantVariety } from '../types/plant';
import { canGrowIn } from '../utils/neighbors';
import { getHarvestReward } from '../utils/harvestReward';

export const MAX_ORDERS = 3;
/** Через сколько после выполнения или отказа приходят новые заказы */
export const ORDER_PAUSE_MS = 10 * 60 * 1000;

const HOUR_MS = 3600 * 1000;
// Плата за заказ идёт сверх обычной цены урожая
const ORDER_SHARE = 0.5;
const CUSTOMERS = ['Кафе «Базилик»', 'Бабушка Зина', 'Ресторан «Терраса»', 'Сосед Павел', 'Лавка «Урожай»', 'Повар Марат', 'Оранжерея «Лист»', 'Садовод Инна'];

export interface CustomerOrder {
  id: string;
  customer: string;
  /** Конкретный сорт или null, если подойдёт любой сорт этого вида */
  strainId: string | null;
  variety: PlantVariety;
  count: number;
  delivered: number;
  minQuality: number;
  coins: number;
  exp: number;
  expiresAt: number;
  /** Новогодний заказ: платят больше обычного */
  isFestive?: boolean;
}

const pick = <T,>(list: readonly T[]): T => list[Math.floor(Math.random() * list.length)];

/** Покупатели заказывают всё, кроме канны */
const ORDER_STRAINS = SEED_STRAINS.filter((s) => s.category !== PlantVariety.WEED);

/** Скороспелые сорта дешёвые, поэтому на них приходят отдельные заказы */
const isQuick = (strain: SeedStrain) => strain.growth === 20;

export const isOrderDone = (order: CustomerOrder): boolean => order.delivered >= order.count;

export const getOrderTitle = (order: CustomerOrder): string => {
  if (order.strainId) return SEED_STRAINS.find((s) => s.id === order.strainId)?.name ?? 'Урожай';
  const name = VARIETY_NAMES[order.variety];
  const quick = SEED_STRAINS.find((s) => s.category === order.variety && isQuick(s));
  const any = { weed: 'Любая', strawberry: 'Любая', mint: 'Любая', basil: 'Любой' }[order.variety as string] ?? 'Любые';
  return `${any} ${name}${quick ? `, кроме сорта «${quick.name}»` : ''}`;
};

const createOrder = (level: number, quick: boolean, existing: CustomerOrder[], boxId: string | null): CustomerOrder => {
  // То, что в этом саду не растёт, не просят
  const strains = ORDER_STRAINS.filter((s) => s.requiredLevel <= level && isQuick(s) === quick && canGrowIn(s.category, boxId));
  // Не повторяем вид, на который уже есть заказ
  const fresh = strains.filter((s) => !existing.some((o) => o.variety === s.category && (o.strainId !== null) === quick));
  const strain = pick(fresh.length > 0 ? fresh : strains);
  const anyStrain = !quick && Math.random() < 0.6;
  // Заказ на любой сорт оплачивается по самому дешёвому: его можно выполнить им
  const priced = anyStrain
    ? strains.filter((s) => s.category === strain.category).reduce((a, b) => (b.price < a.price ? b : a))
    : strain;
  const count = quick ? 2 + Math.floor(Math.random() * 2) : anyStrain ? 1 + Math.floor(Math.random() * 2) : 1;
  const minQuality = quick ? pick([0, 0, 60]) : pick([0, 60, 70]);
  const reward = getHarvestReward(priced, 75, 1);
  const isFestive = isHoliday();
  const share = ORDER_SHARE * count * (1 + minQuality / 200) * (isFestive ? HOLIDAY_ORDER_BONUS : 1);
  const customers = (isFestive ? HOLIDAY_CUSTOMERS : CUSTOMERS).filter((c) => !existing.some((o) => o.customer === c));
  return {
    id: `order_${getNow()}_${Math.random().toString(36).slice(2, 8)}`,
    customer: pick(customers),
    strainId: anyStrain ? null : strain.id,
    variety: strain.category,
    count,
    delivered: 0,
    minQuality,
    coins: Math.round((reward.coins * share) / 5) * 5,
    exp: Math.max(1, Math.round(reward.exp * share)),
    expiresAt: getNow() + (quick ? 24 : 48) * HOUR_MS,
    ...(isFestive && { isFestive }),
  };
};

/** Дополняет список до трёх заказов. Один из них всегда можно выполнить быстро */
export const fillOrders = (orders: CustomerOrder[], level: number, boxId: string | null = null): CustomerOrder[] => {
  const result = [...orders];
  const quickIds = SEED_STRAINS.filter(isQuick).map((s) => s.id);
  while (result.length < MAX_ORDERS) {
    const hasQuick = result.some((o) => o.strainId !== null && quickIds.includes(o.strainId));
    result.push(createOrder(level, !hasQuick, result, boxId));
  }
  return result;
};

/** Заказ, в который пойдёт урожай: сначала на этот сорт, потом на любой */
export const findOrderFor = (orders: CustomerOrder[], strain: SeedStrain, quality: number): CustomerOrder | undefined => {
  const open = orders.filter((o) => !isOrderDone(o) && quality >= o.minQuality && o.expiresAt > getNow());
  return open.find((o) => o.strainId === strain.id)
    ?? open.find((o) => o.strainId === null && o.variety === strain.category && !isQuick(strain));
};
