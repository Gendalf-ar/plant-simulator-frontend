import { GOALS } from '../data/goals';
import { findDishFor } from '../data/dishOrders';
import { findRecipe, getDishImage, KITCHEN_LEVEL, RECIPES } from '../data/recipes';
import { getEquipmentImage } from '../data/imagePaths';
import { ICONS } from '../config/icons';
import { findStrain } from '../config/seeds/registry';
import type { ReadyReward } from '../hooks/useReadyRewards';
import type { useGameStore } from '../store/gameStore';
import type { PlantState } from '../types/plant';
import type { TreeCall } from './citrus';
import { countPossible, getStation } from './cooking';
import { needsAiring } from './curing';
import { blurNeed } from './exam';
import { getParkedName, getParkedRipe } from './gardens';
import { getPlantNeed } from './plantNeeds';
import type { NeedKind, PlantNeed } from './plantNeeds';
import { isFree } from './rosin';
import { getExposure, getGround, getStormIcon, isAnnounced, isStormOn, isThreat, SAFE_BELOW, STORMS } from './storm';
import { formatMinutes } from './growthTime';

type GameState = ReturnType<typeof useGameStore.getState>;

export interface Todo {
  id: string;
  image: string | undefined;
  title: string;
  text: string;
  /** Дело не терпит или награда уже ждёт */
  isReady: boolean;
  /** Куда ведёт. Если пусто, дело решается прямо в саду */
  to?: string;
  plant?: PlantState;
  need?: PlantNeed;
  /** Дело ждёт в другом саду */
  isElsewhere?: boolean;
}

/** Больше трёх дел сразу только путает */
export const MAX_TODO = 3;

export const NEED_ORDER: NeedKind[] = ['harvest', 'disease', 'pest', 'exam', 'flush', 'cold', 'water', 'feed', 'dead', 'flood'];
export const NEED_TITLES: Record<NeedKind, string> = {
  harvest: 'Соберите урожай',
  disease: 'Вылечите растение',
  pest: 'Прогоните вредителей',
  water: 'Полейте растение',
  feed: 'Подкормите растение',
  flush: 'Промойте землю',
  dead: 'Уберите погибшее растение',
  flood: 'Дайте земле просохнуть',
  exam: 'Осмотрите растение',
  cold: 'Согрейте растения',
};

const getPlantTodo = (game: GameState, plants: PlantState[]): Todo | null => {
  const found = plants
    .map((plant) => ({ plant, need: blurNeed(plant, getPlantNeed(plant), game) }))
    .filter((p): p is { plant: PlantState; need: PlantNeed } => p.need !== null)
    .sort((a, b) => NEED_ORDER.indexOf(a.need.kind) - NEED_ORDER.indexOf(b.need.kind));
  if (found.length === 0) return null;
  const { plant, need } = found[0];
  const same = found.filter((p) => p.need.kind === need.kind).length;
  const name = findStrain(plant.strainId)?.name ?? 'Растение';
  return {
    id: 'plant', image: ICONS[need.icon], title: NEED_TITLES[need.kind], isReady: true, plant, need,
    text: same > 1 ? `${name} и ещё ${same - 1}` : need.kind === 'exam' ? `${name}: ${need.label[0].toLowerCase()}${need.label.slice(1)}` : name,
  };
};

/** Эти беды сами проходят или не вредят, пока игрока в саду нет */
const HARMLESS: NeedKind[] = ['cold', 'flood'];

/** Что ждёт в другом саду */
const getParkedTodo = (game: GameState, parked: PlantState[], now: number): Todo | null => {
  if (!game.parkedGarden || parked.length === 0) return null;
  const base = { id: 'garden', isReady: true, isElsewhere: true };
  const name = getParkedName(game);
  const ripe = getParkedRipe(parked, game.parkedGarden, now).length;
  if (ripe > 0) return { ...base, image: ICONS['action.harvest'], title: `${name}: ${NEED_TITLES.harvest[0].toLowerCase()}${NEED_TITLES.harvest.slice(1)}`, text: `Созрело: ${ripe}` };
  const need = parked.map((plant) => blurNeed(plant, getPlantNeed(plant), game))
    .filter((n): n is PlantNeed => n !== null && !HARMLESS.includes(n.kind))
    .sort((a, b) => NEED_ORDER.indexOf(a.kind) - NEED_ORDER.indexOf(b.kind))[0];
  return need ? { ...base, image: ICONS[need.icon], title: `Загляните в сад «${name}»`, text: NEED_TITLES[need.kind] } : null;
};

