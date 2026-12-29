import { useState } from 'react';
import { findStrain, getAllStrains } from '../../config/seeds/registry';
import { findFactor, getFactors, PLANT_NAMES } from '../../data/labText';
import { VARIETY_NAMES } from '../../data/seasons';
import type { PlantVariety } from '../../types/plant';
import { getIdealSetup } from '../../utils/lab';
import type { LabFactor } from '../../utils/lab';
import { Button, Card } from '../UI';
import { Slider } from '../UI/Slider';
import type { ExperimentPlan } from './Experiment';
import { PlantBadge } from './PlantBadge';

const TITLE = 'font-semibold text-surface-800 dark:text-surface-100';
const SELECT = 'mt-2 w-full rounded-lg border border-surface-200 bg-white px-3 py-2.5 text-sm text-surface-800 dark:border-surface-600 dark:bg-surface-900 dark:text-surface-100';
const FIRST_STRAIN = 'tomato-cherny-prince';
const MIN_PLANTS = 2;

export const createPlan = (strainId = FIRST_STRAIN, factor: LabFactor = 'watering'): ExperimentPlan => {
  const strain = findStrain(strainId) ?? findStrain(FIRST_STRAIN)!;
  const base = getIdealSetup(strain);
  return { strain, base, factor, values: findFactor(factor).getStart(base) };
};

/** Свой опыт: культура, что проверяем и чем растения отличаются */
export const PlanForm = ({ plan: first, onStart }: { plan: ExperimentPlan; onStart: (plan: ExperimentPlan) => void }) => {
  const [plan, setPlan] = useState<ExperimentPlan>({ ...first, lesson: undefined });
  const { strain, base, factor, values } = plan;
  const strains = getAllStrains();
  const varieties = [...new Set(strains.map((s) => s.category))];
  const factors = getFactors(strain);
  const info = findFactor(factor);

  // Условия у каждой культуры свои, поэтому вместе с ней меняются и они
  const setStrain = (id: string) => {
    const next = findStrain(id)!;
    setPlan(createPlan(id, getFactors(next).some((f) => f.key === factor) ? factor : 'watering'));
  };
  const setValue = (index: number, value: number) => setPlan({ ...plan, values: values.map((v, i) => (i === index ? value : v)) });

  return (
    <div className="space-y-4">
      <Card>
        <h2 className={TITLE}>Кого растим</h2>
        <div className="mt-2 flex flex-wrap gap-2">
          {varieties.map((key: PlantVariety) => (
            <button key={key} type="button" aria-pressed={strain.category === key} className={`chip ${strain.category === key ? 'chip-active' : ''}`}
              onClick={() => strain.category !== key && setStrain(strains.find((s) => s.category === key)!.id)}>{VARIETY_NAMES[key][0].toUpperCase() + VARIETY_NAMES[key].slice(1)}</button>
          ))}
        </div>
        <select aria-label="Сорт" value={strain.id} onChange={(e) => setStrain(e.target.value)} className={SELECT}>
          {strains.filter((s) => s.category === strain.category).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
        <p className="mt-2 text-xs text-surface-500 dark:text-surface-400">Здесь открыты все сорта. Семена не тратятся.</p>
      </Card>

      <Card>
        <h2 className={TITLE}>Что проверяем</h2>
        <div className="mt-2 flex flex-wrap gap-2">
          {factors.map((f) => (
            <button key={f.key} type="button" aria-pressed={f.key === factor} className={`chip ${f.key === factor ? 'chip-active' : ''}`} onClick={() => setPlan({ ...plan, factor: f.key, values: f.getStart(base) })}>{f.label}</button>
          ))}
        </div>
        <ul className="mt-4 space-y-3">
          {values.map((value, i) => (
            <li key={i} className="flex items-start gap-2">
              <PlantBadge index={i} />
              <div className="min-w-0 flex-1"><Slider label={`Растение ${PLANT_NAMES[i]}`} text={info.format(value)} value={value} min={info.min} max={info.max} step={info.step} onChange={(v) => setValue(i, v)} /></div>
            </li>
          ))}
        </ul>
        {info.getStart(base).length > MIN_PLANTS && <Button size="sm" variant="outline" className="mt-2" onClick={() => setPlan({ ...plan, values: values.length > MIN_PLANTS ? values.slice(0, -1) : [...values, info.getStart(base)[2]] })}>
          {values.length > MIN_PLANTS ? 'Убрать третье растение' : 'Добавить третье растение'}
        </Button>}
      </Card>

      <Card>
        <details>
          <summary className={`cursor-pointer ${TITLE}`}>Остальные условия</summary>
          <p className="mt-1 text-xs text-surface-500 dark:text-surface-400">Одинаковы для всех растений. Сейчас стоят такие, какие любит этот сорт.</p>
          <div className="mt-3 space-y-3">
            {factors.filter((f) => f.key !== factor && !f.isEvent).map((f) => (
              <Slider key={f.key} label={f.label} text={f.format(base[f.key])} value={base[f.key]} min={f.min} max={f.max} step={f.step} onChange={(v) => setPlan({ ...plan, base: { ...base, [f.key]: v } })} />
            ))}
          </div>
        </details>
      </Card>

      <Button className="w-full" size="lg" onClick={() => onStart(plan)}>К опыту</Button>
    </div>
  );
};
