import type { ExperimentPlan } from '../components/Lab/Experiment';
import { findStrain, getAllStrains } from '../config/seeds/registry';
import type { SeedStrain } from '../config/seeds/types';
import { createTrial } from '../data/labBush';
import type { LabBush } from '../data/labBush';
import type { Discovery } from '../data/labBook';
import { CARE_IDEAS, createCare } from '../data/labCare';
import { findFactor } from '../data/labText';
import { getGraftNature } from './graft';
import { getIdealSetup } from './lab';
import type { LabFactor } from './lab';

const FIRST_STRAIN = 'tomato-cherny-prince';

/** Опыт с одним условием: значения, с которых интересно начать */
export const createPlan = (strainId = FIRST_STRAIN, factor: LabFactor = 'watering'): ExperimentPlan => {
  const strain = findStrain(strainId) ?? findStrain(FIRST_STRAIN)!;
  const base = getIdealSetup(strain);
  return { strain, base, factor, values: findFactor(factor).getStart(base) };
};

/** Опыт с двумя планами ухода */
export const createCarePlan = (strainId?: string): ExperimentPlan => {
  const plan = createPlan(strainId);
  return { ...plan, plans: createCare(plan.strain) };
};

/** Обычное растение сорта. У сорта, который улучшили отбором, оно уже с прибавкой */
export const getOrdinaryBush = ({ own }: SeedStrain): LabBush => ({ name: 'Обычное семя', nature: own?.bred });

/** Клоны против обычного растения в одинаковых условиях */
export const createBushPlan = (strain: SeedStrain, bushes: LabBush[] = []): ExperimentPlan =>
  ({ strain, base: createTrial(strain, 'good'), factor: 'watering', values: [], bushes });

/** Прививка: своё растение против того же сорта на чужих корнях. Отбор куст сохраняет и на них */
export const createGraftPlan = (strain: SeedStrain, roots: SeedStrain[] = []): ExperimentPlan => {
  const bred = strain.own?.bred;
  const join = (root: SeedStrain) => {
    const nature = getGraftNature(strain, root);
    return bred ? { crop: nature.crop + bred.crop, speed: nature.speed + bred.speed, hardy: nature.hardy + bred.hardy, thrift: nature.thrift + bred.thrift } : nature;
  };
  return {
    ...createBushPlan(strain, [{ name: 'Свои корни', nature: bred }, ...roots.map((root) => ({ name: `Корни: ${root.name}`, nature: join(root), rootId: root.id }))]),
    isGraft: true,
  };
};

/** Опыт из книги открытий. Проверять закон нужно на другом сорте, поэтому тот, на котором его увидели, заменяем похожим */
export const createBookPlan = ({ strainId, factor, idea, values, isScent }: Discovery, seen?: string): ExperimentPlan => {
  const main = findStrain(strainId)!;
  const getGap = (strain: typeof main) => Math.abs(strain.growthMinutes - main.growthMinutes);
  const twins = getAllStrains().filter((s) => s.id !== seen && s.category === main.category && s.floweringType === main.floweringType);
  const { id } = seen === strainId ? twins.reduce((a, b) => (getGap(b) < getGap(a) ? b : a)) : main;
  if (!idea) return { ...createPlan(id, factor), ...(values && { values }), isScent };
  const plan = createCarePlan(id);
  return { ...plan, plans: createCare(plan.strain, CARE_IDEAS.find((i) => i.id === idea)), isScent };
};
