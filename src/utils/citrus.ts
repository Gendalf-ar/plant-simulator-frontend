import { findCitrus, TUBS } from '../data/citrus';
import type { CitrusKindId } from '../data/citrus';

/** Что сейчас происходит с деревом: листва, бутоны, цветы, завязь, плоды, урожай */
export type CitrusPhase = 'leaf' | 'bud' | 'bloom' | 'set' | 'fruit' | 'ripe';
export type CitrusPlace = 'warm' | 'cool';
/** Сколько завязи оставить: всю, поровну силам дерева или немного ради крупных плодов */
export type Thinning = 'all' | 'half' | 'few';

export type TreeEventKind = 'planted' | 'repot' | 'prune' | 'bloom' | 'harvest';

export interface TreeEvent {
  at: number;
  kind: TreeEventKind;
  /** Литры горшка, порядок ветвей или число плодов */
  n?: number;
  grams?: number;
}

/** Домашнее цитрусовое дерево. Живёт по настоящим часам и не погибает */
export interface CitrusTree {
  id: string;
  kind: CitrusKindId;
  /** Когда состояние считали в последний раз */
  at: number;
  plantedAt: number;
  place: CitrusPlace;
  tub: number;
  /** 0–1, взрослое дерево – 1 */
  size: number;
  /** Порядок ветвления: плодоносит с третьего */
  order: number;
  /** Сколько наросло новых побегов с прошлой обрезки, 0–1 */
  shoots: number;
  water: number;
  food: number;
  /** Насколько корни устали от лишней воды, 0–100 */
  stress: number;
  /** Сколько часов дерево ещё привыкает к новому горшку или обрезке */
  adapt: number;
  phase: CitrusPhase;
  /** Сколько часов прожито в этой фазе */
  hours: number;
  /** Накопленный прохладный отдых, часы */
  rest: number;
  fruits: number;
  thinning: Thinning | null;
  /** Сумма условий за время налива и её часы: от них зависит вес плодов */
  care: number;
  careHours: number;
  /** Сколько раз игрок что-то делал с деревом: по этому числу видно, что прогресс изменился */
  acts: number;
  harvests: number;
  totalFruits: number;
  log: TreeEvent[];
  /** Когда дереву понадобится игрок и зачем. По нему сад напоминает о дереве, не считая всю его жизнь */
  call?: { at: number; what: TreeCall };
}

export type TreeCall = 'water' | 'ripe' | 'thin' | 'cool' | 'warm';

export const HOUR = 3_600_000;
export const FRUIT_ORDER = 3;
export const MAX_ORDER = 6;
/** Меньше этого дерево ещё не цветёт */
export const FRUIT_SIZE = 0.15;
export const WATER_LOW = 25;
/** Выше этого земля ещё мокрая, и новая вода вредит корням */
export const WATER_WET = 60;
export const FOOD_FULL = 60;
export const LOG_LIMIT = 40;
/** Часы в тепле на каждую фазу. Плоды зреют по-своему */
const PHASE_HOURS = { leaf: 30, bud: 18, bloom: 36, set: 18 } as const;
const NEXT: Record<CitrusPhase, CitrusPhase> = { leaf: 'bud', bud: 'bloom', bloom: 'set', set: 'fruit', fruit: 'ripe', ripe: 'leaf' };
/** Сколько часов без перерыва считаем за один раз: за полгода дерево всё равно выпьет всю воду */
const MAX_STEPS = 24 * 180;

const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));
const finite = (v: number, fallback: number) => (Number.isFinite(v) ? v : fallback);

export const createTree = (kind: CitrusKindId, id: string, now: number): CitrusTree => ({
  id, kind, at: now, plantedAt: now, place: 'warm', tub: 0, size: 0.13, order: 2, shoots: 0.5, water: 70, food: 70, stress: 0, adapt: 0,
  phase: 'leaf', hours: 0, rest: 0, fruits: 0, thinning: null, care: 0, careHours: 0, acts: 0, harvests: 0, totalFruits: 0, log: [{ at: now, kind: 'planted', n: TUBS[0].liters }],
});

/** Как дереву живётся: от 0,05 в сухой земле до 1 */
export const getVigour = (t: CitrusTree): number => {
  const water = t.water >= WATER_LOW ? 1 : Math.max(0.05, t.water / WATER_LOW);
  const food = t.food >= 20 ? 1 : 0.5 + t.food / 40;
  return water * food * (1 - t.stress / 140) * (t.adapt > 0 ? 0.5 : 1);
};

/** Сколько плодов дерево вытянет без ущерба для размера */
export const getCapacity = (t: CitrusTree): number => {
  const order = [0, 0, 0, 0.55, 0.72, 0.87, 1][clamp(t.order, 0, MAX_ORDER)];
  return Math.max(2, Math.round(findCitrus(t.kind).maxFruits * t.size ** 1.1 * order));
};

export const countLeft = (t: CitrusTree, thinning: Thinning): number =>
  Math.max(1, Math.round(getCapacity(t) * (thinning === 'all' ? 1.4 : thinning === 'half' ? 1 : 0.6)));

