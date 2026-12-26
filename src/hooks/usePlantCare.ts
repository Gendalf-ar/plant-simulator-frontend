import type { Pot } from '../types/equipment';
import type { PlantState } from '../types/plant';
import { useGameStore } from '../store/gameStore';
import { usePlantStore } from '../store/plantStore';
import { useNotification } from './useNotification';

/** Полив и подкормка с понятным сообщением, если что-то помешало */
export const usePlantCare = () => {
  const { waterPlant, fertilizePlant, flushPlant } = usePlantStore();
  const { error, success } = useNotification();

  const water = (plant: PlantState) => {
    const pot = useGameStore.getState().inventory.find((i) => i.id === plant.potId)?.equipment as Pot | undefined;
    if (!waterPlant(plant.plantId, 0.5 * (pot?.volumeMultiplier ?? 1))) {
      error('В баке мало воды. Нажмите на растение и наполните бак');
    }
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

  return { water, feed, flush };
};
