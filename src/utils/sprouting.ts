import type { SeedStrain } from '../config/seeds/types';
import { SIMULATION } from '../config/simulation';

/** Сколько семян помещается на блюдце */
export const TRAY_SLOTS = 3;

/** Насколько мокрая салфетка: сухая, влажная или семена лежат в воде */
export type TrayWater = 'dry' | 'damp' | 'soaked';
/** Где стоит блюдце */
export type TrayPlace = 'sill' | 'table' | 'shelf';

/** speed – как вода помогает семени. В воде ему нечем дышать, а без воды оно не проснётся */
export const TRAY_WATER: { id: TrayWater; label: string; speed: number }[] = [
  { id: 'dry', label: 'Сухая', speed: 0 },
  { id: 'damp', label: 'Влажная', speed: 1 },
  { id: 'soaked', label: 'В воде', speed: 0.35 },
];
export const TRAY_PLACES: { id: TrayPlace; label: string; temperature: number }[] = [
  { id: 'sill', label: 'Подоконник', temperature: 17 },
  { id: 'table', label: 'Стол', temperature: 22 },
  { id: 'shelf', label: 'У батареи', temperature: 27 },
];

export interface TraySeed {
  id: string;
  strainId: string;
  /** 0 – только положили, 1 – корешок готов */
  done: number;
}

export interface Tray {
  seeds: TraySeed[];
  water: TrayWater;
  place: TrayPlace;
  /** Для какого времени посчитано done */
  at: number;
}

export const EMPTY_TRAY: Tray = { seeds: [], water: 'dry', place: 'table', at: 0 };

/** На столько градусов семени нужно теплее, чем взрослому растению */
const WARMER = 2;
const SPREAD = 11;
const SLOWEST = 0.25;
/** В тёплой влажной салфетке семя просыпается быстрее, чем в земле */
const BEST_SPEED = 1.5;

/** Во сколько раз быстрее, чем в земле, идёт корешок. 0 – семя спит */
export const getSproutSpeed = ({ idealConditions: { tempMin, tempMax } }: SeedStrain, { water, place }: Pick<Tray, 'water' | 'place'>): number => {
  const wet = TRAY_WATER.find((w) => w.id === water)?.speed ?? 0;
  const { temperature } = TRAY_PLACES.find((p) => p.id === place) ?? TRAY_PLACES[1];
  const gap = Math.abs((tempMin + tempMax) / 2 + WARMER - temperature);
  return BEST_SPEED * wet * Math.max(SLOWEST, 1 - (gap / SPREAD) ** 1.5);
};

/** Сколько минут семя этого сорта просыпается в земле */
export const getSeedMinutes = (strain: SeedStrain): number => (strain.seedDurationDays * SIMULATION.time.dayDurationSeconds) / 60;

/** Насколько семя готово сейчас. Часы могли перевести назад, поэтому время только прибавляет */
export const getDone = (seed: TraySeed, strain: SeedStrain | undefined, tray: Tray, now: number): number =>
  strain ? Math.min(1, seed.done + (Math.max(0, now - tray.at) / 60_000 / getSeedMinutes(strain)) * getSproutSpeed(strain, tray)) : seed.done;
