import { SEED_STRAINS } from '../config/seeds';
import { isOutdoorOnly } from '../utils/neighbors';
import { getDailyScale } from '../utils/levels';
import type { SeedStrain } from '../config/seeds/types';

/** best – семя самого дорогого сорта, доступного на уровне игрока */
export type CalendarGift = { kind: 'seed'; id: string; name: string } | { kind: 'best' } | { kind: 'item'; type: string; id: string; name: string };

export interface CalendarDay {
  coins: number;
  exp: number;
  gift?: CalendarGift;
}

const BEST: CalendarGift = { kind: 'best' };
const BLUE_DREAM: CalendarGift = { kind: 'seed', id: 'weed-blue-dream', name: 'Blue Dream' };
const VEG: CalendarGift = { kind: 'item', type: 'fertilizer', id: 'fertilizer-veg-basic', name: 'Удобрение для роста' };
const BLOOM: CalendarGift = { kind: 'item', type: 'fertilizer', id: 'fertilizer-bloom-basic', name: 'Удобрение для цветения' };
const FUNGICIDE: CalendarGift = { kind: 'item', type: 'treatment', id: 'treatment-fungicide', name: 'Фунгицид' };
const INSECTICIDE: CalendarGift = { kind: 'item', type: 'treatment', id: 'treatment-insecticide', name: 'Инсектицид' };

/** Подарки на 28 дней. Каждый седьмой день крупнее остальных */
export const CALENDAR: CalendarDay[] = [
  { coins: 50, exp: 10 }, { coins: 75, exp: 15 }, { coins: 100, exp: 20, gift: VEG }, { coins: 150, exp: 25 },
  { coins: 200, exp: 30, gift: BLUE_DREAM }, { coins: 250, exp: 35 }, { coins: 500, exp: 50, gift: BEST },

  { coins: 150, exp: 20 }, { coins: 200, exp: 25 }, { coins: 200, exp: 25, gift: BLOOM }, { coins: 250, exp: 30 },
  { coins: 250, exp: 30, gift: FUNGICIDE }, { coins: 300, exp: 35 }, { coins: 800, exp: 70, gift: BEST },

  { coins: 200, exp: 25 }, { coins: 250, exp: 30 }, { coins: 250, exp: 30, gift: VEG }, { coins: 300, exp: 35 },
  { coins: 300, exp: 35, gift: INSECTICIDE }, { coins: 350, exp: 40 }, { coins: 1200, exp: 100, gift: BEST },

  { coins: 250, exp: 30 }, { coins: 300, exp: 35 }, { coins: 300, exp: 35, gift: BLOOM }, { coins: 350, exp: 40 },
  { coins: 400, exp: 45, gift: BLUE_DREAM }, { coins: 500, exp: 50 }, { coins: 3000, exp: 200, gift: BEST },
];

/** Подарок дня с учётом уровня */
export const getCalendarReward = (day: number, level: number): CalendarDay => {
  const reward = CALENDAR[day - 1];
  const scale = getDailyScale(level);
  return { ...reward, coins: Math.round(reward.coins * scale), exp: Math.round(reward.exp * scale) };
};

/** Подарок должен расти в любом саду, поэтому подсолнухов здесь нет */
export const getBestStrain = (level: number): SeedStrain =>
  SEED_STRAINS.filter((s) => s.requiredLevel <= level && !isOutdoorOnly(s.category)).reduce((a, b) => (b.price > a.price ? b : a));

export const getGiftName = (gift: CalendarGift, level: number): string => {
  if (gift.kind === 'item') return gift.name;
  return `Семя «${gift.kind === 'seed' ? gift.name : getBestStrain(level).name}»`;
};
