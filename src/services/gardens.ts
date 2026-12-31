import { useGameStore } from '../store/gameStore';
import { usePlantStore } from '../store/plantStore';
import type { PlantState } from '../types/plant';
import { getNow } from '../utils/clock';
import { getMinutesToHarvest } from '../utils/growthTime';
import { isRipe } from '../utils/plantNeeds';

const MINUTE_MS = 60_000;

/** Когда созреют растения сада, в котором игрок сейчас: скорость роста зависит от приборов этого сада */
const getRipeTimes = (plants: PlantState[]): Record<string, number> =>
  Object.fromEntries(plants.flatMap((p) => {
    const minutes = isRipe(p) || p.health <= 0 ? null : getMinutesToHarvest(p);
    return minutes === null ? [] : [[p.plantId, Math.ceil((p.lastGrowthUpdate ?? getNow()) + minutes * MINUTE_MS)]];
  }));

/**
 * Переходит в другой сад. Оставленный живёт как с закрытой игрой: время в нём досчитается одним шагом,
 * когда игрок вернётся
 */
export const switchGarden = (): boolean => {
  const { parkedGarden, gardenNow, selectedEquipment, climate, helpers } = useGameStore.getState();
  if (!parkedGarden) return false;
  const { plants, parked } = usePlantStore.getState();
  const ripeAt = getRipeTimes(plants);
  // Сначала приборы, потом растения: за растениями следит учёба, и ей нужны приборы того же сада
  useGameStore.setState({
    gardenNow: gardenNow === 1 ? 2 : 1,
    selectedEquipment: parkedGarden.selectedEquipment,
    climate: parkedGarden.climate,
    helpers: parkedGarden.helpers,
    parkedGarden: { selectedEquipment, climate, helpers, ripeAt },
  });
  usePlantStore.setState({ plants: parked, parked: plants });
  return true;
};

/** Делает что-то с другим садом так, будто игрок зашёл туда на миг */
export const visitParked = (action: () => void) => {
  if (!switchGarden()) return;
  action();
  switchGarden();
};
