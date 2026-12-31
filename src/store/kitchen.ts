import type { GardensState } from './gardens';
import type { GearSettings } from './gameStore';
import { getOrderBox } from '../utils/gardens';
import type { StoreApi } from 'zustand';
import { fillDishOrders, findDishFor } from '../data/dishOrders';
import type { DishOrder } from '../data/dishOrders';
import { getMasteryBonus } from '../data/mastery';
import { ORDER_PAUSE_MS } from '../data/orders';
import { findRecipe, isEdible } from '../data/recipes';
import type { Achievement } from '../types/game';
import type { PlantVariety } from '../types/plant';
import { getNow } from '../utils/clock';
import { addToPantry, canCookWith, getPortions, getSkill, getStation, MAX_DISHES, MAX_PORTIONS, prepareDish } from '../utils/cooking';
import type { CookingPot, CookNote, CookSettings, Dish, Pantry } from '../utils/cooking';
import { updateRosinAchievements } from '../utils/rosinAchievements';
import type { EventState } from './events';
import type { MasteryState } from './mastery';
import type { ProcessingState } from './processing';

export type PantryChoice = 'sell' | 'keep';

/** Кухня: кладовая, готовка, блюда и заказы на них. Часть игрового хранилища */
export interface KitchenState {
  pantry: Pantry;
  /** Что делать с урожаем, если игрок попросил больше не спрашивать */
  pantryChoice: Partial<Record<PlantVariety, PantryChoice>>;
  cooking: CookingPot[];
  dishes: Dish[];
  cookNotes: CookNote[];
  dishOrders: DishOrder[];
  nextDishOrdersAt: number;
  setPantryChoice: (variety: PlantVariety, choice: PantryChoice | null) => void;
  /** Почему урожай нельзя убрать в кладовую. null – можно */
  getPantryProblem: (variety: PlantVariety) => string | null;
  storeHarvest: (variety: PlantVariety, quality: number, value: number) => boolean;
  /** Продаёт все продукты одного вида */
  sellPantry: (variety: PlantVariety) => number;
  startCooking: (recipeId: string, settings: CookSettings, count: number) => boolean;
  /** Снимает готовое блюдо с плиты. Возвращает его и номера блюд в кладовой */
  takeCooked: (id: string) => { pot: CookingPot; ids: string[]; isBest: boolean } | null;
  /** Продаёт блюда по номерам */
  sellDishes: (ids: string[]) => number;
  refreshDishOrders: () => void;
  /** Отдаёт одно блюдо по заказу */
  giveDish: (orderId: string) => { coins: number; exp: number; isDone: boolean } | null;
  declineDishOrder: (orderId: string) => void;
}

interface Owner extends KitchenState, Pick<GardensState, 'parkedGarden'>, Pick<MasteryState, 'mastery'>, Pick<EventState, 'trackEvent'>, Pick<ProcessingState, 'rosinStats' | 'pressNotes'> {
  selectedEquipment: GearSettings;
  profile: { level: number };
  inventory: { id: string; quantity: number }[];
  achievements: Achievement[];
  addCoins: (amount: number) => void;
  addExperience: (amount: number) => void;
}

const createId = (kind: string) => `${kind}_${getNow()}_${Math.random().toString(36).slice(2, 8)}`;

