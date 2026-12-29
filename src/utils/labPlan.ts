import type { ExperimentPlan } from '../components/Lab/Experiment';
import { findStrain } from '../config/seeds/registry';
import { createCare } from '../data/labCare';
import { findFactor } from '../data/labText';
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
