import { useState } from 'react';
import { VARIETY_NAMES } from '../../data/seasons';
import { useGameStore } from '../../store/gameStore';
import { usePlantStore } from '../../store/plantStore';
import { getPortions } from '../../utils/cooking';
import { formatShare } from '../../utils/ripenessText';
import type { KeepMethod } from '../../utils/rosin';
import { Button } from '../UI';

interface PantryChoiceProps {
  plantId: string;
  /** Без способа хранения урожай продаётся */
  onChoose: (keep?: KeepMethod) => void;
  onClose: () => void;
}

/** Урожай, из которого готовят: продать сразу или убрать в кладовую */
export const PantryChoice = ({ plantId, onChoose, onClose }: PantryChoiceProps) => {
  const preview = usePlantStore((s) => s.previewHarvest)(plantId);
  const { getPantryProblem, setPantryChoice } = useGameStore();
  const [remember, setRemember] = useState(false);
  if (!preview) return null;
  const variety = preview.strain.category;
  const crop = preview.ripeness?.crop ?? 1;
  const problem = getPantryProblem(variety);

  const choose = (choice: 'sell' | 'keep') => {
    if (remember) setPantryChoice(variety, choice);
    onChoose(choice === 'keep' ? 'pantry' : undefined);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" role="dialog" aria-modal="true" aria-label="Что сделать с урожаем">
      <div className="bg-white dark:bg-surface-800 rounded-2xl w-full max-w-sm p-5 shadow-2xl max-h-full overflow-y-auto">
        <h2 className="text-xl font-bold text-surface-800 dark:text-surface-100">{preview.strain.name}: что с урожаем?</h2>
        <p className="text-sm text-surface-600 dark:text-surface-300 mt-1">Качество {preview.quality}%.{Math.abs(crop - 1) >= 0.01 && ` ${crop > 1 ? 'Удачный' : 'Ранний'} срок сбора: ${formatShare(crop)} урожая.`} Продать или оставить для кухни?</p>
        <div className="mt-4 space-y-3">
          <Button className="w-full" onClick={() => choose('sell')}>Продать сразу: +{preview.reward.coins} монет</Button>
          <div>
            <Button variant="success" className="w-full" disabled={problem !== null} onClick={() => choose('keep')}>В кладовую: {getPortions(variety)} порции</Button>
            <p className="text-xs text-surface-500 dark:text-surface-400 mt-1.5">{problem ? `${problem}.` : 'Для кухни. Блюда дороже продуктов, а в кладовой урожай не портится.'}</p>
          </div>
        </div>
        <label className="mt-3 flex min-h-11 items-center gap-3 text-sm text-surface-700 dark:text-surface-200">
          <input type="checkbox" className="h-5 w-5 shrink-0 accent-primary-600" checked={remember} onChange={(e) => setRemember(e.target.checked)} />
          <span>Запомнить для культуры «{VARIETY_NAMES[variety]}». Изменить можно на кухне, в кладовой</span>
        </label>
        <Button variant="outline" className="w-full mt-3" onClick={onClose}>Не сейчас</Button>
      </div>
    </div>
  );
};
