import type { PlantState } from '../types/plant';
import { getNow } from './clock';

const HOUR_MS = 3600 * 1000;
/** С такой спелости урожай можно снять раньше срока */
const EARLY_FROM = 70;
/** Столько часов спелый урожай ждёт без потерь */
export const PRIME_HOURS = 24;
/** Потом пропадает один процент качества за столько часов, но не больше предела */
const HOURS_PER_POINT = 2;
export const MAX_LATE_LOSS = 15;

/** Недозрелому не хватает сахара и аромата. unripe – сколько не дозрело, 0–1 */
export const getUnripeQuality = (unripe: number): number => 1 - 1.1 * unripe;
/** И веса он набрать не успел */
export const getUnripeMass = (unripe: number): number => 1 - 0.5 * unripe;

/** Можно ли собрать сейчас: спелое или уже почти спелое */
export const canHarvest = (plant: PlantState): boolean =>
  plant.health > 0 && plant.stage === 'fruiting' && plant.progress >= EARLY_FROM;

/** Сколько не дозрело, 0–1 */
export const getUnripe = (plant: PlantState): number => Math.max(0, 100 - plant.progress) / 100;

/** Сколько ещё часов урожай ждёт без потерь. Меньше нуля – уже перезревает */
export const getPrimeHours = (plant: PlantState): number =>
  PRIME_HOURS - (plant.ripeAt === undefined ? 0 : Math.max(0, getNow() - plant.ripeAt) / HOUR_MS);

/** Сколько процентов качества пропало, пока спелый урожай висел */
export const getLateLoss = (plant: PlantState): number =>
  plant.progress < 100 ? 0 : Math.min(MAX_LATE_LOSS, Math.floor(Math.max(0, -getPrimeHours(plant)) / HOURS_PER_POINT));
