import { useMemo } from 'react';
import { findStrain } from '../../config/seeds/registry';
import { MISTAKES } from '../../data/careMistakes';
import { CARE_STAGE_NAMES } from '../../data/labCare';
import type { CareMistake } from '../../types/plant';
import { createPlan } from '../../utils/labPlan';
import { buildReview } from '../../utils/labReview';
import { Button, Card } from '../UI';
import { Experiment } from './Experiment';
import type { ExperimentPlan } from './Experiment';

const TEXT = 'text-sm text-surface-700 dark:text-surface-200';
const LABELS = ['Как было у вас', 'Без ошибки'];

const describe = ({ stage, kind }: CareMistake) => `${CARE_STAGE_NAMES[stage]}: ${MISTAKES[kind].title}`;

interface ReviewProps {
  strainId: string;
  mistakes: CareMistake[];
  onBack: () => void;
  onChange: (plan: ExperimentPlan) => void;
}

/** Разбор урожая: рядом растут растение с ошибками из сада и такое же без главной из них */
export const Review = ({ strainId, mistakes, onBack, onChange }: ReviewProps) => {
  const strain = findStrain(strainId);
  const review = useMemo(() => (strain ? buildReview(strain, mistakes) : null), [strain, mistakes]);
  const plan = useMemo(() => (strain && review ? { ...createPlan(strain.id), plans: review.plans } : null), [strain, review]);
  if (!review || !plan) {
    return (
      <Card>
        <p className={TEXT} role="status">{strain ? 'Ошибки были слишком малы: в лаборатории с такими условиями растёт почти как в идеальных.' : 'Такого сорта больше нет, разобрать урожай не получится.'}</p>
        <Button className="mt-3 w-full" onClick={onBack}>В лабораторию</Button>
      </Card>
    );
  }
  return (
    <div className="space-y-4">
      <Card>
        <h2 className="font-semibold text-surface-800 dark:text-surface-100">{review.fixed.length > 1 ? 'Главные ошибки' : 'Главная ошибка'}</h2>
        <ul className="mt-1 space-y-2">
          {review.fixed.map((m) => <li key={m.stage + m.kind} className={TEXT}><b>{describe(m)}.</b> {MISTAKES[m.kind].advice}</li>)}
        </ul>
        {review.rest.length > 0 && <p className="mt-2 text-xs text-surface-500 dark:text-surface-400">Было и другое, у обоих растений это осталось. {review.rest.map(describe).join('. ')}.</p>}
      </Card>
      <Experiment plan={plan} labels={LABELS} onBack={onBack} onChange={() => onChange(plan)} />
    </div>
  );
};
