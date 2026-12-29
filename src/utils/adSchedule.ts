import type { Ad, AdSchedule } from '../api/adsApi';

const STORAGE_KEY = 'ad-shows';
/** Первая реклама не сразу после входа */
export const FIRST_AD_MS = 60_000;
/** Пока сервер не прислал частоту, выбранную владельцем */
export const DEFAULT_SCHEDULE: AdSchedule = { pauseMinutes: 10, dailyLimit: 3 };
/** Больше любого дневного предела: объявление до завтра не вернётся, даже если предел поднимут */
const FINISHED = 1000;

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

/** Соблюдает паузу между показами и дневной предел для объявления. Сначала те, что видели реже */
export const pickAd = (ads: Ad[], { pauseMinutes, dailyLimit }: AdSchedule, history: AdHistory, nowMs: number): Ad | null => {
  const wait = nowMs - history.lastAt;
  // Отрицательное ожидание – часы на устройстве перевели назад
  if (wait >= 0 && wait < pauseMinutes * 60_000) return null;
  const count = (ad: Ad) => history.shown[ad.id] ?? 0;
  return ads.filter((ad) => count(ad) < dailyLimit).sort((a, b) => count(a) - count(b))[0] ?? null;
};

export const rememberShow = (id: number, nowMs: number) => {
  const history = readHistory(nowMs);
  write({ ...history, lastAt: nowMs, shown: { ...history.shown, [id]: (history.shown[id] ?? 0) + 1 } });
};

/** Игрок открыл объявление: сегодня оно больше не нужно */
export const finishAd = (id: number, nowMs: number) => {
  const history = readHistory(nowMs);
  write({ ...history, shown: { ...history.shown, [id]: FINISHED } });
};