export const createKitchen = <T extends Owner>(setState: StoreApi<T>['setState'], get: () => T): KitchenState => {
  const set = (change: Partial<Owner>) => setState(change as Partial<T>);

  return {
    pantry: {},
    pantryChoice: {},
    cooking: [],
    dishes: [],
    cookNotes: [],
    dishOrders: [],
    nextDishOrdersAt: 0,

    setPantryChoice: (variety, choice) => {
      const next = { ...get().pantryChoice };
      if (choice) next[variety] = choice;
      else delete next[variety];
      set({ pantryChoice: next });
    },

    getPantryProblem: (variety) => {
      if (!isEdible(variety)) return 'Из этого урожая ничего не готовят';
      return (get().pantry[variety]?.portions ?? 0) + getPortions(variety) > MAX_PORTIONS ? 'В кладовой нет места: приготовьте что-нибудь или продайте продукты' : null;
    },

    storeHarvest: (variety, quality, value) => {
      if (get().getPantryProblem(variety)) return false;
      set({ pantry: addToPantry(get().pantry, variety, getPortions(variety), quality, value) });
      return true;
    },

    sellPantry: (variety) => {
      const { [variety]: stock, ...rest } = get().pantry;
      if (!stock) return 0;
      const coins = Math.round(stock.value);
      set({ pantry: rest as Pantry });
      get().addCoins(coins);
      return coins;
    },

    startCooking: (recipeId, settings, count) => {
      const { pantry, cooking, inventory, profile } = get();
      const recipe = findRecipe(recipeId);
      if (!recipe || recipe.requiredLevel > profile.level || !canCookWith(recipe, settings)) return false;
      const station = getStation(recipe.station, inventory);
      const busy = cooking.filter((c) => findRecipe(c.recipeId)?.station === recipe.station).length;
      if (!station || busy >= station.places || !Number.isInteger(count) || count < 1 || count > station.size) return false;
      const made = prepareDish(recipe, pantry, settings, count);
      if (!made) return false;
      const now = getNow();
      const { pantry: left, ...result } = made;
      set({
        pantry: left,
        cooking: [...cooking, { id: createId('pot'), recipeId, count, heat: settings.heat, minutes: settings.minutes, startedAt: now, readyAt: now + settings.minutes * 60_000, ...result }],
      });
      return true;
    },

    takeCooked: (id) => {
      const { cooking, dishes, cookNotes } = get();
      const pot = cooking.find((c) => c.id === id);
      const recipe = pot && findRecipe(pot.recipeId);
      if (!pot || !recipe || pot.readyAt > getNow() || dishes.length + pot.count > MAX_DISHES) return null;
      const made: Dish[] = Array.from({ length: pot.count }, () => ({ id: createId('dish'), recipeId: pot.recipeId, quality: pot.quality, coins: pot.coins }));
      const old = cookNotes.find((n) => n.recipeId === pot.recipeId);
      const skill = Math.round(getSkill(recipe, pot) * 100);
      const isBest = !old || skill > old.skill;
      const note: CookNote = {
        ...(isBest ? { recipeId: pot.recipeId, heat: pot.heat, minutes: pot.minutes, skill } : old),
        cooked: (old?.cooked ?? 0) + pot.count,
      };
      const notes = [...cookNotes.filter((n) => n !== old), note];
      set({
        cooking: cooking.filter((c) => c !== pot),
        dishes: [...dishes, ...made],
        cookNotes: notes,
        achievements: updateRosinAchievements(get().achievements, { ...get(), cookNotes: notes }),
      });
      get().addExperience(pot.exp * pot.count);
      for (let i = 0; i < pot.count; i++) get().trackEvent({ kind: 'cook' });
      return { pot, ids: made.map((d) => d.id), isBest };
    },

    sellDishes: (ids) => {
      const { dishes } = get();
      const sold = dishes.filter((d) => ids.includes(d.id));
      const coins = sold.reduce((sum, d) => sum + d.coins, 0);
      if (sold.length === 0) return 0;
      set({ dishes: dishes.filter((d) => !sold.includes(d)) });
      get().addCoins(coins);
      return coins;
    },

    refreshDishOrders: () => {
      const { dishOrders, nextDishOrdersAt, profile, inventory } = get();
      const now = getNow();
      const active = dishOrders.filter((o) => o.expiresAt > now);
      const next = now >= nextDishOrdersAt ? fillDishOrders(active, { level: profile.level, inventory, boxId: getOrderBox(get()) }) : active;
      if (next.length !== dishOrders.length || active.length < dishOrders.length) set({ dishOrders: next });
    },

    giveDish: (orderId) => {
      const { dishOrders, dishes, mastery } = get();
      const order = dishOrders.find((o) => o.id === orderId);
      const dish = order && order.expiresAt > getNow() ? findDishFor(order, dishes) : undefined;
      if (!order || !dish) return null;
      const updated = { ...order, delivered: order.delivered + 1 };
      const isDone = updated.delivered >= order.count;
      const coins = Math.round(dish.coins * (1 + order.bonus) * getMasteryBonus(mastery, 'trade'));
      const exp = isDone ? order.exp : 0;
      set({
        dishes: dishes.filter((d) => d !== dish),
        dishOrders: dishOrders.flatMap((o) => (o !== order ? [o] : isDone ? [] : [updated])),
        ...(isDone && { nextDishOrdersAt: getNow() + ORDER_PAUSE_MS }),
      });
      get().addCoins(coins);
      if (isDone) {
        get().addExperience(exp);
        get().trackEvent({ kind: 'order' });
      }
      return { coins, exp, isDone };
    },

    declineDishOrder: (orderId) =>
      set({ dishOrders: get().dishOrders.filter((o) => o.id !== orderId), nextDishOrdersAt: getNow() + ORDER_PAUSE_MS }),
  };
};
