import { PlantVariety } from '../types/plant';
import { getDistance } from './geometry';
import type { Point } from './geometry';

/** Правила «Опыления»: поля с цветами, линия полёта и чужая пыльца */
export interface Bloom extends Point { variety: PlantVariety }
export interface Meadow { target: PlantVariety; blooms: Bloom[] }

export interface PollenGame {
  meadows: Meadow[];
  index: number;
  /** Номера опылённых цветов на этом поле */
  visited: number[];
  /** Путь шмеля. Пустой – он ждёт */
  line: Point[];
  isFlying: boolean;
  /** Чужой цветок, на котором шмель сидит сейчас: штраф за него уже взят */
  wrong: number | null;
  /** Линию оборвали раньше времени */
  isBroken: boolean;
  time: number;
  isOver: boolean;
}

export type PollenAction = { type: 'start' | 'move'; to: Point } | { type: 'stop' } | { type: 'tick'; seconds: number };

export const POLLEN_TIME = 60;
export const POLLEN_MISTAKE_SECONDS = 2;
/** Быстрее этого звёзды: три и две */
export const POLLEN_STAR_SECONDS = [20, 32];
export const MEADOW = { width: 300, height: 400 };
/** Цветы, на которые летают шмели. Канну опыляет ветер, поэтому её здесь нет */
export const POLLEN_VARIETIES = [PlantVariety.TOMATO, PlantVariety.STRAWBERRY, PlantVariety.SUNFLOWER, PlantVariety.CACTUS];

const COLUMNS = 4;
const ROWS = 5;
const SHIFT = 6;
/** Свои цветы ловить легко, а мимо чужих остаётся проход */
const REACH = 26;
const WRONG_REACH = 17;
/** Сколько на поле своих и чужих цветов */
const FIELDS = [{ own: 4, other: 1 }, { own: 5, other: 2 }, { own: 5, other: 4 }, { own: 6, other: 5 }, { own: 7, other: 6 }];
/** Точки линии ставятся не чаще */
const LINE_STEP = 6;

const shuffle = <T>(list: T[], random: () => number): T[] => {
  const result = [...list];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
};

export const createPollenGame = (random = Math.random): PollenGame => {
  const order = shuffle(POLLEN_VARIETIES, random);
  const jitter = () => (random() * 2 - 1) * SHIFT;
  const meadows = FIELDS.map(({ own, other }, i): Meadow => {
    const target = order[i % order.length];
    const others = POLLEN_VARIETIES.filter((v) => v !== target);
    const cells = shuffle(Array.from({ length: COLUMNS * ROWS }, (_, cell) => cell), random).slice(0, own + other);
    const blooms = cells.map((cell, k) => ({
      variety: k < own ? target : others[Math.floor(random() * others.length)],
      x: ((cell % COLUMNS) + 0.5) * (MEADOW.width / COLUMNS) + jitter(),
      y: (Math.floor(cell / COLUMNS) + 0.5) * (MEADOW.height / ROWS) + jitter(),
    }));
    return { target, blooms };
  });
  return { meadows, index: 0, visited: [], line: [], isFlying: false, wrong: null, isBroken: false, time: 0, isOver: false };
};

const fly = (game: PollenGame, from: Point, to: Point): PollenGame => {
  const { target, blooms } = game.meadows[game.index];
  const touched = blooms.flatMap((b, i) => (getDistance(b, from, to) <= (b.variety === target ? REACH : WRONG_REACH) ? [i] : []));
  const visited = [...new Set([...game.visited, ...touched.filter((i) => blooms[i].variety === target)])];
  const wrong = touched.find((i) => blooms[i].variety !== target) ?? null;
  const isMistake = wrong !== null && wrong !== game.wrong;
  const time = Math.min(POLLEN_TIME, game.time + (isMistake ? POLLEN_MISTAKE_SECONDS : 0));
  const last = game.line.at(-1);
  const line = last && Math.hypot(last.x - to.x, last.y - to.y) < LINE_STEP ? game.line : [...game.line, to];

  if (visited.length === blooms.filter((b) => b.variety === target).length) {
    const index = game.index + 1;
    return { ...game, index, visited: [], line: [], isFlying: false, wrong: null, isBroken: false, time, isOver: index >= game.meadows.length || time >= POLLEN_TIME };
  }
  return { ...game, visited, line, wrong, isBroken: false, time, isOver: time >= POLLEN_TIME };
};

export const playPollen = (game: PollenGame, action: PollenAction): PollenGame => {
  if (game.isOver) return game;
  if (action.type === 'tick') {
    const time = Math.min(POLLEN_TIME, game.time + action.seconds);
    return { ...game, time, isOver: time >= POLLEN_TIME };
  }
  if (action.type === 'start') return fly({ ...game, visited: [], line: [], wrong: null, isFlying: true }, action.to, action.to);
  if (!game.isFlying) return game;
  if (action.type === 'move') return fly(game, game.line.at(-1) ?? action.to, action.to);
  // Палец подняли раньше времени: вылет начинается заново
  return { ...game, isFlying: false, isBroken: game.visited.length > 0, visited: [], line: [], wrong: null };
};

/** Звёзды: все поля и быстро – три, хотя бы три поля – одна */
export const getPollenStars = ({ index, meadows, time }: PollenGame): number => {
  if (index < meadows.length) return index >= 3 ? 1 : 0;
  return time <= POLLEN_STAR_SECONDS[0] ? 3 : time <= POLLEN_STAR_SECONDS[1] ? 2 : 1;
};