/** Во сколько раз плоды крупнее обычных */
export const getFruitScale = (t: CitrusTree): number => {
  const care = t.careHours > 0 ? t.care / t.careHours : 1;
  return clamp((getCapacity(t) / Math.max(1, t.fruits)) ** 0.7, 0.6, 1.4) * (0.7 + 0.3 * care);
};

export const getFruitPrice = (t: CitrusTree): number => {
  const scale = getFruitScale(t);
  return Math.round(findCitrus(t.kind).coins * scale * (scale < 0.85 ? 0.9 : scale > 1.15 ? 1.15 : 1));
};

/** Сколько часов фаза длится в тепле при хорошем уходе */
export const getPhaseHours = (t: CitrusTree): number => {
  if (t.phase === 'ripe') return Infinity;
  if (t.phase === 'fruit') return findCitrus(t.kind).ripenHours * (t.thinning === 'few' ? 0.85 : 1);
  // После тяжёлого урожая дерево отдыхает дольше
  return PHASE_HOURS[t.phase] + (t.phase === 'leaf' && t.thinning === 'all' ? 36 : 0);
};

export const canBloom = (t: CitrusTree): boolean => t.order >= FRUIT_ORDER && t.size >= FRUIT_SIZE;
export const needsRest = (t: CitrusTree): boolean => t.phase === 'leaf' && canBloom(t) && t.rest < findCitrus(t.kind).restHours;
/** Отдохнуло и ждёт тепла, чтобы зацвести */
export const needsWarmth = (t: CitrusTree): boolean => t.phase === 'leaf' && canBloom(t) && t.place === 'cool' && !needsRest(t);

/** С какой скоростью идёт нынешняя фаза */
export const getPhaseSpeed = (t: CitrusTree): number => {
  if (t.phase === 'ripe' || (t.phase === 'leaf' && (!canBloom(t) || needsRest(t) || t.place === 'cool'))) return 0;
  const cool = findCitrus(t.kind).hatesCold ? 0.1 : 0.4;
  return getVigour(t) * (t.place === 'cool' ? cool : 1);
};

/** Сколько воды уходит за час: большому дереву в тесном горшке нужно больше */
export const getDrying = (t: CitrusTree): number =>
  (t.place === 'warm' ? 1.35 : 0.55) * (0.65 + 0.5 * Math.min(1, t.size / TUBS[t.tub].limit)) * (t.phase === 'fruit' || t.phase === 'bloom' ? 1.1 : 1);

const withEvent = (log: TreeEvent[], event: TreeEvent): TreeEvent[] => {
  const next = [...log, event];
  // Посадка остаётся в истории навсегда, выпадают старые записи после неё
  return next.length > LOG_LIMIT ? [next[0], ...next.slice(next.length - LOG_LIMIT + 1)] : next;
};

/** Один шаг жизни дерева, не длиннее часа */
const step = (t: CitrusTree, h: number): CitrusTree => {
  const kind = findCitrus(t.kind);
  const vigour = getVigour(t);
  const speed = getPhaseSpeed(t);
  const isCool = t.place === 'cool';
  const warmth = isCool ? (kind.hatesCold ? 0.05 : 0.25) : 1;
  const limit = TUBS[t.tub].limit;
  const load = t.phase === 'fruit' ? 0.7 : 1;
  const n: CitrusTree = {
    ...t,
    water: Math.max(0, t.water - getDrying(t) * h),
    food: Math.max(0, t.food - (isCool ? 0.2 : 0.55) * h * (t.water > 5 ? 1 : 0.2)),
    stress: Math.max(0, t.stress - (t.water < WATER_WET ? 0.9 : 0.2) * h),
    adapt: Math.max(0, t.adapt - h),
    size: t.size >= limit ? t.size : Math.min(limit, t.size + (vigour * warmth * load * h) / 1250),
    shoots: Math.min(1, t.shoots + (vigour * warmth * h) / 84),
    hours: t.hours + speed * h,
    at: t.at + h * HOUR,
  };
  if (isCool && t.phase === 'leaf' && canBloom(t)) n.rest = Math.min(kind.restHours, t.rest + h);
  if (t.phase === 'fruit') {
    n.care = t.care + vigour * h;
    n.careHours = t.careHours + h;
  }
  if (n.hours < getPhaseHours(t)) return n;
  n.phase = NEXT[t.phase];
  n.hours = 0;
  if (n.phase === 'bud') Object.assign(n, { rest: 0, thinning: null });
  if (n.phase === 'bloom' && !t.log.some((e) => e.kind === 'bloom')) n.log = withEvent(t.log, { at: n.at, kind: 'bloom' });
  // Завязи больше, чем дерево вытянет. Если её не проредить, останется почти вся
  if (n.phase === 'set') n.fruits = countLeft(n, 'all');
  if (n.phase === 'fruit') Object.assign(n, { thinning: t.thinning ?? 'all', care: 0, careHours: 0 });
  return n;
};

