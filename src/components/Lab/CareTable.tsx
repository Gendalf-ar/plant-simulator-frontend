import { CARE_STAGE_NAMES, getDifferences, getStageValues } from '../../data/labCare';
import { findFactor } from '../../data/labText';
import { CARE_STAGES } from '../../utils/lab';
import type { CarePlan } from '../../utils/lab';
import { PlantBadge } from './PlantBadge';

/** Чем отличаются планы ухода: только то, что в них разное */
export const CareTable = ({ plans }: { plans: CarePlan[] }) => (
  <div className="space-y-3">
    {getDifferences(plans).map((factor) => {
      const { label, format } = findFactor(factor);
      return (
        <table key={factor} className="w-full table-fixed text-xs text-surface-700 dark:text-surface-200">
          <caption className="pb-1 text-left text-sm font-medium text-surface-800 dark:text-surface-100">{label}</caption>
          <thead>
            <tr className="text-surface-500 dark:text-surface-400">
              <td className="w-8" />
              {CARE_STAGES.map((stage) => <th key={stage} scope="col" className="pb-1 text-left font-normal">{CARE_STAGE_NAMES[stage]}</th>)}
            </tr>
          </thead>
          <tbody>
            {plans.map((plan, i) => (
              <tr key={i} className="border-t border-surface-100 align-top dark:border-surface-700">
                <th scope="row" className="py-1.5 text-left"><PlantBadge index={i} /></th>
                {getStageValues(plan, factor).map((value, s) => (
                  <td key={CARE_STAGES[s]} className={`py-2 pr-1 text-[11px] leading-snug min-[360px]:text-xs ${plans.some((other) => other[CARE_STAGES[s]][factor] !== value) ? 'font-bold' : ''}`}>{format(value)}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      );
    })}
  </div>
);
