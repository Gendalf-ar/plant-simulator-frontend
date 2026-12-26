import type { SeedStrain } from '../config/seeds/types';
import { formatMinutes } from './growthTime';

export interface HarvestReward {
  coins: number;
  exp: number;
}

/** Награда за урожай: голодное растение едва окупает семя, ухоженное приносит в несколько раз больше его цены */
export const getHarvestReward = (strain: SeedStrain, quality: number, level: number, lampBonus = 1, seasonBonus = 1): HarvestReward => {
  const q = quality / 100;
  const common = lampBonus * (quality > 90 ? 1.2 : 1);
  const levelBonus = 1 + Math.min(level, 10) * 0.05;
  return {
    // При обычном качестве 80% обе скобки равны единице
    coins: Math.round(strain.harvest.coins * (0.12 + 1.1 * q) * levelBonus * common * seasonBonus),
    exp: Math.max(1, Math.round(strain.harvest.exp * (0.4 + 0.75 * q) * common)),
  };
};

export const formatGrowthTime = (strain: SeedStrain): string => `~${formatMinutes(strain.growthMinutes)}`;
