import { Link } from 'react-router-dom';
import { useGameStore } from '../../store/gameStore';
import { usePlantStore } from '../../store/plantStore';
import { formatMinutes } from '../../utils/growthTime';
import { getDryingMinutes, getRack } from '../../utils/curing';
import { formatShare } from '../../utils/ripenessText';
import { FROZEN_WEIGHT } from '../../utils/rosin';
import type { KeepMethod } from '../../utils/rosin';
import { ScentText } from '../Scent/ScentText';
import { Button } from '../UI';

interface HarvestChoiceProps {
  plantId: string;
  /** Без способа хранения урожай продаётся */
  onChoose: (keep?: KeepMethod) => void;
  onClose: () => void;
}

const HINT = 'text-xs text-surface-500 dark:text-surface-400 mt-1.5';

/** Канну можно продать сразу, высушить или заморозить для мастерской */
export const HarvestChoice = ({ plantId, onChoose, onClose }: HarvestChoiceProps) => {
  const preview = usePlantStore((s) => s.previewHarvest)(plantId);
  const dryingProblem = useGameStore((s) => s.getDryingProblem());
  const freezingProblem = useGameStore((s) => s.getFreezingProblem());
  const inventory = useGameStore((s) => s.inventory);
  const dryRoom = useGameStore((s) => s.dryRoom);
  if (!preview) return null;
  const { crop = 1, quality = 1 } = preview.ripeness ?? {};
  const isRipe = crop >= 1 && quality === 1;
  const rack = getRack(inventory);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" role="dialog" aria-modal="true" aria-label="Что сделать с урожаем">
      <div className="bg-white dark:bg-surface-800 rounded-2xl w-full max-w-sm p-5 shadow-2xl max-h-full overflow-y-auto">
        <h2 className="text-xl font-bold text-surface-800 dark:text-surface-100">{preview.strain.name}: {isRipe ? 'урожай созрел' : 'снять раньше срока'}</h2>
        <p className="text-sm text-surface-600 dark:text-surface-300 mt-1">Качество {preview.quality}%.{Math.abs(preview.feeding - 1) >= 0.03 && ` Из-за питания урожая ${preview.feeding > 1 ? 'больше' : 'меньше'} на ${Math.round(Math.abs(preview.feeding - 1) * 100)}%.`}{Math.abs(preview.training - 1) >= 0.01 && ` Формировка куста: ${preview.training > 1 ? '+' : '−'}${Math.round(Math.abs(preview.training - 1) * 100)}% урожая.`}{Math.abs(preview.nature - 1) >= 0.01 && ` Характер куста: ${preview.nature > 1 ? '+' : '−'}${Math.round(Math.abs(preview.nature - 1) * 100)}% урожая.`}{Math.abs(crop - 1) >= 0.01 && ` ${crop > 1 ? 'Удачный' : 'Ранний'} срок сбора: ${formatShare(crop)} урожая.`} Что с ним сделать?</p>
        {preview.isPollinated && <p className="text-sm text-surface-600 dark:text-surface-300 mt-1">Растение опылено, поэтому урожая меньше. Семена попадут в банк семян при любом выборе.</p>}
        {preview.resinBoost > 0 && <p className="text-sm text-surface-600 dark:text-surface-300 mt-1">Смоляной комплекс сработал: из этого урожая выйдет больше розина.</p>}
        {preview.scent && <p className="text-sm text-surface-600 dark:text-surface-300 mt-1">Запах: <ScentText strainId={preview.strain.id} strength={preview.scent.strength} />. Его сохранят сушка в прохладе и заморозка.</p>}
        <div className="mt-4 space-y-3">
          <Button className="w-full" onClick={() => onChoose()}>Продать сразу: +{preview.reward.coins} монет</Button>
          <div>
            <Button variant="success" className="w-full" disabled={dryingProblem !== null} onClick={() => onChoose('dry')}>Повесить сушиться: {preview.grams} г</Button>
            <p className={HINT}>
              {dryingProblem ? (
                <>{dryingProblem}. <Link to="/workshop" className="underline">Открыть мастерскую</Link></>
              ) : (
                `Высохнет за ${formatMinutes(rack.climateSet ? getDryingMinutes(dryRoom) : rack.dryingMinutes)}. Сухие цветы дороже, а хороший отжим на прессе почти удваивает выручку.`
              )}
            </p>
          </div>
          <div>
            <Button variant="success" className="w-full" disabled={freezingProblem !== null} onClick={() => onChoose('freeze')}>Заморозить: {preview.grams * FROZEN_WEIGHT} г</Button>
            <p className={HINT}>{freezingProblem ? `${freezingProblem}.` : 'Для лайв хэша и лайв розина. Свежие цветы тяжелее сухих.'}</p>
          </div>
        </div>
        <Button variant="outline" className="w-full mt-4" onClick={onClose}>Не сейчас</Button>
      </div>
    </div>
  );
};
