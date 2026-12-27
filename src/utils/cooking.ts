import { kitchen, TABLE } from '../config/equipment/kitchen';
import { getWaves } from '../config/seeds/waves';
import type { CookDial, Recipe } from '../data/recipes';
import type { KitchenStation } from '../types/equipment';
import type { PlantVariety } from '../types/plant';

/** Продукты одного вида лежат вместе. value – сколько за них дали бы без готовки */
export interface PantryStock {
  portions: number;
  quality: number;
  value: number;
}
export type Pantry = Partial<Record<PlantVariety, PantryStock>>;

export interface CookSettings {
  heat: number;
  minutes: number;
}

/** Блюдо на плите, в сушилке или на столе */
export interface CookingPot extends CookSettings {
  id: string;
  recipeId: string;
  count: number;
  startedAt: number;
  readyAt: number;
  /** Всё ниже считается в начале, поэтому перерыв в игре ничего не меняет */
  quality: number;
  /** Цена и опыт одного блюда */
  coins: number;
  exp: number;
}

export interface Dish {
  id: string;
  recipeId: string;
  quality: number;
  coins: number;
}

/** Лучшие настройки рецепта и сколько раз его готовили */
export interface CookNote extends CookSettings {
  recipeId: string;
  /** Точность в процентах */
  skill: number;
  cooked: number;
}

export const MAX_PORTIONS = 40;
export const MAX_DISHES = 60;

/** Сколько порций выходит из урожая. С клубники и трав за один сбор меньше, зато сборов три */
export const getPortions = (variety: string): number => (getWaves(variety) > 1 ? 3 : 4);

/** Сколько мест на кухне и сколько одинаковых блюд помещается на одном */
export const getStation = (station: KitchenStation, inventory: { id: string; quantity: number }[]): { name: string; places: number; size: number } | null => {
  if (station === 'table') return { name: 'Стол', places: TABLE.places, size: TABLE.dishesPerPlace };
  const owned = kitchen.filter((d) => d.station === station && inventory.some((i) => i.id === d.id && i.quantity > 0)).at(-1);
  return owned ? { name: owned.name, places: owned.cookingPlaces, size: owned.dishesPerPlace } : null;
};

/** Больше этой доли за одну неверную настройку не теряют: даже первая проба выгоднее, чем ничего */
const MAX_LOSS = 0.2;

const getLoss = (dial: CookDial | undefined, value: number): number => {
  if (!dial) return 0;
  const miss = Math.max(0, Math.abs(value - dial.best) - dial.tolerance);
  const span = 0.7 * Math.max(dial.best - dial.min, dial.max - dial.best);
  return MAX_LOSS * Math.min(1, miss / span) ** 1.2;
};

const getTimer = (recipe: Recipe): CookDial | undefined => (typeof recipe.minutes === 'number' ? undefined : recipe.minutes);

export const getStartSettings = (recipe: Recipe): CookSettings => ({
  heat: recipe.heat?.start ?? 0,
  minutes: typeof recipe.minutes === 'number' ? recipe.minutes : recipe.minutes.start,
});

const isOnDial = (dial: CookDial | undefined, value: number) => !dial || (value >= dial.min && value <= dial.max);

export const canCookWith = (recipe: Recipe, { heat, minutes }: CookSettings): boolean =>
  isOnDial(recipe.heat, heat) && (typeof recipe.minutes === 'number' ? minutes === recipe.minutes : isOnDial(recipe.minutes, minutes));

/** Точность повара: от 0,6 до 1 */
export const getSkill = (recipe: Recipe, { heat, minutes }: CookSettings): number =>
  1 - getLoss(recipe.heat, heat) - getLoss(getTimer(recipe), minutes);

/** Что поправить в следующий раз. Сначала то, что испортило блюдо сильнее */
export const getCookTips = (recipe: Recipe, { heat, minutes }: CookSettings): string[] =>
  [{ dial: recipe.heat, value: heat }, { dial: getTimer(recipe), value: minutes }]
    .map(({ dial, value }) => ({ loss: getLoss(dial, value), text: dial && (value < dial.best ? dial.low : dial.high) }))
    .filter(({ loss, text }) => loss > 0 && text)
    .sort((a, b) => b.loss - a.loss)
    .map(({ text }) => text!);

const getParts = (recipe: Recipe) => Object.entries(recipe.parts) as [PlantVariety, number][];

/** Сколько таких блюд выйдет из запасов */
export const countPossible = (recipe: Recipe, pantry: Pantry): number =>
  Math.min(...getParts(recipe).map(([variety, need]) => Math.floor((pantry[variety]?.portions ?? 0) / need)));

/** Кладёт урожай в кладовую: качество усредняется по порциям */
export const addToPantry = (pantry: Pantry, variety: PlantVariety, portions: number, quality: number, value: number): Pantry => {
  const old = pantry[variety] ?? { portions: 0, quality: 0, value: 0 };
  const total = old.portions + portions;
  return { ...pantry, [variety]: { portions: total, quality: (old.quality * old.portions + quality * portions) / total, value: old.value + value } };
};

const EXP_PER_DISH = 3;

/** Забирает продукты и считает блюда. null – продуктов не хватает */
export const prepareDish = (recipe: Recipe, pantry: Pantry, settings: CookSettings, count: number) => {
  if (countPossible(recipe, pantry) < count) return null;
  const left = { ...pantry };
  let value = 0;
  let quality = 0;
  let portions = 0;
  for (const [variety, need] of getParts(recipe)) {
    const stock = left[variety]!;
    const used = need * count;
    const share = stock.value * (used / stock.portions);
    value += share;
    quality += stock.quality * used;
    portions += used;
    if (stock.portions === used) delete left[variety];
    else left[variety] = { ...stock, portions: stock.portions - used, value: stock.value - share };
  }
  const skill = getSkill(recipe, settings);
  return {
    pantry: left,
    quality: Math.round((quality / portions) * skill),
    coins: Math.round((value / count) * recipe.share * skill),
    // Долгое блюдо учит большему
    exp: Math.max(1, Math.round((EXP_PER_DISH + Math.sqrt(settings.minutes)) * skill)),
  };
};
