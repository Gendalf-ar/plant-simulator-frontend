import { findStrain } from '../../config/seeds/registry';
import type { PlantState } from '../../types/plant';
import { isDead } from '../../utils/flooding';
import { getTake } from '../../utils/graft';
import { getHealingProblem, getRealNature } from '../../utils/graftText';
import { NatureTraits } from './NatureTraits';

/** Прививка в окне растения: как срастается и что дают чужие корни */
export const GraftBlock = ({ plant }: { plant: PlantState }) => {
  const { graft, stage, temperature, humidity } = plant;
  if (!graft || isDead(plant)) return null;
  const take = Math.round(getTake(graft) * 100);
  const isHealing = stage === 'sprout';
  const problem = isHealing ? getHealingProblem(temperature, humidity) : null;
  return (
    <section className="rounded-xl bg-surface-50 p-3 text-sm text-surface-700 dark:bg-surface-700 dark:text-surface-200">
      <div className="flex items-baseline justify-between gap-2">
        <h3 className="font-bold">Прививка</h3>
        {stage !== 'seed' && !isHealing && <span>Прижилась на {take}%</span>}
      </div>
      <p className="mt-1 text-xs">Корни сорта «{findStrain(graft.rootId)?.name ?? 'удалён'}».</p>
      {stage === 'seed' && <p className="mt-1 text-xs">Привьём, как только семя взойдёт.</p>}
      {isHealing && (
        <>
          <div className="meter mt-2 h-2 w-full"><div className="bg-primary-600 transition-all" style={{ width: `${plant.progress}%` }} /></div>
          <p className="mt-1 text-xs">{problem ?? 'Срастается хорошо: тепло и влажно.'} Чем лучше приживётся, тем больше дадут корни.</p>
        </>
      )}
      {stage !== 'seed' && !isHealing && (
        <>
          <div className="mt-2"><NatureTraits nature={getRealNature(graft)} /></div>
          <p className="mt-1.5 text-xs text-surface-500 dark:text-surface-400">Столько дают чужие корни. Черенок с этого куста вырастет уже на своих.</p>
        </>
      )}
    </section>
  );
};
