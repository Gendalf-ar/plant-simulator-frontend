import { Link } from 'react-router-dom';
import { useGameStore } from '../../store/gameStore';
import { usePlantStore } from '../../store/plantStore';
import { formatMinutes } from '../../utils/growthTime';
import { getRack } from '../../utils/rosin';
import { Button } from '../UI';

interface HarvestChoiceProps {
  plantId: string;
  onChoose: (dry: boolean) => void;
  onClose: () => void;
}

/** Коноплю можно продать сразу или высушить и отжать из неё розин */
export const HarvestChoice = ({ plantId, onChoose, onClose }: HarvestChoiceProps) => {
  const preview = usePlantStore((s) => s.previewHarvest)(plantId);
  const problem = useGameStore((s) => s.getDryingProblem());
  const inventory = useGameStore((s) => s.inventory);
  if (!preview) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" role="dialog" aria-modal="true" aria-label="Что сделать с урожаем">
      <div className="bg-white dark:bg-surface-800 rounded-2xl w-full max-w-sm p-5 shadow-2xl">
        <h2 className="text-xl font-bold text-surface-800 dark:text-surface-100">{preview.strain.name}: урожай созрел</h2>
        <p className="text-sm text-surface-600 dark:text-surface-300 mt-1">Качество {preview.quality}%. Что с ним сделать?</p>
        <div className="mt-4 space-y-3">
          <div>
            <Button className="w-full" onClick={() => onChoose(false)}>Продать сразу: +{preview.reward.coins} монет</Button>
          </div>
          <div>
            <Button variant="success" className="w-full" disabled={problem !== null} onClick={() => onChoose(true)}>Повесить сушиться: {preview.grams} г</Button>
            <p className="text-xs text-surface-500 dark:text-surface-400 mt-1.5">
              {problem ? (
                <>{problem}. <Link to="/workshop" className="underline">Открыть мастерскую</Link></>
              ) : (
                `Высохнет за ${formatMinutes(getRack(inventory).dryingMinutes)}. Сухие цветы дороже, а хороший отжим на прессе почти удваивает выручку.`
              )}
            </p>
          </div>
        </div>
        <Button variant="outline" className="w-full mt-4" onClick={onClose}>Не сейчас</Button>
      </div>
    </div>
  );
};
