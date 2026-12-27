import { PlantVariety } from '../types/plant';

/** Правила «Сортировки»: очередь семян и ошибки */
export interface SortGame {
  seeds: PlantVariety[];
  index: number;
  mistakes: number;
  /** Последний неверный пакет: он вздрагивает */
  wrong: PlantVariety | null;
  /** Время вместе со штрафами */
  time: number;
  isOver: boolean;
}

export type SortAction = { type: 'drop'; to: PlantVariety } | { type: 'tick'; seconds: number };

export const SORT_TIME = 60;
export const SORT_COUNT = 20;
export const MISTAKE_SECONDS = 2;
export const SORT_VARIETIES = [PlantVariety.TOMATO, PlantVariety.PEPPER, PlantVariety.CUCUMBER, PlantVariety.WEED, PlantVariety.CACTUS];
/** Быстрее этого звёзды: три и две */
export const SORT_STAR_SECONDS = [28, 42];

export const createSortGame = (random = Math.random): SortGame => {
  // Каждой культуры поровну, порядок случайный
  const seeds = Array.from({ length: SORT_COUNT }, (_, i) => SORT_VARIETIES[i % SORT_VARIETIES.length]);
  for (let i = seeds.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [seeds[i], seeds[j]] = [seeds[j], seeds[i]];
  }
  return { seeds, index: 0, mistakes: 0, wrong: null, time: 0, isOver: false };
};

export const playSort = (game: SortGame, action: SortAction): SortGame => {
  if (game.isOver) return game;
  if (action.type === 'drop' && action.to === game.seeds[game.index]) {
    const index = game.index + 1;
    return { ...game, index, wrong: null, isOver: index >= game.seeds.length };
  }
  const isMistake = action.type === 'drop';
  const time = Math.min(SORT_TIME, game.time + (isMistake ? MISTAKE_SECONDS : action.seconds));
  return {
    ...game,
    time,
    mistakes: game.mistakes + (isMistake ? 1 : 0),
    wrong: isMistake ? action.to : game.wrong,
    isOver: time >= SORT_TIME,
  };
};

/** Звёзды: все семена и быстро – три, хотя бы половина – одна */
export const getSortStars = ({ index, seeds, time }: SortGame): number => {
  if (index < seeds.length) return index >= seeds.length / 2 ? 1 : 0;
  return time <= SORT_STAR_SECONDS[0] ? 3 : time <= SORT_STAR_SECONDS[1] ? 2 : 1;
};
