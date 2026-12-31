import { EQUIPMENT_SHOP } from '../config/equipment';
import { getTraitEffects } from '../config/seeds/genetics';
import { findStrain } from '../config/seeds/registry';
import type { SeedStrain } from '../config/seeds/types';
import type { Press, PressBag } from '../types/equipment';
import { CURE_STEPS } from './curing';
import { changeScent, getPressScentLoss } from './scent';

/** Сухие и замороженные цветы, сифт, бабл хэш и лайв хэш */
export type RawKind = 'flower' | 'frozen' | 'sift' | 'hash' | 'live';
/** Что получают из цветов без пресса. Лайв хэш – из замороженных */
export type PrepKind = Exclude<RawKind, 'flower' | 'frozen'>;
/** Как сохранить урожай для мастерской */
export type KeepMethod = 'dry' | 'freeze' | 'pantry';
export type Micron = PressBag['micron'];

/** Сырьё в мастерской */
export interface RawBatch {
  id: string;
  /** В первых сохранениях поля не было: там только цветы */
  kind?: RawKind;
  /** Мешок, в котором осела эта фракция бабл хэша */
  micron?: Micron;
  strainId: string;
  quality: number;
  grams: number;
  /** Сколько стоил бы свежий урожай такого веса */
  value: number;
  /** Прибавка к смолистости от удобрения */
  resinBoost?: number;
  /** Сила запаха, 1–100. Нет у сырья, собранного до появления запахов */
  scent?: number;
  /** Когда высохнет */
  readyAt: number;
  /** Сколько недель цветы уже выдержаны */
  cured?: number;
  /** Закрытая банка: когда проветрить и сколько недель пройдёт к этому времени */
  jar?: { until: number; steps: number };
}

export interface RosinJar {
  id: string;
  /** Из чего отжат. Без отметки – из цветов */
  kind?: RawKind;
  strainId: string;
  quality: number;
  grams: number;
  coins: number;
  scent?: number;
}

export interface PressSettings {
  temperature: number;
  seconds: number;
  tons: number;
  micron: PressBag['micron'];
}

/** Лучший отжим сорта: игрок может повторить его настройки */
export interface PressNote extends PressSettings {
  strainId: string;
  kind?: RawKind;
  /** На сколько граммов рассчитано давление */
  load: number;
  quality: number;
  /** Выход розина в процентах от веса цветов */
  yieldPercent: number;
  score: number;
}

export interface PressResult {
  quality: number;
  grams: number;
  coins: number;
  exp: number;
  yieldPercent: number;
  /** Настоящая температура плит: у каждого пресса своя погрешность */
  plateTemperature: number;
  tips: string[];
  scent?: number;
  /** Лучше всех прежних отжимов этого сорта */
  isBest: boolean;
}

export const LIMITS = {
  temperature: { min: 60, max: 120, step: 1 },
  seconds: { min: 30, max: 240, step: 5 },
  tons: { min: 0.1, step: 0.1 },
} as const;
/** С чего начинает новичок. Это середина для всех сортов, точные настройки он подбирает сам */
export const START_SETTINGS: Record<RawKind, { temperature: number; seconds: number; tonsPerGram: number; micron: Micron }> = {
  flower: { temperature: 90, seconds: 120, tonsPerGram: 0.27, micron: 75 },
  frozen: { temperature: 90, seconds: 120, tonsPerGram: 0.27, micron: 75 },
  sift: { temperature: 85, seconds: 70, tonsPerGram: 0.45, micron: 25 },
  hash: { temperature: 80, seconds: 70, tonsPerGram: 0.45, micron: 25 },
  live: { temperature: 75, seconds: 60, tonsPerGram: 0.45, micron: 25 },
};
export const MICRONS: Micron[] = [25, 50, 75, 120];
export const formatPressTime = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;

export const MAX_BATCHES = 30;
export const MAX_JARS = 40;

/** Сухие цветы дороже свежих */
const DRY_BONUS = 1.1;
/** Во столько раз розин из идеального отжима дороже свежего урожая */
const ROSIN_BONUS = 1.9;

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
const round1 = (value: number) => Math.round(value * 10) / 10;

/** Число 0..1, постоянное для сорта и признака */
export const hash = (text: string): number => {
  let h = 2166136261;
  for (const char of text) h = Math.imul(h ^ char.charCodeAt(0), 16777619);
  h = Math.imul(h ^ (h >>> 15), 2246822507);
  return ((h ^ (h >>> 13)) >>> 0) / 4294967296;
};

const getResin = (strainId: string): number => findStrain(strainId)?.resin ?? 3;
/** Розин смолистых сортов ценится выше */
const getResinPrice = (strainId: string, boost: number): number => 1 + 0.05 * (getResin(strainId) + boost - 3);

