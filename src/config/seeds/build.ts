import { SIMULATION } from '../simulation';
import { getTraitEffects } from './genetics';
import { getWaves, WAVE_SHARE } from './waves';
import type { SeedConfig, SeedStrain } from './types';

// Доли времени роста: семя, росток, вегетация, цветение, плодоношение
const STAGES = { seed: 0.04, sprout: 0.08, veg: 0.33, flowering: 0.33, fruiting: 0.22 };
/** После смены светового дня растение ждёт ещё столько дней */
export const FLOWERING_DELAY_DAYS = 2;

/** Быстрые сорта прожорливее: за короткую жизнь они тоже успевают попросить ухода */
const BASE_APPETITE = [[20, 4], [60, 2], [180, 1.3], [480, 1], [1440, 0.8]];

/** У сортов игрока время роста бывает любым, поэтому между точками считаем среднее */
const getBaseAppetite = (growth: number): number => {
  const next = BASE_APPETITE.findIndex(([minutes]) => growth <= minutes);
  if (next === 0) return BASE_APPETITE[0][1];
  const [toMinutes, to] = BASE_APPETITE.at(next)!;
  const [fromMinutes, from] = BASE_APPETITE.at(next === -1 ? -2 : next - 1)!;
  const share = Math.min(1, Math.log(growth / fromMinutes) / Math.log(toMinutes / fromMinutes));
  return from + (to - from) * share;
};

/** Монеты за час роста у часового сорта первого уровня */
const COINS_PER_HOUR = 130;
/** Чем дольше растёт сорт, тем дороже урожай, но тем меньше он приносит за час: за частые заходы платят больше */
const COINS_TIME_POWER = 0.72;
const EXP_PER_HOUR = 22;
const EXP_TIME_POWER = 0.65;
const COINS_PER_LEVEL = 0.08;
/** Цена семени – доля обычной выручки */
const SEED_PRICE_SHARE = 0.2;

export const buildStrain = (config: SeedConfig): SeedStrain => {
  const effects = getTraitEffects(config.genes);
  const hours = config.growth / 60;
  const growthMinutes = config.growth * effects.growthTime;
  const days = (growthMinutes * 60) / SIMULATION.time.dayDurationSeconds;
  const coins =
    COINS_PER_HOUR * hours ** COINS_TIME_POWER * (1 + COINS_PER_LEVEL * (config.requiredLevel - 1)) * effects.crop * effects.price;
  const share = getWaves(config.category) > 1 ? WAVE_SHARE : 1;
  return {
    ...config,
    growthMinutes,
    price: Math.max(10, Math.round((coins * SEED_PRICE_SHARE) / 5) * 5),
    harvest: { coins: coins * share, exp: EXP_PER_HOUR * hours ** EXP_TIME_POWER * share },
    appetite: getBaseAppetite(config.growth) * effects.appetite,
    stress: effects.stress,
    seedDurationDays: days * STAGES.seed,
    sproutDurationDays: days * STAGES.sprout,
    autoflowerTransitionDays: days * STAGES.veg,
    minVegDaysForFlowering: days * (STAGES.seed + STAGES.sprout + STAGES.veg) - FLOWERING_DELAY_DAYS,
    floweringDurationDays: days * STAGES.flowering,
    fruitingDurationDays: days * STAGES.fruiting,
  };
};
