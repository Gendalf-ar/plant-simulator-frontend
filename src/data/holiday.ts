import { getNow } from '../utils/clock';
import { getDailyScale } from '../utils/levels';

const DAY_MS = 24 * 3600 * 1000;
/** Повтор украшения или рамки в другой год игрок получает монетами */
const REPEAT_COINS = 5;

export interface HolidayGift {
  name: string;
  coins: number;
  exp: number;
  gives?:
    | { kind: 'decor' | 'frame'; id: string }
    /** Без id – лучший сорт для уровня игрока */
    | { kind: 'seeds'; id?: string; count: number }
    | { kind: 'item'; type: string; id: string; count: number };
}

/** По подарку в день с 31 декабря по 8 января */
export const HOLIDAY_GIFTS: HolidayGift[] = [
  { name: 'Новогодняя ёлка', coins: 300, exp: 30, gives: { kind: 'decor', id: 'figure-newyear-tree' } },
  { name: 'Семена лучшего сорта: 2', coins: 400, exp: 30, gives: { kind: 'seeds', count: 2 } },
  { name: 'Новогодняя гирлянда', coins: 300, exp: 30, gives: { kind: 'decor', id: 'garland-newyear' } },
  { name: 'Удобрение для цветения', coins: 400, exp: 40, gives: { kind: 'item', type: 'fertilizer', id: 'fertilizer-bloom-basic', count: 1 } },
  { name: 'Снеговик', coins: 300, exp: 30, gives: { kind: 'decor', id: 'figure-snowman' } },
  { name: 'Семена лучшего сорта: 2', coins: 500, exp: 40, gives: { kind: 'seeds', count: 2 } },
  { name: 'Рамка «Новый год»', coins: 300, exp: 30, gives: { kind: 'frame', id: 'frame-newyear' } },
  { name: 'Мешок монет', coins: 1500, exp: 60 },
  { name: 'Семена клубники «Снегурочка»: 3', coins: 500, exp: 100, gives: { kind: 'seeds', id: 'strawberry-snow-maiden', count: 3 } },
];

/** Какие подарки игрок уже забрал. year – год, который встречают */
export interface HolidayProgress {
  year: number;
  claimed: number;
}

const localDay = (year: number, month: number, day: number) => Date.UTC(year, month, day) / DAY_MS;

/** Праздник идёт с 28 декабря по 14 января по часам игрока. null – сейчас не праздник */
export const getHoliday = (now = new Date(getNow())): { year: number; opened: number; daysLeft: number } | null => {
  const [month, date] = [now.getMonth(), now.getDate()];
  if (!(month === 11 && date >= 28) && !(month === 0 && date <= 14)) return null;
  const year = month === 11 ? now.getFullYear() + 1 : now.getFullYear();
  const today = localDay(now.getFullYear(), month, date);
  const opened = Math.min(HOLIDAY_GIFTS.length, Math.max(0, today - localDay(year - 1, 11, 31) + 1));
  return { year, opened, daysLeft: localDay(year, 0, 14) - today + 1 };
};

export const isHoliday = (): boolean => getHoliday() !== null;

/** Сколько подарков уже забрано в этот праздник */
export const countClaimed = (progress: HolidayProgress): number => (progress.year === getHoliday()?.year ? progress.claimed : 0);

/** Сколько подарков ждёт. Пропущенные не сгорают до конца праздника */
export const countHolidayGifts = (progress: HolidayProgress): number => Math.max(0, (getHoliday()?.opened ?? 0) - countClaimed(progress));

export const getHolidayReward = (gift: HolidayGift, level: number, isRepeat = false) => {
  const scale = getDailyScale(level);
  return { coins: Math.round(gift.coins * scale * (isRepeat ? REPEAT_COINS : 1)), exp: Math.round(gift.exp * scale) };
};

/** За праздничные заказы платят больше */
export const HOLIDAY_ORDER_BONUS = 1.25;
export const HOLIDAY_CUSTOMERS = ['Дед Мороз', 'Снегурочка', 'Школьная ёлка', 'Кафе «Снежинка»', 'Ледовый каток', 'Почта Деда Мороза'];
