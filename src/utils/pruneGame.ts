import { getDistance } from './geometry';
import type { Point } from './geometry';

/** Правила «Подрезки»: кусты томата, что срезать и что беречь */
export type PartKind = 'leaf' | 'leaf2' | 'yellow' | 'shoot' | 'fruit' | 'green' | 'bloom' | 'top';

export interface Part {
  kind: PartKind;
  /** 1 – растёт вправо, -1 – влево */
  side: 1 | -1;
  /** Высота крепления на стебле */
  y: number;
  isCut: boolean;
}

export interface PruneGame {
  bushes: Part[][];
  index: number;
  /** Что задели по ошибке: номер части и её вид */
  wrong: { part: number; kind: PartKind } | null;
  mistakes: number;
  time: number;
  isOver: boolean;
}

export type PruneAction = { type: 'cut'; at: Point } | { type: 'tick'; seconds: number };

export const PRUNE_TIME = 60;
export const PRUNE_MISTAKE_SECONDS = 2;
/** Быстрее этого звёзды: три и две */
export const PRUNE_STAR_SECONDS = [26, 38];
/** Поле в единицах рисунка: 0 по ширине – стебель, 0 по высоте – низ */
export const BUSH = { width: 200, height: 290 };

/** Снимки частей: x, y, ширина и высота. 0,0 – место крепления, y вниз */
export const PART_BOXES: Record<PartKind | 'stem', [number, number, number, number]> = {
  leaf: [-0.6, -22.5, 96.9, 59.7],
  leaf2: [-0.6, -14.1, 75.9, 58.8],
  yellow: [-0.3, -11.6, 70.6, 71.6],
  shoot: [-12.6, -45.3, 43.8, 46.5],
  fruit: [-6.5, -1.5, 39.7, 32.1],
  green: [-6.5, -1.5, 39.7, 32.1],
  bloom: [-0.6, -3.5, 34.1, 25],
  top: [-35, -39.4, 73.1, 45.6],
  stem: [-4.4, -243.7, 8.8, 245.6],
};

/** Ось каждой части: по ней видно, куда попал палец */
const AXES: Record<PartKind, [number, number][]> = {
  leaf: [[6, -2], [32, -4], [62, 2], [88, 22]],
  leaf2: [[6, -1], [28, 0], [50, 12], [68, 34]],
  yellow: [[6, 0], [26, 4], [46, 22], [58, 48]],
  shoot: [[4, -10], [10, -24], [14, -38]],
  fruit: [[4, 14], [18, 17], [28, 24]],
  green: [[4, 14], [18, 17], [28, 24]],
  bloom: [[10, 6], [27, 13]],
  top: [[0, -8], [0, -32]],
};
const TOUCH = 20;
/** Спорное касание решается в пользу игрока */
const HELP = 6;

const NODES = [40, 84, 128, 168, 206];
const TOP_Y = 244;
/** Сколько на кусте жёлтых листьев, пасынков и кистей */
const BUSHES = [{ yellow: 1, shoots: 2, trusses: 2 }, { yellow: 1, shoots: 3, trusses: 2 }, { yellow: 2, shoots: 3, trusses: 3 }, { yellow: 2, shoots: 3, trusses: 3 }, { yellow: 2, shoots: 4, trusses: 4 }];

export const isExtra = (kind: PartKind) => kind === 'yellow' || kind === 'shoot';

const pick = (count: number, from: number[], random: () => number): number[] => {
  const rest = [...from];
  return Array.from({ length: count }, () => rest.splice(Math.floor(random() * rest.length), 1)[0]);
};

export const createPruneGame = (random = Math.random): PruneGame => {
  const bushes = BUSHES.map(({ yellow, shoots, trusses }): Part[] => {
    const first = random() < 0.5 ? 1 : -1;
    const nodes = NODES.map((_, i) => i);
    // Желтеют нижние листья, верхние молодые
    const yellowNodes = pick(yellow, [0, 1, 2], random);
    const shootNodes = pick(shoots, nodes, random);
    const trussNodes = pick(trusses, nodes.slice(0, 4), random);
    const sideOf = (i: number) => (i % 2 === 0 ? first : -first) as 1 | -1;
    const make = (kind: PartKind, side: 1 | -1, y: number): Part => ({ kind, side, y, isCut: false });
    return [
      make('top', 1, TOP_Y),
      ...nodes.map((i) => make(yellowNodes.includes(i) ? 'yellow' : random() < 0.5 ? 'leaf' : 'leaf2', sideOf(i), NODES[i])),
      // Плоды спеют снизу вверх, сверху ещё цветы. Кисть растёт с другой стороны от листа
      ...trussNodes.map((i) => make(i === 3 ? 'bloom' : i === 0 ? 'fruit' : random() < 0.5 ? 'fruit' : 'green', -sideOf(i) as 1 | -1, NODES[i] + 21)),
      ...shootNodes.map((i) => make('shoot', sideOf(i), NODES[i] + 2)),
    ];
  });
  return { bushes, index: 0, wrong: null, mistakes: 0, time: 0, isOver: false };
};

const getPartDistance = ({ kind, side, y }: Part, at: Point): number => {
  const axis = AXES[kind].map(([dx, dy]) => ({ x: dx * side, y: y - dy }));
  return Math.min(...axis.slice(1).map((end, i) => getDistance(at, axis[i], end)));
};

/** Какую часть задел палец. Точка – от стебля и от низа */
export const findPart = (bush: Part[], at: Point): number | null => {
  let best = TOUCH;
  let found: number | null = null;
  bush.forEach((part, i) => {
    if (part.isCut) return;
    const distance = getPartDistance(part, at);
    const score = distance - (isExtra(part.kind) ? HELP : 0);
    if (distance <= TOUCH && score < best) {
      best = score;
      found = i;
    }
  });
  return found;
};

export const playPrune = (game: PruneGame, action: PruneAction): PruneGame => {
  if (game.isOver) return game;
  const addTime = (seconds: number) => {
    const time = Math.min(PRUNE_TIME, game.time + seconds);
    return { time, isOver: time >= PRUNE_TIME };
  };
  if (action.type === 'tick') return { ...game, ...addTime(action.seconds) };
  const bush = game.bushes[game.index];
  const part = findPart(bush, action.at);
  if (part === null) return game;
  const { kind } = bush[part];
  if (!isExtra(kind)) return { ...game, ...addTime(PRUNE_MISTAKE_SECONDS), wrong: { part, kind }, mistakes: game.mistakes + 1 };
  const next = bush.map((p, i) => (i === part ? { ...p, isCut: true } : p));
  const index = game.index + (next.some((p) => isExtra(p.kind) && !p.isCut) ? 0 : 1);
  return { ...game, bushes: game.bushes.map((b, i) => (i === game.index ? next : b)), index, wrong: null, isOver: index >= game.bushes.length };
};

/** Звёзды: все кусты и быстро – три, хотя бы три куста – одна */
export const getPruneStars = ({ index, bushes, time }: PruneGame): number => {
  if (index < bushes.length) return index >= 3 ? 1 : 0;
  return time <= PRUNE_STAR_SECONDS[0] ? 3 : time <= PRUNE_STAR_SECONDS[1] ? 2 : 1;
};
