import type { SeedStrain } from '../config/seeds/types';
import { findFactor } from '../data/labText';
import type { CareMistake, MistakeKind } from '../types/plant';
import { getIdealCare, runCare } from './lab';
import type { CareFactor, CarePlan } from './lab';

const FACTORS: Record<MistakeKind, CareFactor> = { hot: 'temperature', cold: 'temperature', damp: 'humidity', arid: 'humidity', hungry: 'feed', salty: 'feed', flooded: 'watering', dry: 'watering' };

/** Меньше этого в лаборатории не видно */
const MIN_LOSS = 4;
const MIN_DELAY = 0.12;
/** Растение без ошибки должно быть лучше хотя бы на столько */
const MIN_GAIN = 8;

/** Чем заменить ошибку в опыте: от мягкого к сильному */
const getValues = ({ kind, amount }: CareMistake, { idealConditions: ideal }: SeedStrain): number[] => {
  const { min, max, step } = findFactor(FACTORS[kind]);
  const grow = (from: number, direction: 1 | -1) => Array.from({ length: 8 }, (_, i) => {
    const value = from + direction * (amount + i * step);
    return Math.min(max, Math.max(min, min + Math.round((value - min) / step) * step));
  });
  switch (kind) {
    case 'hot': return grow(ideal.tempMax, 1);
    case 'cold': return grow(ideal.tempMin, -1);
    case 'damp': return grow(ideal.humidityMax, 1);
    case 'arid': return grow(ideal.humidityMin, -1);
    case 'hungry': return [50, 25, 0];
    case 'salty': return [150, 200, 250, 300];
    case 'flooded': return [3, 2, 1];
    case 'dry': return [6, 8, 10, 14, 20];
  }
};

const put = (care: CarePlan, { stage, kind }: CareMistake, value: number): CarePlan => ({ ...care, [stage]: { ...care[stage], [FACTORS[kind]]: value } });

export interface Review {
  /** Уход с ошибками и он же без главной */
  plans: [CarePlan, CarePlan];
  /** Что исправлено у второго растения */
  fixed: CareMistake[];
  /** Остальные ошибки: они есть у обоих */
  rest: CareMistake[];
}

/** Собирает опыт из ошибок, которые были в саду. null – в лаборатории их вред незаметен */
export const buildReview = (strain: SeedStrain, mistakes: CareMistake[]): Review | null => {
  const ideal = getIdealCare(strain);
  const best = runCare(strain, ideal);
  const isHarmful = (care: CarePlan) => {
    const run = runCare(strain, care);
    return best.harvest - run.harvest >= MIN_LOSS || run.days >= best.days * (1 + MIN_DELAY);
  };
  const seen = new Set<string>();
  const real = mistakes.flatMap((mistake) => {
    // И пересушили, и залили: в опыте у этапа одно расписание полива, берём то, что навредило сильнее
    const place = mistake.stage + FACTORS[mistake.kind];
    if (seen.has(place)) return [];
    const value = getValues(mistake, strain).find((v) => isHarmful(put(ideal, mistake, v)));
    if (value === undefined) return [];
    seen.add(place);
    return [{ mistake, value }];
  });
  if (real.length === 0) return null;

  const build = (list: typeof real) => list.reduce((care, { mistake, value }) => put(care, mistake, value), ideal);
  const bad = build(real);
  const { harvest } = runCare(strain, bad);
  // Если одной правки мало, чтобы растение ожило, исправляем и следующую ошибку
  let count = 1;
  while (count < real.length && runCare(strain, build(real.slice(count))).harvest < harvest + MIN_GAIN) count += 1;
  return { plans: [bad, build(real.slice(count))], fixed: real.slice(0, count).map((r) => r.mistake), rest: real.slice(count).map((r) => r.mistake) };
};
