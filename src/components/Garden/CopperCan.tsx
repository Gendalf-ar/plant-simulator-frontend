import { COPPER_CAN_ID } from '../../config/equipment/tools';
import { getEquipmentImage } from '../../data/imagePaths';
import { isThirsty, usePlantCare } from '../../hooks/usePlantCare';
import { useGameStore } from '../../store/gameStore';
import type { PlantState } from '../../types/plant';

/** Медная лейка: полив всего сада одним нажатием. Видна только тем, у кого она есть */
export const CopperCan = ({ plants }: { plants: PlantState[] }) => {
  const hasCan = useGameStore((s) => s.inventory.some((i) => i.id === COPPER_CAN_ID && i.quantity > 0));
  const { waterAll } = usePlantCare();
  if (!hasCan || plants.length === 0) return null;
  const thirsty = plants.filter(isThirsty).length;
  return (
    <button type="button" className="btn btn-secondary mt-3 w-full rounded-2xl px-4 py-2 text-sm" disabled={thirsty === 0} onClick={() => waterAll(plants)}>
      <img loading="lazy" fetchPriority="low" src={getEquipmentImage(COPPER_CAN_ID)} alt="" className="h-9 w-9 object-contain" />
      {thirsty > 0 ? `Полить весь сад: ${thirsty}` : 'Весь сад полит'}
    </button>
  );
};
