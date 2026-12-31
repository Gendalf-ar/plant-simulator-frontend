import { STRAIN_STEPS } from './cropForecast';
import { DAY_DURATION_SECONDS } from './constants';
import { formatMinutes } from './growthTime';
import type { Grain, Ripeness } from './ripeness';

/** Как называется то, что видно в лупу */
const GRAIN_NAMES: Record<string, { many: string; samples: Record<Grain, string> }> = {
  weed: { many: 'капли смолы', samples: { small: 'Мелкие', full: 'Полные', faded: 'Тусклые' } },
  basil: { many: 'капли масла', samples: { small: 'Мелкие', full: 'Полные', faded: 'Тусклые' } },
  strawberry: { many: 'семечки', samples: { small: 'Бледные', full: 'Золотые', faded: 'Бурые' } },
  sunflower: { many: 'семечки', samples: { small: 'Бледные', full: 'Полосатые', faded: 'Тусклые' } },
  cactus: { many: 'цветки', samples: { small: 'Бутоны', full: 'Раскрытые', faded: 'Увядшие' } },
  cucumber: { many: 'бугорки', samples: { small: 'Мелкие', full: 'С шипом', faded: 'Жёлтые' } },
  other: { many: 'клетки кожицы', samples: { small: 'Бледные', full: 'Яркие', faded: 'Тусклые' } },
};
export const getGrainNames = (variety: string) => GRAIN_NAMES[variety === 'mint' ? 'basil' : variety] ?? GRAIN_NAMES.other;

export const GRAIN_MEANING: Record<Grain, string> = { small: 'рано', full: 'пора', faded: 'поздно' };

export const formatShare = (factor: number): string => {
  const percent = Math.round((factor - 1) * 100);
  return percent === 0 ? 'как обычно' : `${percent > 0 ? '+' : '−'}${Math.abs(percent)}%`;
};

/** Что игрок поймёт, посмотрев в лупу. Чем лучше он знает сорт, тем точнее. step – ступень из STRAIN_STEPS */
export const describeRipeness = (ripeness: Ripeness, grains: Grain[], step: number, speed: number): string[] => {
  const { phase, crop, quality, daysToBest } = ripeness;
  if (step === 0) return [];
  const verdict = {
    early: crop < 1 || quality < 1 ? 'Ещё рано: урожай набирает вес.' : 'Уже можно собирать, но лучший момент впереди.',
    best: 'Лучший момент: собирайте!',
    late: 'Лучший момент прошёл совсем недавно. Прибавка понемногу уходит.',
    usual: 'Лучший момент прошёл. Урожай обычный и таким останется, пока вы его не соберёте.',
  }[phase];
  const lines = [verdict];
  if (step >= 2) lines.push(`Полных: ${grains.filter((g) => g === 'full').length} из ${grains.length}. Вес урожая сейчас: ${formatShare(crop)}.${quality < 0.995 ? ` Качество: ${formatShare(quality)}.` : ''}`);
  if (step >= STRAIN_STEPS.length - 1 && daysToBest > 0 && speed > 0) lines.push(`До лучшего момента ${formatMinutes((daysToBest * DAY_DURATION_SECONDS) / 60 / speed)}.`);
  return lines;
};

/** Итог после сбора: учит смотреть в лупу. null – говорить не о чем */
export const describeTiming = ({ phase, crop }: Ripeness): string | null => {
  if (phase === 'best') return `Собрано в лучший момент: вес ${formatShare(crop)}`;
  if (crop < 0.995) return `Сняли раньше срока: вес ${formatShare(crop)}`;
  if (phase === 'early') return 'Чуть позже урожай стал бы тяжелее. Лучший момент видно в лупу на карточке растения';
  if (crop >= 1.01) return `Почти лучший момент: вес ${formatShare(crop)}`;
  return null;
};