/** Скоро непогода, а сад не готов */
const getStormTodo = ({ storm, selectedEquipment: gear }: GameState, plants: PlantState[], now: number): Todo | null => {
  if (!isAnnounced(storm, now) || !isThreat(storm.kind, getGround(gear.boxId)) || !plants.some((p) => getExposure(storm, p, gear) > SAFE_BELOW)) return null;
  return {
    id: 'storm', image: ICONS[getStormIcon(storm.kind)], title: 'Приготовьтесь к непогоде', isReady: true, to: '/?weather=1',
    text: `${STORMS[storm.kind].name} ${isStormOn(storm, now) ? 'уже идёт' : `через ${formatMinutes((storm.at - now) / 60_000)}`}`,
  };
};

const TREE_TITLES: Record<TreeCall, string> = {
  water: 'Полейте дерево', ripe: 'Соберите цитрусы', thin: 'Решите, сколько завязи оставить', cool: 'Дереву нужна прохлада', warm: 'Верните дерево в тепло',
};

/** Что полезнее всего сделать сейчас. Сначала то, что уже ждёт игрока, потом идеи, чем заняться */
export const getTodo = (game: GameState, plants: PlantState[], rewards: ReadyReward[], now: number, parked: PlantState[] = []): Todo[] => {
  const todo: (Todo | null | false)[] = [getPlantTodo(game, plants), getStormTodo(game, plants, now), getParkedTodo(game, parked, now)];

  const cooked = game.cooking.filter((c) => c.readyAt <= now);
  todo.push(cooked.length > 0 && {
    id: 'cooked', image: getDishImage(cooked[0].recipeId), title: 'Заберите блюдо', isReady: true, to: '/kitchen',
    text: `${findRecipe(cooked[0].recipeId)?.name ?? 'Блюдо'}${cooked.length > 1 ? ` и ещё ${cooked.length - 1}` : ''}`,
  });

  const waiting = game.trees.filter((t) => t.call && t.call.at <= now);
  const tree = waiting.find((t) => t.call?.what === 'ripe') ?? waiting[0];
  todo.push(!!tree?.call && {
    id: 'tree', image: `/images/citrus/fruit-${tree.kind}.webp`, title: TREE_TITLES[tree.call.what], isReady: true, to: '/trees',
    text: waiting.length > 1 ? `В зимнем саду ждут: ${waiting.length}` : 'Оно в зимнем саду',
  });

  const airing = game.batches.filter((b) => needsAiring(b, now)).length;
  todo.push(airing > 0 && {
    id: 'airing', image: getEquipmentImage('curing-jars'), title: 'Проветрите банки', text: `Ждут: ${airing}`, isReady: true, to: '/workshop',
  });

  const total = rewards.reduce((sum, r) => sum + r.count, 0);
  const only = rewards.length === 1 ? rewards[0] : null;
  todo.push(total > 0 && {
    id: 'rewards', image: ICONS['nav.rewards'], title: total > 1 ? `Заберите награды: ${total}` : 'Заберите награду', isReady: true,
    text: rewards.map((r) => r.label).join(', '),
    to: only?.page ?? `/rewards${rewards[0].tab === 'rewards' ? '' : `?tab=${rewards[0].tab}`}`,
  });

  const canCook = game.profile.level >= KITCHEN_LEVEL;
  const order = canCook && game.dishOrders.find((o) => findDishFor(o, game.dishes));
  todo.push(!!order && {
    id: 'dish-order', image: getDishImage(order.recipeId), title: 'Отдайте блюдо по заказу', isReady: true, to: '/kitchen?tab=orders',
    text: `${order.customer} платит на ${Math.round(order.bonus * 100)}% больше`,
  });

  const recipe = canCook && RECIPES.filter((r) => {
    const station = getStation(r.station, game.inventory);
    const busy = game.cooking.filter((c) => findRecipe(c.recipeId)?.station === r.station).length;
    return game.profile.level >= r.requiredLevel && !!station && busy < station.places && countPossible(r, game.pantry) > 0;
  }).sort((a, b) => b.share - a.share)[0];
  todo.push(!!recipe && {
    id: 'cook', image: getDishImage(recipe.id), title: 'Приготовьте блюдо', text: `Продуктов хватает: ${recipe.name}`, isReady: false, to: '/kitchen',
  });

  const dry = game.batches.filter((b) => b.kind !== 'frozen' && isFree(b, now)).length;
  todo.push(dry > 0 && {
    id: 'dry', image: getEquipmentImage('press-neo'), title: 'Урожай высох', text: 'Продайте его, выдержите в банке или отожмите', isReady: false, to: '/workshop',
  });

  const goal = GOALS.find((g) => game.profile.level >= g.level && !g.isDone(game));
  todo.push(!!goal && goal.to !== '/' && { id: 'goal', image: ICONS['status.quest'], title: goal.title, text: goal.text, isReady: false, to: goal.to });

  const tries = game.getGameTries();
  todo.push(tries > 0 && { id: 'games', image: '/images/seeds/seed-weed.webp', title: 'Сыграйте в мини-игру', text: `Наград на сегодня: ${tries}`, isReady: false, to: '/games' });

  return todo.filter((t): t is Todo => !!t).slice(0, MAX_TODO);
};
