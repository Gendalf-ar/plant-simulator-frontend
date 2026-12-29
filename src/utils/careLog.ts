import type { SeedStrain } from '../config/seeds/types';
import type { CareLog, CareMistake, CareStage, MistakeKind, PlantState } from '../types/plant';
import { FLOOD_LIMIT, isDead } from './flooding';
import { getCareStage } from './lifeStage';
import { getFeedScore, getFeedState } from './nutrition';

/** Порядок сумм в записи этапа. days – прожитые дни, time – все дни, вместе со сном */
const SUMS = ['days', 'time', 'hot', 'cold', 'damp', 'arid', 'hungry', 'salty', 'flooded', 'dry'] as const;
type Sums = Record<(typeof SUMS)[number], number>;

const HUNGRY_BELOW = 0.6;
const DRY_BELOW = 10;

const over = (value: number, max: number) => Math.max(0, value - max);

/** Добавляет к записи этапа то, что было не так за последний шаг. lived – прожитые дни, time – прошедшие */
export const addCareLog = (log: CareLog | undefined, lived: number, time: number, plant: PlantState, { idealConditions: ideal }: SeedStrain): CareLog | undefined => {
  if (time <= 0) return log;
  const stage = getCareStage(plant.stage);
  const isSeed = plant.stage === 'seed';
  const now: Sums = {
    days: lived, time,
    hot: lived * over(plant.temperature, ideal.tempMax), cold: lived * over(ideal.tempMin, plant.temperature),
    damp: lived * over(plant.humidity, ideal.humidityMax), arid: lived * over(ideal.humidityMin, plant.humidity),
    hungry: !isSeed && getFeedScore(plant) < HUNGRY_BELOW ? lived : 0,
    salty: getFeedState(plant) === 'burn' ? lived : 0,
    flooded: (plant.flood ?? 0) > FLOOD_LIMIT ? lived : 0,
    dry: plant.waterLevel < DRY_BELOW ? time : 0,
  };
  const old = log?.[stage];
  return { ...log, [stage]: SUMS.map((key, i) => Number(((old?.[i] ?? 0) + now[key]).toFixed(4))) };
};

/** Во сколько раз ошибка заметна: 1 – испортила весь этап */
const WEIGHTS: Record<MistakeKind, number> = { hot: 1 / 8, cold: 1 / 8, damp: 1 / 25, arid: 1 / 25, hungry: 0.8, salty: 1, flooded: 1.5, dry: 0.8 };
const MIN_WEIGHT = 0.2;
const MAX_MISTAKES = 4;
const STAGES: CareStage[] = ['bloom', 'growth', 'young'];

/** Что в уходе было не так, от главного к мелочам. Пусто – ошибок не было или растение посажено до того, как появились записи */
export const findMistakes = (plant: Pick<PlantState, 'careLog' | 'health' | 'stage'>): CareMistake[] => {
  const found = STAGES.flatMap((stage) => {
    const sums = plant.careLog?.[stage];
    if (!sums) return [];
    const get = (key: keyof Sums) => sums[SUMS.indexOf(key)];
    return (Object.keys(WEIGHTS) as MistakeKind[])
      // Росток ещё живёт запасами земли, голод ему не страшен
      .filter((kind) => !(kind === 'hungry' && stage === 'young'))
      .map((kind) => {
        const days = get(kind === 'dry' ? 'time' : 'days');
        const amount = days > 0 ? get(kind) / days : 0;
        return { stage, kind, amount: Number(amount.toFixed(1)), weight: amount * WEIGHTS[kind] };
      });
  });
  // Погубить растение в саду может только перелив, поэтому у погибшего он всегда главный
  if (isDead(plant)) {
    const stage = getCareStage(plant.stage);
    const flood = found.find((m) => m.stage === stage && m.kind === 'flooded');
    if (flood) flood.weight = Infinity;
    else found.push({ stage, kind: 'flooded', amount: 1, weight: Infinity });
  }
  return found.filter(({ weight }) => weight >= MIN_WEIGHT).sort((a, b) => b.weight - a.weight).slice(0, MAX_MISTAKES).map(({ stage, kind, amount }) => ({ stage, kind, amount }));
};

const KINDS = Object.keys(WEIGHTS);

/** Ошибки в адресе страницы: разбор откроется и после перезагрузки */
export const encodeReview = (strainId: string, mistakes: CareMistake[]): string => [strainId, ...mistakes.map(({ stage, kind, amount }) => `${stage}.${kind}.${Math.round(amount * 10)}`)].join('~');
export const decodeReview = (code: string | null): { strainId: string; mistakes: CareMistake[] } | null => {
  const [strainId, ...parts] = code?.split('~') ?? [];
  const mistakes = parts.map((part): CareMistake | null => {
    const [stage, kind, amount] = part.split('.');
    return STAGES.includes(stage as CareStage) && KINDS.includes(kind) && /^\d{1,4}$/.test(amount ?? '') ? { stage: stage as CareStage, kind: kind as MistakeKind, amount: Number(amount) / 10 } : null;
  });
  return strainId && mistakes.length > 0 && mistakes.length <= MAX_MISTAKES && mistakes.every((m) => m !== null) ? { strainId, mistakes: mistakes as CareMistake[] } : null;
};
