import type { PlantState } from '../types/plant';
import { findSubstrate } from './soil';

/** Полив поднимает влажность земли на столько */
export const POUR_GAIN = 40;
/** Столько лишней воды стекает через дно горшка без вреда. Поэтому до 75% влажности поливать безопасно */
const DRAINED = 15;
/** Насколько сильнее залиты корни за каждый процент воды, которой некуда деться */
const FLOOD_RATE = 1.6;
/** Обычная земля полностью отдаёт лишнюю воду за столько секунд */
const DRY_OUT_SECONDS = 900;
/** Выше этого корням не хватает воздуха, растение слабеет */
export const FLOOD_LIMIT = 30;
/** Выше этого корни гниют, листья повисают */
export const ROT_LIMIT = 70;

export type FloodState = 'none' | 'wet' | 'rot';

/** Ещё рано поливать: вода не поместится в землю */
export const isWetEnough = (plant: Pick<PlantState, 'waterLevel'>): boolean => plant.waterLevel > 100 + DRAINED - POUR_GAIN;

/** Насколько залиты корни после полива, 0–100 */
export const addFlood = ({ waterLevel, flood = 0 }: Pick<PlantState, 'waterLevel' | 'flood'>): number =>
  Math.min(100, flood + Math.max(0, waterLevel + POUR_GAIN - 100 - DRAINED) * FLOOD_RATE);

/** Земля просыхает: рыхлая быстрее, а в сухом и тёплом воздухе ещё быстрее. Сколько лишней воды уходит за секунду */
const getDrySpeed = (substrateId: string | undefined, thirst: number): number =>
  (100 / DRY_OUT_SECONDS) * thirst * Math.min(2, 0.8 / (findSubstrate(substrateId)?.waterRetention ?? 0.8));

export const dryFlood = (flood: number, seconds: number, substrateId: string | undefined, thirst: number): number =>
  Math.max(0, flood - seconds * getDrySpeed(substrateId, thirst));

/** Через сколько секунд воды станет не больше level. По умолчанию – пока корни снова не задышат */
export const getDrySeconds = (flood: number, substrateId: string | undefined, thirst: number, level = FLOOD_LIMIT): number =>
  flood <= level ? 0 : (flood - level) / getDrySpeed(substrateId, thirst);

/** Вред от перелива: 0 – нет, 1 – самый сильный */
export const getFloodHarm = (flood = 0): number => Math.min(1, Math.max(0, (flood - FLOOD_LIMIT) / (100 - FLOOD_LIMIT)));

/** Столько здоровья в секунду теряет растение с полностью залитыми корнями */
const ROT_DAMAGE = 0.27;

/** Сколько здоровья отнял перелив, пока земля просыхала. От частоты обновлений не зависит */
export const getFloodDamage = (before: number, after: number, seconds: number): number => {
  if (before <= FLOOD_LIMIT) return 0;
  // Вода убывает равномерно. Пока её больше предела, корни гниют
  const share = after >= FLOOD_LIMIT || before === after ? 1 : (before - FLOOD_LIMIT) / (before - after);
  return ((getFloodHarm(before) + getFloodHarm(after)) / 2) * seconds * share * ROT_DAMAGE;
};

export const getFloodState = ({ flood = 0 }: Pick<PlantState, 'flood'>): FloodState =>
  flood > ROT_LIMIT ? 'rot' : flood > FLOOD_LIMIT ? 'wet' : 'none';

/** Залитые корни не дышат, и рост замедляется */
export const getFloodSpeed = (plant: Pick<PlantState, 'flood'>): number => 1 - 0.6 * getFloodHarm(plant.flood);

export const isDead = (plant: Pick<PlantState, 'health'>): boolean => plant.health <= 0;
