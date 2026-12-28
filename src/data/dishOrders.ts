import { getNow } from '../utils/clock';
import { canGrowIn } from '../utils/neighbors';
import { getStation } from '../utils/cooking';
import type { Dish } from '../utils/cooking';
import { HOLIDAY_CUSTOMERS, isHoliday } from './holiday';
import { KITCHEN_LEVEL, RECIPES } from './recipes';

/** Заказ на готовые блюда. Платят за каждое отданное блюдо */
export interface DishOrder {
  id: string;
  customer: string;
  recipeId: string;
  count: number;
  delivered: number;
  minQuality: number;
  /** Надбавка к цене блюда: 0.4 – на 40% дороже */
  bonus: number;
  /** Опыт за весь заказ */
  exp: number;
  expiresAt: number;
}

export const MAX_DISH_ORDERS = 2;
const HOUR_MS = 3600 * 1000;
const CUSTOMERS = ['Кафе «Веранда»', 'Столовая № 5', 'Булочная «Тёплый хлеб»', 'Соседка Рита', 'Чайная «Самовар»', 'Лагерь «Поляна»'];

const pick = <T,>(list: readonly T[]): T => list[Math.floor(Math.random() * list.length)];

interface Cook {
  level: number;
  inventory: { id: string; quantity: number }[];
  boxId?: string | null;
}

/** Просят только то, что игрок уже может приготовить */
export const fillDishOrders = (orders: DishOrder[], { level, inventory, boxId }: Cook): DishOrder[] => {
  if (level < KITCHEN_LEVEL) return orders;
  const known = RECIPES.filter((r) => r.requiredLevel <= level && getStation(r.station, inventory)
    && Object.keys(r.parts).every((variety) => canGrowIn(variety, boxId)));
  const result = [...orders];
  while (result.length < MAX_DISH_ORDERS) {
    const fresh = known.filter((r) => !result.some((o) => o.recipeId === r.id));
    if (fresh.length === 0) break;
    const recipe = pick(fresh);
    const count = 1 + Math.floor(Math.random() * (recipe.station === 'dryer' ? 2 : 3));
    result.push({
      id: `dish_order_${getNow()}_${Math.random().toString(36).slice(2, 8)}`,
      customer: pick((isHoliday() ? HOLIDAY_CUSTOMERS : CUSTOMERS).filter((c) => !result.some((o) => o.customer === c))),
      recipeId: recipe.id,
      count,
      delivered: 0,
      minQuality: pick([0, 50, 60, 70]),
      // В праздник вся плата на четверть больше
      bonus: isHoliday() ? pick([0.6, 0.75, 0.9]) : pick([0.3, 0.4, 0.5]),
      exp: Math.round(8 * count * (1 + level * 0.15)),
      expiresAt: getNow() + 48 * HOUR_MS,
    });
  }
  return result;
};

/** Какое блюдо отдать: самое простое из подходящих, лучшие пригодятся для других */
export const findDishFor = (order: DishOrder, dishes: Dish[]): Dish | undefined =>
  dishes.filter((d) => d.recipeId === order.recipeId && d.quality >= order.minQuality).sort((a, b) => a.coins - b.coins)[0];
