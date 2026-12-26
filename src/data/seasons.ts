import type { Season } from '../types/game';
import { PlantVariety } from '../types/plant';

export const SEASONS: Season[] = ['spring', 'summer', 'autumn', 'winter'];

export const SEASON_NAMES: Record<Season, string> = { spring: 'Весна', summer: 'Лето', autumn: 'Осень', winter: 'Зима' };

/** Сезон меняется каждый 7-й игровой день */
export const SEASON_DAYS = 7;

/** Надбавка к цене урожая, который сейчас в сезоне */
export const SEASON_BONUS = 1.25;

export const SEASON_DEMAND: Record<Season, PlantVariety[]> = {
  spring: [PlantVariety.CUCUMBER],
  summer: [PlantVariety.TOMATO],
  autumn: [PlantVariety.PEPPER, PlantVariety.WEED],
  winter: [PlantVariety.CACTUS],
};

export const VARIETY_NAMES: Record<PlantVariety, string> = {
  tomato: 'томаты',
  pepper: 'перцы',
  cucumber: 'огурцы',
  weed: 'каннабис',
  cactus: 'кактусы',
};

export const isInSeason = (season: Season, variety: PlantVariety): boolean => SEASON_DEMAND[season].includes(variety);
