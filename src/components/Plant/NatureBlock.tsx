import { Link } from 'react-router-dom';
import { findStrain } from '../../config/seeds/registry';
import { useNotification } from '../../hooks/useNotification';
import { useGameStore } from '../../store/gameStore';
import { usePlantStore } from '../../store/plantStore';
import type { PlantState } from '../../types/plant';
import { isDead } from '../../utils/flooding';
import { formatCoins } from '../../utils/formatCoins';
import { CUT_LOSS, describeNature, getCutPrice, getCutProblem, isNatureKnown, MAX_CUTS, NATURE_LEVEL } from '../../utils/nature';
import { Button, Icon } from '../UI';
import { NatureTraits } from './NatureTraits';

/** Характер растения и черенки в его окне */
export const NatureBlock = ({ plant }: { plant: PlantState }) => {
  const level = useGameStore((s) => s.profile.level);
  const coins = useGameStore((s) => s.profile.coins);
  const clones = useGameStore((s) => s.clones);
  const takeCutting = usePlantStore((s) => s.takeCutting);
  const { success } = useNotification();
  const strain = findStrain(plant.strainId);
  if (!strain || !plant.nature || level < NATURE_LEVEL || isDead(plant)) return null;

  const line = clones.find((c) => c.id === plant.lineId);
  const isKnown = isNatureKnown(plant) || !!line;
  const price = getCutPrice(strain);
  const problem = getCutProblem(plant) ?? useGameStore.getState().getNurseryProblem(plant.lineId) ?? (coins < price ? `Не хватает монет: нужно ${formatCoins(price)}.` : null);

  const handleCut = () => {
    const name = takeCutting(plant.plantId);
    if (name) success(`Черенок в питомнике: ${name}`);
  };

  return (
    <section className="rounded-xl bg-surface-50 p-3 dark:bg-surface-700">
      <div className="flex items-baseline justify-between gap-2 text-sm text-surface-700 dark:text-surface-200">
        <h3 className="font-bold">Характер</h3>
        {isKnown && <span>{describeNature(plant.nature)}</span>}
      </div>
      {isKnown ? (
        <>
          {line && <p className="mt-1 text-xs text-surface-600 dark:text-surface-300">Из питомника: {line.name}</p>}
          <div className="mt-2"><NatureTraits nature={plant.nature} /></div>
          <p className="mt-1.5 text-xs text-surface-500 dark:text-surface-400">По сравнению с обычным растением этого сорта.</p>
          <div className="mt-3 border-t border-surface-200 pt-3 dark:border-surface-600">
            <div className="flex items-baseline justify-between gap-2 text-sm text-surface-700 dark:text-surface-200">
              <h4 className="font-bold">Черенки</h4>
              <Link to="/seeds" className="text-xs underline">Питомник</Link>
            </div>
            {problem ? <p className="mt-1 text-xs text-surface-600 dark:text-surface-300">{problem}</p> : (
              <>
                <p className="mt-1 text-xs text-surface-600 dark:text-surface-300">Из черенка вырастет точно такое же растение. С куста можно взять {MAX_CUTS}, каждый уменьшит его урожай на {CUT_LOSS}%.{!!plant.cuts && ` Взято: ${plant.cuts}.`}</p>
                <Button size="sm" variant="success" className="mt-2 w-full" onClick={handleCut}>Взять черенок, {formatCoins(price)} <Icon name="common.coins" size="sm" /></Button>
              </>
            )}
          </div>
        </>
      ) : <p className="mt-1 text-sm text-surface-600 dark:text-surface-300">Каждое семя немного особенное. Каким будет это растение, станет видно, когда оно подрастёт.</p>}
    </section>
  );
};
