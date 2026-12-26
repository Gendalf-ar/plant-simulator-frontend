import { SIFTER, WASHER } from '../config/equipment/extraction';
import { FROZEN_WEIGHT, hash } from './rosin';
import type { Micron, PrepKind, RawBatch } from './rosin';

/** Лучшее время обработки сорта */
export interface PrepNote {
  strainId: string;
  kind: PrepKind;
  minutes: number;
  score: number;
}

type PrepPart = Pick<RawBatch, 'quality' | 'grams' | 'value' | 'micron'>;

export interface PrepResult {
  parts: PrepPart[];
  exp: number;
  tips: string[];
  /** Чем больше, тем удачнее выбрано время */
  score: number;
  isBest: boolean;
}

/** Замороженные цветы весят больше, поэтому и порции для них крупнее */
export const PREP = {
  sift: { toolId: SIFTER.id, source: 'flower', minLoad: 5, maxLoad: SIFTER.loadGrams, minutes: { min: 1, max: 15, step: 1 }, dryingMinutes: 0 },
  hash: { toolId: WASHER.id, source: 'flower', minLoad: 5, maxLoad: WASHER.loadGrams, minutes: { min: 4, max: 30, step: 1 }, dryingMinutes: 30 },
  live: {
    toolId: WASHER.id, source: 'frozen', minLoad: 5 * FROZEN_WEIGHT, maxLoad: WASHER.loadGrams * FROZEN_WEIGHT, minutes: { min: 4, max: 30, step: 1 }, dryingMinutes: 30,
  },
} as const;

/** Во столько раз идеально выделенные трихомы дороже свежих цветов */
const BONUS: Record<PrepKind, number> = { sift: 1.25, hash: 1.55, live: 1.9 };
/** Доля трихом от веса цветов */
const SHARE: Record<PrepKind, number> = { sift: 0.13, hash: 0.15, live: 0.16 / FROZEN_WEIGHT };
const PURITY: Record<PrepKind, number> = { sift: 1.05, hash: 1, live: 1.05 };

/** Что плавает в воде: размер, доля веса и чистота относительно цветов */
const FRACTIONS: { micron: Micron; share: number; purity: number }[] = [
  { micron: 120, share: 0.12, purity: 0.7 },
  { micron: 75, share: 0.43, purity: 1.15 },
  { micron: 50, share: 0.3, purity: 1.06 },
  { micron: 25, share: 0.15, purity: 0.88 },
];
const PURITY_SUM = FRACTIONS.reduce((sum, f) => sum + f.share * f.purity, 0);

/** Сколько чистоты и цены теряет мешок за каждую чужую фракцию в нём */
const MIX_LOSS = 0.12;

const round1 = (value: number) => Math.round(value * 10) / 10;

/** Лучшее время сорта. Игрок находит его пробами */
export const getBestMinutes = (strainId: string, kind: PrepKind): number =>
  kind === 'sift' ? Math.round(4 + hash(`${strainId}:sift`) * 6)
    : kind === 'hash' ? Math.round(10 + hash(`${strainId}:wash`) * 10)
      // Замёрзшие головки трихом отрываются легче
      : Math.round(6 + hash(`${strainId}:live`) * 7);

/** Раскладывает хэш по мешкам. Без нужного мешка фракция проходит в следующий, а мимо последнего уходит с водой */
const catchFractions = (bags: Micron[]) => {
  const caught: { micron: Micron; share: number; pure: number; count: number }[] = [];
  for (const { micron, share, purity } of FRACTIONS) {
    const bag = Math.max(0, ...bags.filter((b) => b <= micron)) as Micron | 0;
    if (!bag) continue;
    const same = caught.find((c) => c.micron === bag);
    if (same) {
      same.share += share;
      same.pure += share * purity;
      same.count += 1;
    } else {
      caught.push({ micron: bag, share, pure: share * purity, count: 1 });
    }
  }
  return caught.map((c) => ({ ...c, pure: c.pure * (1 - MIX_LOSS * (c.count - 1)) }));
};

/** Считает сифт или хэш из порции цветов */
export const calculatePrep = (
  kind: PrepKind, batch: Pick<RawBatch, 'strainId' | 'quality' | 'grams' | 'value'>, load: number, minutes: number, bags: Micron[],
): Omit<PrepResult, 'isBest'> => {
  const best = getBestMinutes(batch.strainId, kind);
  const miss = (minutes - best) / best;
  const lost = miss < 0 ? Math.min(0.8, miss * miss * 1.3) : 0;
  const dirty = miss > 0 ? Math.min(0.5, miss * miss * 0.6) : 0;

  const grams = load * SHARE[kind] * (0.5 + 0.5 * (batch.quality / 100)) * (1 - lost) * (1 + Math.min(miss > 0 ? miss : 0, 1) * 0.15);
  const value = batch.value * (load / batch.grams) * BONUS[kind] * (1 - lost) * (1 - dirty);
  const clean = batch.quality * (1 - dirty) * PURITY[kind];

  const washing = kind !== 'sift';
  const caught = washing ? catchFractions(bags) : [];
  const parts: PrepPart[] = kind === 'sift'
    ? [{ grams: Math.max(0.1, round1(grams)), quality: Math.min(100, Math.round(clean)), value }]
    : caught.map(({ micron, share, pure }) => ({
        micron,
        grams: Math.max(0.1, round1(grams * share)),
        quality: Math.min(100, Math.round((clean * pure) / share)),
        value: (value * pure) / PURITY_SUM,
      }));
  const caughtShare = caught.reduce((sum, c) => sum + c.share, 0);

  const TIPS: [boolean, string][] = [
    [lost > 0.03, kind === 'sift' ? 'Рано остановили: часть трихом осталась на цветах.' : 'Стирка коротковата: часть трихом осталась на цветах.'],
    [dirty > 0.03, kind === 'sift' ? 'Трясли слишком долго: в сифт попала растительная пыль.' : 'Стирали слишком долго: в хэш попала зелень.'],
    [washing && !bags.includes(120), 'Без мешка 120 мкм сор попал в чистую фракцию.'],
    [caught.some((c) => c.count > (bags.includes(120) ? 1 : 2)), 'Разные фракции смешались в одном мешке: добавьте мешки других размеров.'],
    [washing && caughtShare < 0.99, 'Мелкие трихомы ушли с водой: не хватает мешка помельче.'],
  ];
  return {
    parts,
    exp: Math.max(1, Math.round((load / PREP[kind].minLoad) * (batch.quality / 25))),
    score: (1 - lost) * (1 - dirty),
    tips: TIPS.filter(([show]) => show).map(([, tip]) => tip),
  };
};
