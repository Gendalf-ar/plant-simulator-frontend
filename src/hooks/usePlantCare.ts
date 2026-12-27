import type { Pot } from '../types/equipment';
import type { PlantState } from '../types/plant';
import { useGameStore } from '../store/gameStore';
import { usePlantStore } from '../store/plantStore';
import { getFloodState, isDead } from '../utils/flooding';
import { useNotification } from './useNotification';

/** Полив добавляет 40%, поэтому выше этого поливать рано */
export const isThirsty = (plant: PlantState) => plant.waterLevel <= 70;

/** Полив и подкормка с понятным сообщением, если что-то помешало */
export const usePlantCare = () => {
  const { waterPlant, fertilizePlant, flushPlant } = usePlantStore();
  const { error, success, warning } = useNotification();

  const pour = (plant: PlantState) => {
    const pot = useGameStore.getState().inventory.find((i) => i.id === plant.potId)?.equipment as Pot | undefined;
    return waterPlant(plant.plantId, 0.5 * (pot?.volumeMultiplier ?? 1));
  };

  const warnEmptyTank = () => error('В баке мало воды. Нажмите на растение и наполните бак');

  const warnDead = () => error('Растение погибло от перелива. Уберите его и посадите новое');

  const water = (plant: PlantState) => {
    if (isDead(plant)) return warnDead();
    if (!pour(plant)) return warnEmptyTank();
    const after = usePlantStore.getState().plants.find((p) => p.plantId === plant.plantId);
    const flood = after ? getFloodState(after) : 'none';
    if (flood === 'rot') error('Корни гниют, растение может погибнуть! Не поливайте, пока земля не просохнет');
    else if (flood === 'wet') warning('Земля была ещё мокрая, вы её залили. Дайте ей просохнуть');
  };

  /** Сначала самые сухие: на них воды хватит точно */
  const waterAll = (plants: PlantState[]) => {
    const thirsty = plants.filter((p) => isThirsty(p) && !isDead(p)).sort((a, b) => a.waterLevel - b.waterLevel);
    const done = thirsty.filter(pour).length;
    if (done === thirsty.length) success('Весь сад полит');
    else if (done === 0) warnEmptyTank();
    else error(`Воды в баке хватило не всем. Полито: ${done} из ${thirsty.length}`);
  };

  const feed = (plant: PlantState) => {
    if (isDead(plant)) return warnDead();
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