/** Лучшие настройки сорта. Игрок находит их пробами, в игре они не показываются */
const getFlowerSpot = (strainId: string, resinBoost: number) => ({
  temperature: Math.round(80 + hash(`${strainId}:temperature`) * 20),
  seconds: Math.round(70 + hash(`${strainId}:seconds`) * 90),
  tonsPerGram: 0.22 + hash(`${strainId}:tons`) * 0.08,
  yieldPercent: 17 + (getResin(strainId) + resinBoost - 1) * 1.25,
});

/** Чем отжим трихом отличается от отжима цветов того же сорта */
const CONCENTRATES = {
  sift: { cooler: 6, time: 0.7, yieldPercent: 52 },
  hash: { cooler: 10, time: 0.7, yieldPercent: 66 },
  live: { cooler: 16, time: 0.6, yieldPercent: 70 },
};

export const getSweetSpot = (strainId: string, kind: RawKind = 'flower', resinBoost = 0) => {
  const spot = getFlowerSpot(strainId, resinBoost);
  if (kind === 'flower' || kind === 'frozen') return spot;
  const change = CONCENTRATES[kind];
  // Чистые трихомы плавятся легче и отдают почти всё, но лежат тонким слоем
  return {
    temperature: spot.temperature - change.cooler,
    seconds: Math.round(spot.seconds * change.time),
    tonsPerGram: spot.tonsPerGram * 2,
    yieldPercent: change.yieldPercent + (spot.yieldPercent - 17) * 2,
  };
};

/** Во сколько раз удобрение увеличивает выход розина */
export const getYieldBoost = (batch: Pick<RawBatch, 'kind' | 'strainId' | 'resinBoost'>): number =>
  getSweetSpot(batch.strainId, batch.kind, batch.resinBoost).yieldPercent / getSweetSpot(batch.strainId, batch.kind).yieldPercent;

export const getKind = (item: { kind?: RawKind }): RawKind => item.kind ?? 'flower';
/** Мороженые цветы полны воды: сначала их стирают */
export const canPress = (batch: Pick<RawBatch, 'kind'>): boolean => getKind(batch) !== 'frozen';

/** Во столько раз свежие цветы тяжелее сухих */
export const FROZEN_WEIGHT = 4;

/** Наименьшая и наибольшая порция для пресса. Сифта и хэша нужно вдвое меньше, чем цветов */
export const getPressLoad = (press: Press, batch: Pick<RawBatch, 'kind' | 'grams'>) => {
  const isFlower = getKind(batch) === 'flower';
  const max = Math.min(isFlower ? press.loadGrams : press.loadGrams / 2, batch.grams);
  return { min: Math.min(isFlower ? 3 : 1, max), max, step: isFlower ? 1 : 0.1 };
};

/** Вес сухих цветов с одного растения */
export const getHarvestGrams = (strain: SeedStrain, quality: number): number =>
  Math.max(5, Math.round(30 * (strain.growth / 480) ** 0.4 * getTraitEffects(strain.genes).crop * (0.4 + 0.6 * (quality / 100))));

export const getDryValue = (batch: RawBatch): number => Math.round(batch.value * (getKind(batch) === 'frozen' ? 1 : DRY_BONUS));
export const isDry = (batch: RawBatch, nowMs: number): boolean => batch.readyAt <= nowMs;
/** Высохло и не стоит в банке: можно продать или пустить в дело */
export const isFree = (batch: RawBatch, nowMs: number): boolean => isDry(batch, nowMs) && !batch.jar;

/** Лучшая морозилка из инвентаря */
export const getFreezer = (inventory: { id: string; quantity: number }[]) =>
  [...EQUIPMENT_SHOP.freezers].reverse().find((freezer) => inventory.some((i) => i.id === freezer.id && i.quantity > 0)) ?? null;

// Чем мельче сетка, тем чище розин и тем меньше его проходит
const FLOWER_BAGS: Record<Micron, { yield: number; quality: number }> = {
  120: { yield: 1, quality: 0.95 },
  75: { yield: 0.94, quality: 1 },
  50: { yield: 0.78, quality: 1 },
  25: { yield: 0.55, quality: 1 },
};

// Трихомы мелкие: через крупную сетку они проходят вместе с сором
const CONCENTRATE_BAGS: typeof FLOWER_BAGS = {
  120: { yield: 1, quality: 0.72 },
  75: { yield: 1, quality: 0.86 },
  50: { yield: 1, quality: 0.96 },
  25: { yield: 0.95, quality: 1 },
};

