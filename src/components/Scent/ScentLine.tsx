import { describeAroma } from '../../config/seeds/scents';
import { findStrain } from '../../config/seeds/registry';
import type { PlantState } from '../../types/plant';
import { COOL } from '../../utils/scent';

/** В окне созревающего растения: копится запах или улетает */
export const ScentLine = ({ plant }: { plant: PlantState }) => {
  const aroma = findStrain(plant.strainId)?.aroma;
  if (!aroma || plant.stage !== 'fruiting' || plant.health <= 0) return null;
  const isWarm = plant.temperature > COOL + 0.5;
  return (
    <p className={`text-sm ${isWarm && plant.progress < 100 ? 'text-amber-700 dark:text-amber-300' : 'text-surface-600 dark:text-surface-300'}`}>
      <b>Запах:</b> {describeAroma(aroma)}. {plant.progress >= 100 ? 'Он уже набрался.'
        : isWarm ? `Сейчас ${Math.round(plant.temperature)}°, часть запаха улетает. Для него лучше не теплее ${COOL}°.` : 'В такой прохладе он хорошо сохраняется.'}
    </p>
  );
};
