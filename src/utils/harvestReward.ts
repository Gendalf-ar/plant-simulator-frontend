import type { SeedStrain } from '../config/seeds/types';
import { SIMULATION } from '../config/simulation';
import { DAY_DURATION_SECONDS, HARVEST_EXP } from './constants';

export interface HarvestReward {
  coins: number;
  exp: number;
}

/** Награда за урожай: голодное растение окупает семя, ухоженное приносит вдвое больше его цены */
export const getHarvestReward = (strain: SeedStrain, quality: number, level: number, lampBonus = 1): HarvestReward => {
  const q = quality / 100;
  const factor = strain.harvestFactor ?? { coins: 1, exp: 1 };
  const levelBonus = 1 + Math.min(level, 10) * 0.05;
  const excellent = quality > 90 ? 1.2 : 1;
  const common = levelBonus * lampBonus * excellent;
  return {
    coins: Math.round(strain.price * factor.coins * (0.4 + 2.4 * q) * common),
    exp: Math.max(1, Math.round((HARVEST_EXP[strain.category] ?? 10) * factor.exp * (1 + 2 * q) * common)),
  };
};

/** Примерное время роста в минутах без ускоряющего оборудования */
export const getGrowthMinutes = (strain: SeedStrain): number => {
  const { stages } = SIMULATION;
  const days =
    (strain.seedDurationDays ?? stages.defaultSeedDuration) +
    (strain.sproutDurationDays ?? stages.defaultSproutDuration) +
    (strain.floweringType === 'photoperiod'
      ? strain.minVegDaysForFlowering ?? stages.defaultMinVegDaysForFlowering
      : strain.autoflowerTransitionDays ?? stages.defaultVegDurationAuto) +
    (strain.floweringDurationDays ?? stages.defaultFloweringDuration) +
    (strain.fruitingDurationDays ?? stages.defaultFruitingDuration);
  return (days * DAY_DURATION_SECONDS) / 60;
};

export const formatGrowthTime = (strain: SeedStrain): string => {
  const minutes = getGrowthMinutes(strain);
  return minutes < 60
    ? `~${Math.round(minutes)} мин`
    : `~${(Math.round(minutes / 30) / 2).toLocaleString('ru-RU')} ч`;
};
