import { EQUIPMENT_SHOP } from '../config/equipment';
import { FREE_RACK } from '../config/equipment/presses';
import { getTraitEffects } from '../config/seeds/genetics';
import { SEED_STRAINS } from '../config/seeds';
import type { SeedStrain } from '../config/seeds/types';
import type { Press, PressBag } from '../types/equipment';

/** Урожай конопли, оставленный для переработки */
export interface RawBatch {
  id: string;
  strainId: string;
  quality: number;
  grams: number;
  /** Сколько стоил бы свежий урожай такого веса */
  value: number;
  /** Когда высохнет */
  readyAt: number;
}

export interface RosinJar {
  id: string;
  strainId: string;
  quality: number;
  grams: number;
  coins: number;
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
  /** Лучше всех прежних отжимов этого сорта */
  isBest: boolean;
}

export const LIMITS = {
  temperature: { min: 60, max: 120, step: 1 },
  seconds: { min: 30, max: 240, step: 5 },
  tons: { min: 0.5, step: 0.5 },
  grams: { min: 3 },
} as const;
export const MAX_BATCHES = 20;
export const MAX_JARS = 40;

/** Сухие цветы дороже свежих */
const DRY_BONUS = 1.1;
/** Во столько раз розин из идеального отжима дороже свежего урожая */
const ROSIN_BONUS = 1.9;

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
const round1 = (value: number) => Math.round(value * 10) / 10;

/** Число 0..1, постоянное для сорта и признака */
const hash = (text: string): number => {
  let h = 2166136261;
  for (const char of text) h = Math.imul(h ^ char.charCodeAt(0), 16777619);
  h = Math.imul(h ^ (h >>> 15), 2246822507);
  return ((h ^ (h >>> 13)) >>> 0) / 4294967296;
};

/** Лучшие настройки сорта. Игрок находит их пробами, в игре они не показываются */
export const getSweetSpot = (strainId: string) => ({
  temperature: Math.round(80 + hash(`${strainId}:temperature`) * 20),
  seconds: Math.round(70 + hash(`${strainId}:seconds`) * 90),
  tonsPerGram: 0.22 + hash(`${strainId}:tons`) * 0.08,
  yieldPercent: 17 + hash(`${strainId}:yield`) * 5,
});

/** Вес сухих цветов с одного растения */
export const getHarvestGrams = (strain: SeedStrain, quality: number): number =>
  Math.max(5, Math.round(30 * (strain.growth / 480) ** 0.4 * getTraitEffects(strain.genes).crop * (0.4 + 0.6 * (quality / 100))));

export const getDryValue = (batch: RawBatch): number => Math.round(batch.value * DRY_BONUS);
export const isDry = (batch: RawBatch, nowMs: number): boolean => batch.readyAt <= nowMs;

/** Лучшая сушилка из инвентаря или верёвка */
export const getRack = (inventory: { id: string; quantity: number }[]) =>
  EQUIPMENT_SHOP.dryingRacks.find((rack) => inventory.some((i) => i.id === rack.id && i.quantity > 0)) ?? FREE_RACK;

// Чем мельче сетка, тем чище розин и тем меньше его проходит
const BAGS: Record<PressBag['micron'], { yield: number; quality: number }> = {
  120: { yield: 1, quality: 0.95 },
  75: { yield: 0.94, quality: 1 },
  50: { yield: 0.78, quality: 1 },
  25: { yield: 0.55, quality: 1 },
};

/** Считает отжим. heat – настоящая температура плит */
export const calculatePress = (batch: Pick<RawBatch, 'strainId' | 'quality' | 'grams' | 'value'>, load: number, settings: PressSettings, heat: number): Omit<PressResult, 'isBest'> => {
  const spot = getSweetSpot(batch.strainId);
  const bag = BAGS[settings.micron];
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
    [lost.cold, 'Плиты холодноваты: часть розина осталась в цветах.'],
    [lost.short, 'Цветам не хватило времени прогреться и отдать розин.'],
    [lost.weak, 'Давления мало для такой порции.'],
    [spoiled.hot, 'Слишком горячо: розина больше, но вкус хуже.'],
    [spoiled.long, 'Передержали: розин потемнел.'],
    [torn ? 1 : spoiled.crushed, torn ? 'Мешок порвался: давление слишком большое для такой порции.' : 'Давления многовато: в розин попало растение.'],
  ];
  return {
    quality,
    yieldPercent,
    grams,
    coins: Math.max(1, Math.round(value * ROSIN_BONUS * yieldShare * cleanShare)),
    exp: Math.max(1, Math.round((load / 5) * (quality / 20))),
    plateTemperature: Math.round(heat),
    tips: TIPS.filter(([loss]) => loss > 0.03).sort((a, b) => b[0] - a[0]).slice(0, 2).map(([, tip]) => tip),
  };
};

/** Плиты греются с погрешностью пресса */
export const getPlateHeat = (press: Press, temperature: number, random = Math.random()): number =>
  temperature + (random * 2 - 1) * press.tempError;

export const getStrainName = (id: string): string => SEED_STRAINS.find((s) => s.id === id)?.name ?? 'Неизвестный сорт';
