import { getWaves, isHerb } from '../../config/seeds/waves';
import { useGameStore } from '../../store/gameStore';
import type { Pot } from '../../types/equipment';
import type { PlantState } from '../../types/plant';
import { isDead } from '../../utils/flooding';
import { getPotFactor, getWavesLeft } from '../../utils/waves';

/** Особенность культуры: повторные сборы или тесный горшок */
export const CropLine = ({ plant }: { plant: PlantState }) => {
  const pot = useGameStore((s) => s.inventory.find((i) => i.id === plant.potId)?.equipment as Pot | undefined);
  if (isDead(plant)) return null;
  const waves = getWaves(plant.variety);
  const lost = Math.round((1 - getPotFactor(plant, pot)) * 100);
  if (lost > 0) {
    return <p className="text-sm text-amber-700 dark:text-amber-300">Высокому подсолнуху тесно: урожая будет меньше на {lost}%. В следующий раз посадите его в большой горшок.</p>;
  }
  if (waves < 2) return null;
  const left = getWavesLeft(plant);
  return (
    <p className="text-sm text-surface-600 dark:text-surface-300">
      <b>Сбор {waves - left + 1} из {waves}.</b> {left === 1 ? 'Это последний, потом горшок освободится.' : isHerb(plant.variety) ? 'После срезки куст отрастёт снова.' : 'После сбора куст снова зацветёт.'}
    </p>
  );
};
