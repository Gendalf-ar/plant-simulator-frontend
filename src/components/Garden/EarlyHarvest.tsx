import { findStrain } from '../../config/seeds/registry';
import { usePlantStore } from '../../store/plantStore';
import type { PlantState } from '../../types/plant';
import { formatMinutes, getMinutesToHarvest } from '../../utils/growthTime';
import { Button } from '../UI';

interface EarlyHarvestProps {
  plant: PlantState;
  onHarvest: () => void;
  onClose: () => void;
}

/** Предупреждение перед ранним сбором: что пропадёт и сколько осталось ждать */
export const EarlyHarvest = ({ plant, onHarvest, onClose }: EarlyHarvestProps) => {
  const preview = usePlantStore((s) => s.previewHarvest)(plant.plantId);
  if (!preview) return null;
  const { early, quality } = preview;
  const minutes = getMinutesToHarvest(plant);
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" role="dialog" aria-modal="true" aria-label="Собрать раньше срока">
      <div className="bg-white dark:bg-surface-800 rounded-2xl w-full max-w-sm p-5 shadow-2xl max-h-full overflow-y-auto text-surface-700 dark:text-surface-200">
        <h2 className="text-xl font-bold text-surface-800 dark:text-surface-100">{early ? 'Собрать раньше срока?' : 'Урожай уже созрел'}</h2>
        <p className="mt-1 text-sm">{findStrain(plant.strainId)?.name}: спелость {Math.floor(plant.progress)}%.{early && minutes !== null && ` До полной осталось ${formatMinutes(minutes)}.`}</p>
        {early && (
          <ul className="mt-3 space-y-1 rounded-xl bg-amber-50 p-3 text-sm dark:bg-surface-700">
            <li>Качество будет <b>{quality}%</b> вместо {early.quality}%.</li>
            <li>Веса меньше на <b>{Math.max(1, Math.round((1 - early.mass) * 100))}%</b>.</li>
          </ul>
        )}
        <div className="mt-4 space-y-2">
          {early && <Button className="w-full" onClick={onClose}>Подождать</Button>}
          <Button variant={early ? 'outline' : 'success'} className="w-full" onClick={onHarvest}>{early ? 'Собрать сейчас' : 'Собрать урожай'}</Button>
        </div>
      </div>
    </div>
  );
};
