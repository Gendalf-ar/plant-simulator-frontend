import type { Ad } from '../api/adsApi';

const STORAGE_KEY = 'ad-shows';
/** Первая реклама не сразу после входа */
export const FIRST_AD_MS = 60_000;
const PAUSE_MS = 10 * 60_000;
const DAILY_LIMIT = 3;

/** Что уже показано на этом устройстве за день */
export interface AdHistory {
  day: string;
  lastAt: number;
  /** Номер объявления → сколько раз показано сегодня */
  shown: Record<string, number>;
}

const today = (nowMs: number) => new Date(nowMs).toDateString();

export const readHistory = (nowMs: number): AdHistory => {
  const empty = { day: today(nowMs), lastAt: 0, shown: {} };
  try {
    const saved: AdHistory | null = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null');
    if (!saved?.shown) return empty;
    return saved.day === empty.day ? saved : { ...empty, lastAt: saved.lastAt };
  } catch {
    return empty;
  }
};

const write = (history: AdHistory) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(history));
  } catch {
    // Память недоступна: просто не запомним показ
  }
};

/** Не чаще раза в 10 минут, одно объявление – не больше трёх раз в день, сначала те, что видели реже */
export const pickAd = (ads: Ad[], history: AdHistory, nowMs: number): Ad | null => {
  const wait = nowMs - history.lastAt;
  // Отрицательное ожидание – часы на устройстве перевели назад
  if (wait >= 0 && wait < PAUSE_MS) return null;
  const count = (ad: Ad) => history.shown[ad.id] ?? 0;
  return ads.filter((ad) => count(ad) < DAILY_LIMIT).sort((a, b) => count(a) - count(b))[0] ?? null;
};

export const rememberShow = (id: number, nowMs: number) => {
  const history = readHistory(nowMs);
  write({ ...history, lastAt: nowMs, shown: { ...history.shown, [id]: (history.shown[id] ?? 0) + 1 } });
};

/** Игрок открыл объявление: сегодня оно больше не нужно */
export const finishAd = (id: number, nowMs: number) => {
  const history = readHistory(nowMs);
  write({ ...history, shown: { ...history.shown, [id]: DAILY_LIMIT } });
};
