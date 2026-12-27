import type { Pot } from '../types/equipment';
import type { PlantState } from '../types/plant';
import { useGameStore } from '../store/gameStore';
import { usePlantStore } from '../store/plantStore';
import { useNotification } from './useNotification';

/** Полив добавляет 40%, поэтому выше этого поливать рано */
export const isThirsty = (plant: PlantState) => plant.waterLevel <= 70;

/** Полив и подкормка с понятным сообщением, если что-то помешало */
export const usePlantCare = () => {
  const { waterPlant, fertilizePlant, flushPlant } = usePlantStore();
  const { error, success } = useNotification();

  const pour = (plant: PlantState) => {
    const pot = useGameStore.getState().inventory.find((i) => i.id === plant.potId)?.equipment as Pot | undefined;
    return waterPlant(plant.plantId, 0.5 * (pot?.volumeMultiplier ?? 1));
  };

  const warnEmptyTank = () => error('В баке мало воды. Нажмите на растение и наполните бак');

  const water = (plant: PlantState) => {
    if (!pour(plant)) warnEmptyTank();
  };

  /** Сначала самые сухие: на них воды хватит точно */
  const waterAll = (plants: PlantState[]) => {
    const thirsty = plants.filter(isThirsty).sort((a, b) => a.waterLevel - b.waterLevel);
    const done = thirsty.filter(pour).length;
    if (done === thirsty.length) success('Весь сад полит');
    else if (done === 0) warnEmptyTank();
    else error(`Воды в баке хватило не всем. Полито: ${done} из ${thirsty.length}`);
  };

  const feed = (plant: PlantState) => {
    const result = fertilizePlant(plant.plantId);
    if (result === 'empty') error('Нет удобрения. Купите его в магазине');
    else if (result === 'full') success('Растение сыто, удобрение не нужно');
  };

  const flush = (plant: PlantState) => {
    flushPlant(plant.plantId);
    success('Земля промыта, лишние соли ушли');
  };

  return { water, waterAll, feed, flush };
};
