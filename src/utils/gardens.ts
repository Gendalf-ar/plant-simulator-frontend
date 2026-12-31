import type { GearSettings } from '../store/gameStore';
import type { GardensState, ParkedGarden } from '../store/gardens';
import type { PlantState } from '../types/plant';
import { getEquipSlot } from './equipSlot';
import { isGrowbox } from './neighbors';
import { isRipe } from './plantNeeds';

type Stock = { id: string; quantity: number };

/** Горшок и земля в настройках сада – только выбор для следующей посадки, поэтому нужны не в каждом саду свои */
const isShared = (id: string) => ['pot', 'substrate'].includes(getEquipSlot(id) ?? '');

/** Сколько таких приборов стоит в другом саду */
export const countParked = (parked: ParkedGarden | null, id: string): number =>
  !parked || isShared(id) ? 0 : Object.entries(parked.selectedEquipment).filter(([key, value]) => key.endsWith('Id') && value === id).length;

/** Инвентарь без приборов, которые стоят в другом саду */
export const getFreeInventory = <T extends Stock>(inventory: T[], parked: ParkedGarden | null): T[] =>
  parked ? inventory.map((i) => ({ ...i, quantity: i.quantity - countParked(parked, i.id) })).filter((i) => i.quantity > 0) : inventory;

type Named = Pick<GardensState, 'gardenNow' | 'gardenNames'>;

export const getGardenName = ({ gardenNames }: Pick<Named, 'gardenNames'>, garden: number): string => gardenNames[garden - 1] || `Сад ${garden}`;

/** Название сада, в котором игрока сейчас нет */
export const getParkedName = (game: Named): string => getGardenName(game, game.gardenNow === 1 ? 2 : 1);

/** Бокс для новых заказов: если хоть в одном саду места много, просят и то, что в гроубоксе не растёт */
export const getOrderBox = ({ selectedEquipment, parkedGarden }: Pick<GardensState, 'parkedGarden'> & { selectedEquipment: GearSettings }): string | null => {
  const other = parkedGarden?.selectedEquipment.boxId;
  return other && isGrowbox(selectedEquipment.boxId) && !isGrowbox(other) ? other : selectedEquipment.boxId;
};

/** Что созрело в саду, где игрока нет. Растения там не пересчитываются, но срок известен с минуты ухода */
export const getParkedRipe = (plants: PlantState[], parked: ParkedGarden | null, now: number): PlantState[] =>
  plants.filter((p) => isRipe(p) || (parked?.ripeAt[p.plantId] ?? Infinity) <= now);
