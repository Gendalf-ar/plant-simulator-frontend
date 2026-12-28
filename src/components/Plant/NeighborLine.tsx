import type { PlantState } from '../../types/plant';
import { isDead } from '../../utils/flooding';
import { getBeeFactor, needsBees } from '../../utils/neighbors';

/** Прибавка от шмелей, которых привлёк подсолнух */
export const NeighborLine = ({ plant }: { plant: PlantState }) => {
  const bonus = Math.round((getBeeFactor(plant) - 1) * 100);
  if (bonus < 1 || !needsBees(plant.variety) || isDead(plant)) return null;
  return <p className="text-sm text-surface-600 dark:text-surface-300"><b>Шмели опылили цветы:</b> урожая будет больше на {bonus}%. Их привлёк подсолнух.</p>;
};
