import { findStrain, isGameStrain } from '../config/seeds/registry';
import { CARE_QUESTION, getDifferences } from '../data/labCare';
import { getLabStars, MAX_STARS } from '../data/labWeeks';
import type { LabWeek } from '../data/labWeeks';
import { findFactor, getFactors, LAB_FACTORS, PLANT_NAMES } from '../data/labText';
import type { ExperimentPlan } from '../components/Lab/Experiment';
import type { SeedStrain } from '../config/seeds/types';
import { CARE_FACTORS, CARE_STAGES, getIdealCare, getIdealSetup } from './lab';
import type { CarePlan, LabFactor, LabSetup } from './lab';

/** Опыт в ссылке. Telegram пропускает не больше 64 знаков вместе с пометкой e_ */
export const MAX_CODE = 62;
/** Значение, которое любит сам сорт */
const IDEAL = '_';

/** Номер деления ползунка одним знаком */
const pack = (factor: LabFactor, value: number, ideal: number): string => {
  if (value === ideal) return IDEAL;
  const { min, step } = findFactor(factor);
  return Math.round((value - min) / step).toString(36);
};
const unpack = (factor: LabFactor, mark: string, ideal: number): number | null => {
  if (mark === IDEAL) return ideal;
  const { min, max, step } = findFactor(factor);
  const value = Number((min + parseInt(mark, 36) * step).toFixed(1));
  return value <= max ? value : null;
};

/** Два плана ухода: по знаку на каждое условие каждого этапа */
const CARE_PLANS = 2;
const CARE_LENGTH = CARE_PLANS * CARE_STAGES.length * CARE_FACTORS.length;
/** С этой буквы начинается ссылка на уход по этапам */
const CARE_MARK = 'p';

export const encodeCare = (strain: SeedStrain, plans: CarePlan[]): string => {
  const ideal = getIdealCare(strain);
  return plans.flatMap((plan) => CARE_STAGES.flatMap((stage) => CARE_FACTORS.map((key) => pack(key, plan[stage][key], ideal[stage][key])))).join('');
};
export const decodeCare = (strain: SeedStrain, code: string): CarePlan[] | null => {
  if (code.length !== CARE_LENGTH || !/^[0-9a-z_]+$/.test(code)) return null;
  const ideal = getIdealCare(strain);
  const marks = [...code];
  const plans = Array.from({ length: CARE_PLANS }, () => Object.fromEntries(CARE_STAGES.map((stage) =>
    [stage, Object.fromEntries(CARE_FACTORS.map((key) => [key, unpack(key, marks.shift()!, ideal[stage][key])]))])) as CarePlan);
  return plans.some((plan) => CARE_STAGES.some((stage) => CARE_FACTORS.some((key) => plan[stage][key] === null))) ? null : plans;
};

/** Код опыта для ссылки: что проверяем, условия и сорт. null – сорт или клон есть только у самого игрока */
export const encodePlan = ({ strain, base, factor, values, plans, bushes }: ExperimentPlan): string | null => {
  if (bushes || !isGameStrain(strain.id)) return null;
  if (plans) {
    const care = CARE_MARK + encodeCare(strain, plans) + strain.id;
    return care.length <= MAX_CODE ? care : null;
  }
  const ideal = getIdealSetup(strain);
  const code = [
    LAB_FACTORS.findIndex((f) => f.key === factor), values.length,
    ...values.map((value) => pack(factor, value, ideal[factor])), ...LAB_FACTORS.map(({ key }) => pack(key, base[key], ideal[key])), strain.id,
  ].join('');
  return code.length <= MAX_CODE ? code : null;
};

/** Опыт из ссылки. Её мог набрать кто угодно, поэтому всё непонятное – null */
export const decodePlan = (code: string | null): ExperimentPlan | null => {
  if (code?.startsWith(CARE_MARK)) {
    const found = findStrain(code.slice(1 + CARE_LENGTH));
    const plans = found && isGameStrain(found.id) ? decodeCare(found, code.slice(1, 1 + CARE_LENGTH)) : null;
    return found && plans ? { strain: found, base: getIdealSetup(found), factor: 'watering', values: [], plans } : null;
  }
  const parts = /^(\d)([23])([0-9a-z_]+?)$/.exec(code?.slice(0, 2 + 3 + LAB_FACTORS.length) ?? '');
  if (!code || !parts) return null;
  const count = Number(parts[2]);
  const start = 2 + count;
  const strain = findStrain(code.slice(start + LAB_FACTORS.length));
  if (!strain || !isGameStrain(strain.id)) return null;
  const info = getFactors(strain).find((f) => f === LAB_FACTORS[Number(parts[1])]);
  if (!info) return null;
  const ideal = getIdealSetup(strain);
  const values = [...code.slice(2, start)].map((mark) => unpack(info.key, mark, ideal[info.key]));
  const conditions = LAB_FACTORS.map(({ key }, i) => [key, unpack(key, code[start + i], ideal[key])] as const);
  if (values.includes(null) || conditions.some(([, value]) => value === null)) return null;
  return { strain, base: Object.fromEntries(conditions) as unknown as LabSetup, factor: info.key, values: values as number[] };
};

/** Выше этого расти уже некуда, и звать «вырасти лучше» нечестно */
const TOP_HARVEST = 95;

/** Сообщение другу. Кто победил, в нём не сказано: пусть угадает */
export const describeShared = ({ strain, factor, values, plans }: ExperimentPlan, best: number): string => {
  const { question, format } = findFactor(factor);
  return [
    `🔬 ${plans ? CARE_QUESTION : question} ${strain.name}`,
    ...(plans ? [`Два плана на всю жизнь растения. Отличаются: ${getDifferences(plans).map((key) => findFactor(key).label.toLowerCase()).join(', ')}`] : values.map((value, i) => `${PLANT_NAMES[i]} – ${format(value)}`)),
    best > 0 ? `У меня лучший дал ${best}% урожая. Угадаешь, какой?${best < TOP_HARVEST ? ' А вырастишь лучше?' : ''}` : 'У меня урожая не дал ни один. А у тебя получится?',
  ].join('\n');
};

/** Приглашение в опыт недели: какая неделя и сколько вырастил друг */
export const encodeWeek = (week: number, harvest: number): string => `weekly-${week}-${String(harvest).padStart(4, '0')}`;
export const decodeWeek = (code: string | null): { week: number; harvest: number } | null => {
  const parts = /^weekly-(\d{4})-(\d{4})$/.exec(code ?? '');
  return parts && Number(parts[2]) <= 100 ? { week: Number(parts[1]), harvest: Number(parts[2]) } : null;
};
export const describeWeek = (task: LabWeek, best: number): string =>
  `🔬 Опыт недели: ${task.title.toLowerCase()}\n${task.story}\nУ меня ${best}% урожая. ${getLabStars(best, task) === MAX_STARS ? 'Сможешь так же?' : 'Сможешь лучше?'}`;
