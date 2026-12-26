import type { Pot } from '../types/equipment';
import type { PlantState } from '../types/plant';
import { useGameStore } from '../store/gameStore';
import { DAY_DURATION_SECONDS } from './constants';
import { getBoost } from './boosters';
import { isAsleep } from './plantNeeds';

/** Скорость роста растения с учётом оборудования: 1 – обычная */
export const getGrowthSpeed = (plant: PlantState): number => {
  const { inventory, selectedEquipment, getEquipmentBonus } = useGameStore.getState();
  const potGrowth = (id?: string | null): number =>
    (inventory.find((i) => i.id === id)?.equipment as Pot | undefined)?.bonusGrowth || 1;
  // Общий бонус считается с экипированным горшком, а растение растёт в своём
  return Math.max(1, (getEquipmentBonus().growthMultiplier / potGrowth(selectedEquipment.potId)) * potGrowth(plant.potId)) * (1 + getBoost(plant, 'root'));
};

/** Сколько минут осталось до урожая. null, если растение спит или ждёт смены светового дня */
export const getMinutesToHarvest = (plant: PlantState): number | null => {
  if (isAsleep(plant)) return null;
  if (plant.isPhotoperiod && plant.stage !== 'flowering' && plant.stage !== 'fruiting') return null;
  const progress = plant.progress / 100;
  const flowering = plant.floweringDurationDays ?? 0;
  const fruiting = plant.fruitingDurationDays ?? 0;
  const total = (plant.seedDurationDays ?? 0) + (plant.sproutDurationDays ?? 0) + (plant.vegDurationDays ?? 0) + flowering + fruiting;
  const days = plant.stage === 'fruiting'
    ? fruiting * (1 - progress)
    : plant.stage === 'flowering'
      ? flowering * (1 - progress) + fruiting
      : total - (plant.growthDays ?? 0);
  return Math.max(0, (days * DAY_DURATION_SECONDS) / 60 / getGrowthSpeed(plant));
};

export const formatMinutes = (minutes: number): string => {
  if (minutes < 1) return 'меньше минуты';
  if (minutes < 60) return `${Math.round(minutes)} мин`;
  return `${(Math.round(minutes / 30) / 2).toLocaleString('ru-RU')} ч`;
};
