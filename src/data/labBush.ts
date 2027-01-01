import type { SeedStrain } from '../config/seeds/types';
import type { PlantNature } from '../types/plant';
import { getIdealSetup, runLab } from '../utils/lab';
import type { LabSetup } from '../utils/lab';
import { formatNature, NATURE_TRAITS } from '../utils/nature';
import { findFactor, getFactors } from './labText';

/** Куст в опыте, где сравнивают характер. Без nature это обычное растение */
export interface LabBush {
  name: string;
  nature?: PlantNature;
  /** Сорт, на чьих корнях растёт куст */
  rootId?: string;
}

export const BUSH_QUESTION = 'Какой куст даст больше урожая?';
export const GRAFT_QUESTION = 'На чьих корнях урожай будет больше?';

/** Испытания для клонов: в них видно, чего стоит каждая черта */
export const TRIALS: { id: string; label: string; getSetup: (strain: SeedStrain) => Partial<LabSetup> }[] = [
  { id: 'good', label: 'Хороший уход', getSetup: () => ({}) },
  { id: 'heat', label: 'Жара', getSetup: ({ idealConditions }) => ({ temperature: Math.min(42, idealConditions.tempMax + 6) }) },
  { id: 'cold', label: 'Холод', getSetup: ({ idealConditions }) => ({ temperature: Math.max(8, idealConditions.tempMin - 6) }) },
  { id: 'dry', label: 'Редкий полив', getSetup: () => ({ watering: 6 }) },
  { id: 'poor', label: 'Мало удобрений', getSetup: () => ({ feed: 25 }) },
];

export const createTrial = (strain: SeedStrain, id: string): LabSetup => ({ ...getIdealSetup(strain), ...TRIALS.find((t) => t.id === id)?.getSetup(strain) });

/** Чем условия отличаются от тех, что любит сорт. Без точки в конце */
export const describeTrial = (strain: SeedStrain, setup: LabSetup): string => {
  const ideal = getIdealSetup(strain);
  const changed = getFactors(strain).filter(({ key }) => setup[key] !== ideal[key]).map(({ key, label }) => `${label.toLowerCase()} ${findFactor(key).format(setup[key])}`);
  return changed.length ? changed.join(', ').replace(/\.$/, '') : 'такие, какие любит сорт';
};

export const describeBush = ({ nature }: LabBush): string => (nature && formatNature(nature)) || 'без отличий';

/** Что дала одна черта, если всё остальное как у обычного растения */
export interface TraitEffect { text: string; result: string }

/** Каждую черту проверяем отдельно, иначе не понять, какая из них решила дело */
export const explainBush = (strain: SeedStrain, setup: LabSetup, nature: PlantNature): TraitEffect[] => {
  const none: PlantNature = { crop: 0, speed: 0, hardy: 0, thrift: 0 };
  const plain = runLab(strain, setup, [], undefined, none);
  return NATURE_TRAITS.filter(({ key }) => nature[key]).map(({ key }) => {
    const only = { ...none, [key]: nature[key] };
    const run = runLab(strain, setup, [], undefined, only);
    const gain = run.harvest - plain.harvest;
    const days = Math.round(run.days - plain.days);
    const isAlive = run.outcome === 'ripe';
    const wasAlive = plain.outcome === 'ripe';
    const result = isAlive && !wasAlive ? 'только поэтому дожил до урожая'
      : !isAlive && wasAlive ? 'из-за этого остался без урожая'
        : !isAlive ? 'не спасло'
          : [gain && `${gain > 0 ? 'плюс' : 'минус'} ${Math.abs(gain)}% урожая`, days && `${days < 0 ? 'быстрее' : 'дольше'} на ${Math.abs(days)} дн.`].filter(Boolean).join(', ') || 'здесь не пригодилось';
    return { text: formatNature(only), result };
  });
};
