import type { PlantState } from '../types/plant';

/** Плодородие своей смеси, 0–100. При 50 она кормит как обычная земля */
export const PLAIN_LIFE = 50;
/** Настолько меньше удобрений просит самая живая земля и настолько больше – истощённая */
const BEST_SAVING = 0.4;
const WORST_EXTRA = 0.2;
const BEST_QUALITY = 2;

/** Процентов плодородия литр компоста даёт литру земли. С микробами работает вдвое сильнее */
export const COMPOST_POWER = 150;
export const MICROBE_POWER = COMPOST_POWER * 2;
/** Монет за микробов на литр компоста */
const MICROBE_PRICE = 15;
/** Ботва перепревает сама, и без игрока тоже */
const COMPOST_PER_HOUR = 0.5;
export const MAX_COMPOST = 40;

/** Урожай берёт из земли тем больше, чем дольше рос куст */
const MIN_LOSS = 4;
const MAX_LOSS = 18;
const DAYS_PER_LOSS = 6;
/** Биогумус сберегает половину, пережог солями губит живое в земле */
const ORGANIC_SHARE = 0.5;
const SALT_LOSS = 8;

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
/** До десятых: так и числа короткие, и сохранение не растёт */
export const tenth = (value: number) => Math.round(value * 10) / 10;

/** Плодородие только что замешанной земли: «Живая» и «Плодородная» из магазина сразу богаче */
export const getStartLife = (recipe: Record<string, number> | null): number => PLAIN_LIFE + (recipe?.l ?? 0) * 3 + (recipe?.r ?? 0);

/** Во сколько раз больше или меньше удобрений нужно растению в такой земле. Без плодородия – как обычно */
export const getLifeNeed = (life = PLAIN_LIFE): number =>
  life >= PLAIN_LIFE ? 1 - (BEST_SAVING * (life - PLAIN_LIFE)) / (100 - PLAIN_LIFE) : 1 + (WORST_EXTRA * (PLAIN_LIFE - life)) / PLAIN_LIFE;

export const getLifeQuality = (life = PLAIN_LIFE): number => Math.round((BEST_QUALITY * Math.max(0, life - PLAIN_LIFE)) / (100 - PLAIN_LIFE));

export const describeLife = (life: number): string => {
  const change = Math.round((getLifeNeed(life) - 1) * 100);
  const quality = getLifeQuality(life);
  return [change ? `удобрений нужно на ${Math.abs(change)}% ${change > 0 ? 'больше' : 'меньше'}` : 'удобрений нужно как обычно', quality > 0 && `качество +${quality}`].filter(Boolean).join(', ');
};

type Grown = Pick<PlantState, 'growthDays' | 'boosters' | 'feedLog'>;
const getTaken = ({ growthDays = 0 }: Grown) => (growthDays < 1 ? 0 : clamp(MIN_LOSS + growthDays / DAYS_PER_LOSS, MIN_LOSS, MAX_LOSS));

export const isSalted = ({ feedLog }: Grown): boolean => !!feedLog?.days && feedLog.burn / feedLog.days > 0.05;

/** Сколько плодородия ушло из земли за жизнь растения */
export const getSoilLoss = (plant: Grown): number =>
  getTaken(plant) * (plant.boosters?.organic ? ORGANIC_SHARE : 1) + (isSalted(plant) ? SALT_LOSS : 0);

/** Литры ботвы. Компоста из неё как раз хватает вернуть то, что куст взял из своего горшка */
export const getLeaves = (plant: Grown, liters: number): number => tenth((getTaken(plant) * liters) / COMPOST_POWER);

/** Компостная куча: свежая ботва, готовый компост и время последнего пересчёта */
export interface Compost { raw: number; ready: number; at: number }

export const settleCompost = ({ raw, ready, at }: Compost, now: number): Compost => {
  const done = Math.min(raw, (Math.max(0, now - at) / 3_600_000) * COMPOST_PER_HOUR, Math.max(0, MAX_COMPOST - ready));
  return { raw: raw - done, ready: ready + done, at: now };
};

/** Часов до конца. null – перепревать нечему */
export const getCompostHours = ({ raw }: Compost): number | null => (raw >= 0.05 ? raw / COMPOST_PER_HOUR : null);

/** Сколько компоста уйдёт на смесь и что получится. null – нечего или некуда добавлять */
export const planCompost = (mix: { liters: number; life: number }, ready: number, withMicrobes: boolean): { liters: number; life: number; price: number } | null => {
  const power = withMicrobes ? MICROBE_POWER : COMPOST_POWER;
  const need = ((100 - mix.life) * mix.liters) / power;
  const liters = Math.min(Math.floor(ready * 10) / 10, Math.ceil(need * 10 - 1e-6) / 10);
  if (liters <= 0 || mix.liters <= 0 || mix.life >= 99.95) return null;
  return { liters, life: Math.min(100, tenth(mix.life + (liters * power) / mix.liters)), price: withMicrobes ? Math.ceil(liters * MICROBE_PRICE) : 0 };
};
