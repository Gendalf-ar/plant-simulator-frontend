import type { PlantState } from '../../types/plant';
import { formatMinutes } from '../../utils/growthTime';
import { isRipe } from '../../utils/plantNeeds';
import { getLateLoss, getPrimeHours, MAX_LATE_LOSS } from '../../utils/ripeness';

/** Сколько ещё ждёт спелый урожай и что он уже потерял */
export const RipenessLine = ({ plant, className = '' }: { plant: PlantState; className?: string }) => {
  if (!isRipe(plant)) return null;
  const hours = getPrimeHours(plant);
  const loss = getLateLoss(plant);
  if (hours > 0) return <span className={`text-surface-700 dark:text-surface-200 ${className}`}>Лучшее время: ещё {formatMinutes(hours * 60)}</span>;
  return (
    <span className={`font-medium text-amber-800 dark:text-amber-300 ${className}`}>
      Перезревает{loss > 0 && `: −${loss}% качества${loss >= MAX_LATE_LOSS ? ', больше не упадёт' : ''}`}
    </span>
  );
};