/** Считает отжим. heat – настоящая температура плит */
export const calculatePress = (batch: Pick<RawBatch, 'kind' | 'strainId' | 'quality' | 'grams' | 'value' | 'resinBoost' | 'scent'>, load: number, settings: PressSettings, heat: number): Omit<PressResult, 'isBest'> => {
  const kind = getKind(batch);
  const spot = getSweetSpot(batch.strainId, kind, batch.resinBoost);
  const bag = (kind === 'flower' ? FLOWER_BAGS : CONCENTRATE_BAGS)[settings.micron];
  const hot = (heat - spot.temperature) / 20;
  const long = (settings.seconds - spot.seconds) / 60;
  const force = settings.tons / (load * spot.tonsPerGram);

  // Недостаток тепла, времени и давления оставляет розин в цветах, избыток портит вкус
  const lost = {
    cold: hot < 0 ? Math.min(0.8, hot * hot * 0.6) : 0,
    short: long < 0 ? Math.min(0.7, long * long * 0.6) : 0,
    weak: force < 1 ? Math.min(0.85, (1 - force) ** 2 * 1.6) : 0,
  };
  const spoiled = {
    hot: hot > 0 ? Math.min(0.7, hot * hot * 0.5) : 0,
    long: long > 0 ? Math.min(0.5, long * long * 0.25) : 0,
    crushed: force > 1.4 ? Math.min(0.5, (force - 1.4) * 0.6) : 0,
  };
  const torn = force > 2;
  const yieldShare = (1 - lost.cold) * (1 - lost.short) * (1 - lost.weak) * bag.yield * (torn ? 0.6 : 1) * (1 + clamp(hot, 0, 1) * 0.08);
  const cleanShare = (1 - spoiled.hot) * (1 - spoiled.long) * (1 - spoiled.crushed) * bag.quality;

  const quality = Math.round(batch.quality * cleanShare);
  const yieldPercent = round1(spot.yieldPercent * yieldShare * (0.6 + 0.4 * (batch.quality / 100)));
  const grams = round1((load * yieldPercent) / 100);
  const value = batch.value * (load / batch.grams);

  const TIPS: [number, string][] = [
    [lost.cold, 'Плиты холодноваты: часть розина осталась в мешке.'],
    [lost.short, 'Сырью не хватило времени прогреться и отдать розин.'],
    [lost.weak, 'Давления мало для такой порции.'],
    [spoiled.hot, 'Слишком горячо: розина больше, но вкус хуже.'],
    [spoiled.long, 'Передержали: розин потемнел.'],
    [torn ? 1 : spoiled.crushed, torn ? 'Мешок порвался: давление слишком большое для такой порции.' : 'Давления многовато: в розин попал сор.'],
    [kind === 'flower' ? 0 : 1 - bag.quality, 'Сетка крупновата: для сифта и хэша мешок нужен мельче.'],
  ];
  return {
    quality,
    yieldPercent,
    grams,
    coins: Math.max(1, Math.round(value * ROSIN_BONUS * getResinPrice(batch.strainId, batch.resinBoost ?? 0) * getYieldBoost(batch) * yieldShare * cleanShare)),
    exp: Math.max(1, Math.round((kind === 'flower' ? load / 5 : load) * (quality / 20))),
    plateTemperature: Math.round(heat),
    ...changeScent(batch.scent, -getPressScentLoss(heat, settings.seconds)),
    tips: TIPS.filter(([loss]) => loss > 0.03).sort((a, b) => b[0] - a[0]).slice(0, 2).map(([, tip]) => tip),
  };
};

/** Доля 0..1: сколько розина вытекает из-под плит на картинке. 1 – самый большой отжим этого пресса */
export const getRosinFlow = (press: Pick<Press, 'loadGrams'>, grams: number): number =>
  grams > 0 ? clamp((grams / (press.loadGrams * 0.33)) ** 0.7, 0.08, 1) : 0;

/** Плиты греются с погрешностью пресса */
export const getPlateHeat = (press: Press, temperature: number, random = Math.random()): number =>
  temperature + (random * 2 - 1) * press.tempError;

export const getStrainName = (id: string): string => findStrain(id)?.name ?? 'Неизвестный сорт';

export const KIND_NAMES: Record<RawKind, string> = {
  flower: 'Сухие цветы', frozen: 'Замороженные цветы', sift: 'Сифт', hash: 'Бабл хэш', live: 'Лайв хэш',
};
export const ROSIN_NAMES: Record<RawKind, string> = {
  flower: 'Розин из цветов', frozen: 'Розин', sift: 'Розин из сифта', hash: 'Хэш-розин', live: 'Лайв розин',
};

export const describeBatch = (batch: RawBatch): string => `${batch.cured === CURE_STEPS ? 'Выдержанные цветы' : KIND_NAMES[getKind(batch)]}${batch.cured && batch.cured < CURE_STEPS ? `, выдержка ${batch.cured} нед.` : ''}${batch.micron ? ` ${batch.micron} мкм` : ''}`;
