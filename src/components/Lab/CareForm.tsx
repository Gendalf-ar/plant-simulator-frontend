import { useState } from 'react';
import { findStrain } from '../../config/seeds/registry';
import { CARE_IDEAS, CARE_STAGE_HINTS, CARE_STAGE_NAMES, createCare, getDifferences } from '../../data/labCare';
import { findFactor, PLANT_NAMES } from '../../data/labText';
import { CARE_FACTORS, CARE_STAGES, getIdealCare } from '../../utils/lab';
import type { CareStage } from '../../types/plant';
import type { CarePlan } from '../../utils/lab';
import { createPlan } from '../../utils/labPlan';
import { Button, Card } from '../UI';
import { Slider } from '../UI/Slider';
import { CareTable } from './CareTable';
import type { ExperimentPlan } from './Experiment';
import { ModeSwitch } from './ModeSwitch';
import type { LabMode } from './ModeSwitch';
import { StrainPicker } from './StrainPicker';

const TITLE = 'font-semibold text-surface-800 dark:text-surface-100';
const MUTED = 'text-xs text-surface-500 dark:text-surface-400';
const LINK = 'py-2 text-left text-sm text-surface-600 underline underline-offset-2 dark:text-surface-300';

interface CareFormProps {
  plan: ExperimentPlan;
  onStart: (plan: ExperimentPlan) => void;
  /** Перейти к другому виду опыта с тем же сортом */
  onSwitch: (mode: LabMode, strainId: string) => void;
}

/** Два плана ухода: свои условия для ростка, роста и цветения */
export const CareForm = ({ plan: first, onStart, onSwitch }: CareFormProps) => {
  const [strain, setStrain] = useState(first.strain);
  const [plans, setPlans] = useState<CarePlan[]>(first.plans!);
  const [index, setIndex] = useState(0);
  const [stage, setStage] = useState<CareStage>('young');
  const other = 1 - index;
  const care = plans[index][stage];
  const ideal = getIdealCare(strain)[stage];
  const isSame = getDifferences(plans).length === 0;

  const setCare = (change: Partial<CarePlan[CareStage]>) => setPlans(plans.map((p, i) => (i === index ? { ...p, [stage]: { ...p[stage], ...change } } : p)));
  const isEqual = (a: CarePlan[CareStage], b: CarePlan[CareStage]) => CARE_FACTORS.every((key) => a[key] === b[key]);
  // Условия у каждого сорта свои, поэтому вместе с ним меняются и планы
  const pickStrain = (id: string) => {
    const next = findStrain(id)!;
    setStrain(next);
    setPlans(createCare(next));
  };

  return (
    <div className="space-y-4">
      <ModeSwitch mode="care" onSwitch={(mode) => onSwitch(mode, strain.id)} />
      <StrainPicker strain={strain} onChange={pickStrain} />

      <Card>
        <h2 className={TITLE}>С чего начать</h2>
        <p className={`mt-1 ${MUTED}`}>Возьмите готовый вопрос или настройте оба плана сами.</p>
        <ul className="mt-2">
          {CARE_IDEAS.filter((idea) => !idea.isScent || strain.aroma).map((idea) => (
            <li key={idea.id} className="border-b border-surface-100 last:border-0 dark:border-surface-700">
              <button type="button" onClick={() => setPlans(createCare(strain, idea))} className="flex w-full items-center gap-3 py-2.5 text-left text-sm text-surface-700 dark:text-surface-200">
                <span className="min-w-0 flex-1"><b>{idea.label}.</b> {idea.question}</span>
                {JSON.stringify(plans) === JSON.stringify(createCare(strain, idea)) && <span className="shrink-0 text-xs font-bold text-primary-700 dark:text-primary-300">выбран</span>}
              </button>
            </li>
          ))}
        </ul>
      </Card>

      <Card>
        <h2 className={TITLE}>Настроить уход</h2>
        <div className="mt-2 flex gap-2" role="group" aria-label="План">
          {plans.map((_, i) => <button key={i} type="button" aria-pressed={i === index} className={`chip flex-1 justify-center ${i === index ? 'chip-active' : ''}`} onClick={() => setIndex(i)}>План {PLANT_NAMES[i]}</button>)}
        </div>
        <div className="mt-2 flex gap-1.5" role="group" aria-label="Этап">
          {CARE_STAGES.map((key) => <button key={key} type="button" aria-pressed={key === stage} className={`chip flex-1 justify-center !px-1 ${key === stage ? 'chip-active' : ''}`} onClick={() => setStage(key)}>{CARE_STAGE_NAMES[key]}</button>)}
        </div>
        <p className={`mt-2 min-h-[2rem] ${MUTED}`}>{CARE_STAGE_HINTS[stage]}{stage === 'bloom' && strain.floweringType === 'photoperiod' && ' Этот сорт зацветёт, только если свет горит не больше 12 часов.'}</p>
        <div className="mt-3 space-y-3">
          {CARE_FACTORS.map((key) => {
            const { label, format, min, max, step } = findFactor(key);
            return <Slider key={key} label={label} text={format(care[key])} value={care[key]} min={min} max={max} step={step} onChange={(value) => setCare({ [key]: value })} />;
          })}
        </div>
        <div className="mt-2 flex flex-col">
          {!isEqual(care, ideal) && <button type="button" className={LINK} onClick={() => setCare(ideal)}>Поставить, как любит сорт</button>}
          {!isEqual(care, plans[other][stage]) && <button type="button" className={LINK} onClick={() => setCare(plans[other][stage])}>Сделать этот этап, как в плане {PLANT_NAMES[other]}</button>}
        </div>
      </Card>

      <Card>
        <h2 className={TITLE}>Чем отличаются планы</h2>
        <div className="mt-2">{isSame ? <p className="text-sm text-surface-700 dark:text-surface-200" role="status">Пока ничем. Измените что-нибудь в одном из них.</p> : <CareTable plans={plans} />}</div>
      </Card>

      <Button className="w-full" size="lg" disabled={isSame} onClick={() => onStart({ ...createPlan(strain.id), plans, isScent: CARE_IDEAS.some((idea) => idea.isScent && JSON.stringify(plans) === JSON.stringify(createCare(strain, idea))) })}>К опыту</Button>
    </div>
  );
};
