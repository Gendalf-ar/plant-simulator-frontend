import type { PlantState } from '../types/plant';
import { EQUIPMENT_SHOP } from '../config/equipment';
import { findStrain } from '../config/seeds/registry';
import { isHerb } from '../config/seeds/waves';
import { useGameStore } from '../store/gameStore';
import { DAY_DURATION_SECONDS } from './constants';
import { getBoost } from './boosters';
import { getLightHours } from './lighting';
import { getClimateSpeed, getFeedSpeed } from './nutrition';
import { getHealingDays } from './training';
import { isAsleep } from './plantNeeds';
import { getFloodSpeed, isDead } from './flooding';
import { getSoilSpeed } from './soil';
import { getHydroSpeed } from './hydro';
import { getPotSpeed } from './pots';
import { getNatureSpeed } from './nature';

/** Сколько часов света в сутки нужно растению. Автоцветам длинный день полезен всю жизнь */
export const getBestLightHours = (plant: PlantState): number => {
  const ideal = findStrain(plant.strainId)?.idealConditions;
  const isBlooming = plant.stage === 'flowering' || plant.stage === 'fruiting';
  return (plant.isPhotoperiod && isBlooming ? ideal?.photoperiodFlower : ideal?.photoperiodVeg) ?? 16;
};

/** Подходящая длина дня ускоряет рост на 5%, неподходящая тормозит до 10% */
export const getHoursSpeed = (hours: number, best: number): number =>
  Math.max(0.9, 1.05 - 0.02 * Math.max(0, Math.abs(hours - best) - 1));

/** Как режим лампы меняет рост: спектр ±4% и длина дня по таймеру */
const getLampSpeed = (plant: PlantState): number => {
  const { selectedEquipment } = useGameStore.getState();
  const light = EQUIPMENT_SHOP.lights.find((l) => l.id === selectedEquipment.lightId);
  const hours = getLightHours(selectedEquipment);
  if (!light || hours === 0) return 1;

  const { lightSpectrumMode: mode } = selectedEquipment;
  const spectrum = mode && light.spectrumModes.includes(mode) ? mode : light.spectrumType;
  const isBlooming = !isHerb(plant.variety) && (plant.stage === 'flowering' || plant.stage === 'fruiting');
  const spectrumSpeed = spectrum === 'full' ? 1 : (spectrum === 'flower') === isBlooming ? 1.04 : 0.96;

  const usesTimer = hours !== null && selectedEquipment.lightManualOverride === null;
  return spectrumSpeed * (usesTimer ? getHoursSpeed(hours, getBestLightHours(plant)) : 1);
};

/** Скорость роста растения с учётом оборудования, питания, земли и климата: 1 – обычная */
export const getGrowthSpeed = (plant: PlantState): number => {
  const { getEquipmentBonus, getSolution } = useGameStore.getState();
  return Math.max(1, getEquipmentBonus().growthMultiplier * getPotSpeed(plant)) * (1 + getBoost(plant, 'root'))
    * getLampSpeed(plant) * getFeedSpeed(plant) * getClimateSpeed(plant) * getSoilSpeed(plant) * getHydroSpeed(plant, getSolution()) * getFloodSpeed(plant) * getNatureSpeed(plant);
};

/** Сколько минут осталось до урожая. null, если растение спит или ждёт смены светового дня */
export const getMinutesToHarvest = (plant: PlantState): number | null => {
  if (isAsleep(plant) || isDead(plant)) return null;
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
  // Взрослому кусту может стать тесно, и последние стадии пойдут медленнее
  const late = Math.min(days, flowering + fruiting);
  const slowdown = getPotSpeed(plant) / getPotSpeed({ ...plant, stage: 'flowering', progress: 50 });
  return Math.max(0, ((days - late + late * slowdown + getHealingDays(plant)) * DAY_DURATION_SECONDS) / 60 / getGrowthSpeed(plant));
};

export const formatMinutes = (minutes: number): string => {
  if (minutes < 1) return 'меньше минуты';
  if (minutes < 60) return `${Math.round(minutes)} мин`;
  return `${(Math.round(minutes / 30) / 2).toLocaleString('ru-RU')} ч`;
};
