import { useGameStore } from '../../store/gameStore';
import type { PlantState } from '../../types/plant';
import { describeLife } from '../../utils/soilLife';
import { findSubstrate, formatFit, getSoilFit, isSoaked, parseMix } from '../../utils/soil';

/** В какой земле сидит растение и что это ему даёт */
export const SoilLine = ({ plant }: { plant: PlantState }) => {
  const mixes = useGameStore((s) => s.mixes);
  const recipe = parseMix(plant.substrateId);
  const name = (recipe && mixes.find((m) => m.id === plant.substrateId)?.name) ?? findSubstrate(plant.substrateId)?.name;
  if (!name) return null;
  return (
    <p className="text-sm text-surface-600 dark:text-surface-300">
      Земля: <b>{name}</b>{recipe && `, ${formatFit(getSoilFit(recipe, plant.variety as Parameters<typeof getSoilFit>[1]))}`}
      {recipe && plant.soilLife !== undefined && <span className="block">Плодородие {Math.round(plant.soilLife)}%: {describeLife(plant.soilLife)}</span>}
      {isSoaked(plant) && <span className="block text-amber-700 dark:text-amber-300">Корням мало воздуха. Подождите с поливом, пока земля подсохнет.</span>}
    </p>
  );
};
