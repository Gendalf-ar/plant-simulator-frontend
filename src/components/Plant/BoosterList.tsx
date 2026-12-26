import { Link } from 'react-router-dom';
import { EQUIPMENT_SHOP } from '../../config/equipment';
import { getEquipmentImage } from '../../data/imagePaths';
import { useNotification } from '../../hooks/useNotification';
import { useGameStore } from '../../store/gameStore';
import { usePlantStore } from '../../store/plantStore';
import type { Booster } from '../../types/equipment';
import type { PlantState } from '../../types/plant';
import { canBoost, describeBoost, describeOffer, getBoosterTiming, suitsPlant } from '../../utils/boosters';
import { isRipe } from '../../utils/plantNeeds';
import { Button } from '../UI';

const TIMING_LABELS = { early: 'Ещё рано', now: 'Самое время', late: 'Уже поздно' };

const BoosterRow = ({ booster, plant }: { booster: Booster; plant: PlantState }) => {
  const { kind, id, name } = booster;
  const count = useGameStore((s) => s.inventory.find((i) => i.id === id)?.quantity ?? 0);
  const boostPlant = usePlantStore((s) => s.boostPlant);
  const { success } = useNotification();
  const isUsed = plant.boosters?.[kind] !== undefined;
  const isAvailable = canBoost(kind, plant);
  const timing = getBoosterTiming(kind, plant);

  const handleClick = () => {
    if (boostPlant(plant.plantId, id)) success(`${name}: внесено`);
  };
  return (
    <li className="flex items-center gap-3">
      <span className="tile w-11 h-11 shrink-0"><img src={getEquipmentImage(id)} alt="" className="w-9 h-9 object-contain" /></span>
      <span className="flex-1 min-w-0 text-sm text-surface-800 dark:text-surface-100">
        <span className="block font-medium leading-tight">{name}{count > 0 && ` × ${count}`}</span>
        <span className="block text-xs text-surface-500 dark:text-surface-400">
          {isUsed && `Внесено: ${describeBoost(kind, plant)}`}
          {isUsed && isAvailable && '. '}
          {isAvailable && <><b className={timing === 'now' ? 'text-primary-700 dark:text-primary-300' : ''}>{TIMING_LABELS[timing]}</b>: {describeOffer(kind, plant)}</>}
        </span>
      </span>
      {isAvailable && count > 0 && <Button size="sm" variant={timing === 'now' ? 'success' : 'outline'} onClick={handleClick}>Внести</Button>}
    </li>
  );
};

/** Особые удобрения: по одной порции на растение */
export const BoosterList = ({ plant }: { plant: PlantState }) => {
  const level = useGameStore((s) => s.profile.level);
  const rows = EQUIPMENT_SHOP.boosters.filter((b) =>
    suitsPlant(b.kind, plant) && (plant.boosters?.[b.kind] !== undefined || (b.requiredLevel <= level && !isRipe(plant))));
  if (rows.length === 0) return null;
  return (
    <section className="border-t border-gray-200 dark:border-surface-700 pt-3">
      <div className="flex items-baseline justify-between gap-2">
        <h3 className="text-sm font-medium text-gray-700 dark:text-gray-300">Особые удобрения</h3>
        <Link to="/shop" className="text-xs underline text-surface-600 dark:text-surface-300">В магазин</Link>
      </div>
      <ul className="mt-2 space-y-2.5">{rows.map((b) => <BoosterRow key={b.id} booster={b} plant={plant} />)}</ul>
    </section>
  );
};
