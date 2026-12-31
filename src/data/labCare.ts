import type { SeedStrain } from '../config/seeds/types';
import { CARE_FACTORS, CARE_STAGES, getIdealCare, runCare } from '../utils/lab';
import type { CareStage } from '../types/plant';
import type { CareFactor, CarePlan } from '../utils/lab';

export const CARE_STAGE_NAMES: Record<CareStage, string> = { young: 'Росток', growth: 'Рост', bloom: 'Цветение' };
export const CARE_STAGE_HINTS: Record<CareStage, string> = {
  young: 'От семени до первых настоящих листьев. Корни маленькие, пьют и едят мало.',
  growth: 'Растение набирает листья и с каждым днём пьёт больше.',
  bloom: 'От первых цветков до урожая. Воды и еды нужно больше всего.',
};

export const CARE_QUESTION = 'Какой уход лучше?';

type StageValues = [number, number, number];

interface CareIdea {
  id: string;
  label: string;
  question: string;
  factor: CareFactor;
  /** Значения для ростка, роста и цветения у А и Б. null – как любит сорт */
  plans: [(number | null)[], (number | null)[]];
  /** Вопрос о запахе: он есть только у канны */
  isScent?: true;
}

/** Вопросы, с которых интересно начать. Остальное в обоих планах такое, какое любит сорт */
export const CARE_IDEAS: CareIdea[] = [
  { id: 'watering', label: 'Редкий полив', question: 'Кто дольше обойдётся без воды: росток или цветущее растение?', factor: 'watering', plans: [[10, null, null], [null, null, 10]] },
  { id: 'damp', label: 'Сырой воздух', question: 'Когда сырой воздух опаснее: у ростка или на цветении?', factor: 'humidity', plans: [[90, null, null], [null, null, 90]] },
  { id: 'feed', label: 'Питание', question: 'Когда без удобрения можно обойтись?', factor: 'feed', plans: [[0, null, null], [null, null, 0]] },
  { id: 'cold', label: 'Холод', question: 'Когда холод отнимет больше: в начале или в конце?', factor: 'temperature', plans: [[16, null, null], [null, null, 16]] },
  { id: 'warm', label: 'Тепло и запах', question: 'Когда тепло отнимает запах: пока куст растёт или на цветении?', factor: 'temperature', plans: [[null, 28, null], [null, null, 28]], isScent: true },
];

const applyIdea = (strain: SeedStrain, factor: CareFactor, values: (number | null)[]): CarePlan => {
  const ideal = getIdealCare(strain);
  return Object.fromEntries(CARE_STAGES.map((stage, i) => [stage, { ...ideal[stage], [factor]: values[i] ?? ideal[stage][factor] }])) as CarePlan;
};
export const createCare = (strain: SeedStrain, { factor, plans }: CareIdea = CARE_IDEAS[0]): CarePlan[] => plans.map((values) => applyIdea(strain, factor, values));

/** Что в планах разное */
export const getDifferences = (plans: CarePlan[]): CareFactor[] =>
  CARE_FACTORS.filter((factor) => CARE_STAGES.some((stage) => plans.some((plan) => plan[stage][factor] !== plans[0][stage][factor])));

export const getStageValues = (plan: CarePlan, factor: CareFactor): StageValues => [plan.young[factor], plan.growth[factor], plan.bloom[factor]];

export interface WeakSpot {
  stage: CareStage;
  factor: CareFactor;
  /** Сколько урожая отнимает одна эта ошибка, в процентах */
  loss: number;
  /** На сколько дней дольше из-за неё расти */
  delay: number;
}

const MIN_LOSS = 4;
const MIN_DELAY = 0.12;
const MAX_SPOTS = 3;

/** Что в уходе вредит. Каждое условие проверяем отдельно: всё остальное идеально, а оно такое, как у игрока */
export const findWeakSpots = (strain: SeedStrain, plan: CarePlan): WeakSpot[] => {
  const ideal = getIdealCare(strain);
  const best = runCare(strain, ideal);
  return CARE_STAGES.flatMap((stage) => CARE_FACTORS.filter((factor) => plan[stage][factor] !== ideal[stage][factor]).map((factor): WeakSpot => {
    const run = runCare(strain, { ...ideal, [stage]: { ...ideal[stage], [factor]: plan[stage][factor] } });
    return { stage, factor, loss: best.harvest - run.harvest, delay: run.harvest > 0 ? Math.round(run.days - best.days) : 0 };
  }))
    .filter(({ loss, delay }) => loss >= MIN_LOSS || delay >= Math.max(1, best.days * MIN_DELAY))
    .sort((a, b) => b.loss - a.loss || b.delay - a.delay)
    .slice(0, MAX_SPOTS);
};