/** Чинит сохранение: чужие или битые числа не должны ломать страницу */
const repair = (t: CitrusTree, now: number): CitrusTree => ({
  ...t,
  at: Math.min(now, finite(t.at, now)),
  tub: clamp(Math.round(finite(t.tub, 0)), 0, TUBS.length - 1),
  order: clamp(Math.round(finite(t.order, 2)), 1, MAX_ORDER),
  size: clamp(finite(t.size, 0.13), 0.05, 1),
  water: clamp(finite(t.water, 50), 0, 100),
  food: clamp(finite(t.food, 50), 0, 100),
});

/** Дерево на этот момент. Часы назад ничего не отнимают */
export const advance = (tree: CitrusTree, now: number): CitrusTree => {
  let t = repair(tree, now);
  for (let i = 0; i < MAX_STEPS && now - t.at >= HOUR; i++) t = step(t, 1);
  const rest = (now - t.at) / HOUR;
  return rest >= 1 ? { ...t, at: now } : rest > 0 ? step(t, rest) : t;
};

/** Чего дерево ждёт от игрока прямо сейчас */
export const getCall = (t: CitrusTree): TreeCall | null => {
  if (t.water < WATER_LOW) return 'water';
  if (t.phase === 'ripe') return 'ripe';
  if (t.phase === 'set' && !t.thinning) return 'thin';
  if (needsWarmth(t)) return 'warm';
  if (needsRest(t) && t.place === 'warm') return 'cool';
  return null;
};

/** Когда дерево позовёт игрока. Смотрим на месяц вперёд */
export const findCall = (tree: CitrusTree): CitrusTree['call'] => {
  let t = tree;
  for (let i = 0; i < 24 * 30; i++) {
    const what = getCall(t);
    if (what) return { at: t.at, what };
    t = step(t, 1);
  }
  return undefined;
};

/** Сколько часов осталось до конца фазы при нынешнем уходе. null – она стоит */
export const getHoursLeft = (t: CitrusTree): number | null => {
  const speed = getPhaseSpeed(t);
  return speed < 0.02 ? null : (getPhaseHours(t) - t.hours) / speed;
};

// ---------- Уход ----------

/** Почему пока нельзя. null – можно */
export const getRepotProblem = (t: CitrusTree): string | null => {
  const next = TUBS[t.tub + 1];
  if (!next) return 'Это самая большая кадка, дереву в ней хватит места.';
  if (t.size < TUBS[t.tub].limit * 0.85) return 'Корни ещё не заняли весь горшок. В слишком большом земля закиснет.';
  if (t.phase === 'bud' || t.phase === 'bloom' || t.phase === 'set') return 'Сейчас дерево сбросит цветы. Пересадите, когда завяжутся плоды или после урожая.';
  return null;
};

export const getPruneProblem = (t: CitrusTree): string | null => {
  if (t.order >= MAX_ORDER) return 'Крона уже густая, обрезать больше нечего.';
  if (t.phase === 'bud' || t.phase === 'bloom' || t.phase === 'set') return 'На концах веток цветы. Подождите, пока завяжутся плоды.';
  if (t.shoots < 1) return 'Новые побеги ещё не отросли.';
  return null;
};

export const water = (t: CitrusTree): CitrusTree => ({ ...t, water: 100, stress: t.water > WATER_WET ? Math.min(100, t.stress + 25) : t.stress });
export const feed = (t: CitrusTree): CitrusTree => ({ ...t, food: 100 });
export const move = (t: CitrusTree, place: CitrusPlace): CitrusTree => ({ ...t, place });
export const thin = (t: CitrusTree, thinning: Thinning): CitrusTree =>
  (t.phase === 'set' ? { ...t, thinning, fruits: countLeft(t, thinning) } : t);

export const repot = (t: CitrusTree): CitrusTree => (getRepotProblem(t) ? t : {
  ...t, tub: t.tub + 1, adapt: 24, water: 80, food: Math.max(t.food, 80), stress: 0, log: withEvent(t.log, { at: t.at, kind: 'repot', n: TUBS[t.tub + 1].liters }),
});

export const prune = (t: CitrusTree): CitrusTree => (getPruneProblem(t) ? t : {
  ...t, order: t.order + 1, shoots: 0, adapt: 12, size: Math.max(0.1, t.size * 0.96), log: withEvent(t.log, { at: t.at, kind: 'prune', n: t.order + 1 }),
});

export interface Crop {
  fruits: number;
  grams: number;
  coins: number;
  exp: number;
}

export const getCrop = (t: CitrusTree): Crop => {
  const coins = getFruitPrice(t) * t.fruits;
  return { fruits: t.fruits, grams: Math.round(findCitrus(t.kind).grams * getFruitScale(t) * t.fruits), coins, exp: Math.max(5, Math.round(coins / 30)) };
};

export const harvest = (t: CitrusTree): CitrusTree => {
  if (t.phase !== 'ripe') return t;
  const { fruits, grams } = getCrop(t);
  return { ...t, phase: 'leaf', hours: 0, fruits: 0, harvests: t.harvests + 1, totalFruits: t.totalFruits + fruits, log: withEvent(t.log, { at: t.at, kind: 'harvest', n: fruits, grams }) };
};
