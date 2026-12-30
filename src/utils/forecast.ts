import { EQUIPMENT_SHOP } from '../config/equipment';
import type { SeedStrain } from '../config/seeds/types';
import { findStrain } from '../config/seeds/registry';
import { AILMENTS } from '../data/ailments';
import type { Theme } from '../data/knowledge';
import { useGameStore } from '../store/gameStore';
import { usePlantStore } from '../store/plantStore';
import type { Pot } from '../types/equipment';
import type { PlantState } from '../types/plant';
import { stepAilments } from './ailments';
import { DAY_DURATION_SECONDS } from './constants';
import { getDrain } from './drain';
import { addFlood, dryFlood, FLOOD_LIMIT, getFloodDamage, isDead, isWetEnough, ROT_LIMIT } from './flooding';
import { formatMinutes, getBestLightHours, getGrowthSpeed, getHoursSpeed, getMinutesToHarvest } from './growthTime';
import { findSystem } from './hydro';
import { getLifeStage } from './lifeStage';
import { FLOWERING_HOURS, getDayLength, getLightHours } from './lighting';
import { getBasilShare } from './neighbors';
import { getClimateSpeed, getFeedPlan, getFeedState, getPpm } from './nutrition';
import { isAsleep, isRipe } from './plantNeeds';

/** При такой влажности земли растение просит пить, а при таком запасе – есть */
const THIRSTY = 40;
const HUNGRY = 35;
/** Раствор крепче нормы во столько раз уже копит соли */
const STRONG = 1.5;
/** О меньшей задержке урожая не говорим, минуты */
const MIN_DELAY = 3;
/** Дальше так загадывать нет смысла, минуты */
const MAX_AHEAD = 180;
/** Запас считаем шагами по две минуты и не дальше десяти часов */
const STEP = 2;
const MAX_STOCK = 600;
/** Шаг, на котором смотрим, растёт ли напасть, в игровых днях */
const LOOK = 0.01;

const inTime = (minutes: number) => `примерно через ${minutes < 1 ? 'минуту' : formatMinutes(minutes)}`;
const times = (value: number) => value.toLocaleString('ru-RU', { maximumFractionDigits: 1 });

type Stock = 'water' | 'npk' | 'nutrition';

/** Через сколько минут запас закончится. Растение тем временем растёт, и расход меняется */
const countDown = (plant: PlantState, strain: SeedStrain, stocks: Partial<Record<Stock, number>>): number => {
  const { inventory, selectedEquipment } = useGameStore.getState();
  const volume = (inventory.find((i) => i.id === plant.potId)?.equipment as Pot | undefined)?.volumeMultiplier;
  const speed = getGrowthSpeed(plant);
  const isShortDay = getDayLength(selectedEquipment) <= FLOWERING_HOURS;
  const left = Object.entries(stocks) as [Stock, number][];
  for (let minutes = 0; minutes < MAX_STOCK; minutes += STEP) {
    const { stage, progress } = getLifeStage(plant, strain, (plant.growthDays ?? 0) + (minutes * 60 * speed) / DAY_DURATION_SECONDS, isShortDay);
    const use = getDrain({ ...plant, stage, progress }, strain, plant, volume);
    for (const stock of left) {
      const perStep = use[stock[0]] * STEP * 60;
      if (stock[1] <= perStep) return minutes + (stock[1] / perStep) * STEP;
      stock[1] -= perStep;
    }
  }
  return MAX_STOCK;
};

const getSettings = () => useGameStore.getState().selectedEquipment;

const foreseeWater = (plant: PlantState): string[] => {
  const strain = findStrain(plant.strainId);
  if (!strain || findSystem(plant.potId)) return [];
  const { thirst } = getDrain(plant, strain, plant);
  const { flood = 0, waterLevel } = plant;
  if (flood > FLOOD_LIMIT) {
    const seconds = (flood - FLOOD_LIMIT) / (flood - dryFlood(flood, 1, plant.substrateId, thirst));
    const loss = getFloodDamage(flood, FLOOD_LIMIT, seconds);
    return [loss >= plant.health ? 'Даже без полива корни не успеют просохнуть, и растение погибнет.'
      : `Без полива корни отойдут ${inTime(seconds / 60)}. Здоровья за это время уйдёт ещё ${Math.max(1, Math.round(loss))}%.`];
  }
  const { autoWaterId, autoWaterEnabled = true } = getSettings();
  const isAuto = !!autoWaterId && autoWaterEnabled;
  const list = !isAuto && waterLevel > THIRSTY ? [`Попросит пить ${inTime(countDown(plant, strain, { water: waterLevel - THIRSTY }))}.`] : [];
  if (isWetEnough(plant)) {
    const next = addFlood(plant);
    list.push(`Если полить сейчас, ${next > ROT_LIMIT ? 'корни начнут гнить' : next > FLOOD_LIMIT ? 'корни начнут задыхаться' : 'лишняя вода задержится у корней, и второй такой полив станет опасным'}.`);
  }
  return list;
};

const foreseeFood = (plant: PlantState): string[] => {
  const strain = findStrain(plant.strainId);
  if (!strain || plant.stage === 'seed') return [];
  const list: string[] = [];
  const { autoWaterId, autoWaterEnabled = true, tankNPK } = getSettings();
  const isFedByWater = !!findSystem(plant.potId) || (!!autoWaterId && autoWaterEnabled);
  if (getFeedState(plant) !== 'burn' && !isFedByWater) {
    const stocks = { npk: Math.min(plant.nitrogen, plant.phosphorus, plant.potassium) - HUNGRY, nutrition: plant.nutrition - HUNGRY };
    if (Math.min(stocks.npk, stocks.nutrition) > 0) list.push(`Если не кормить, проголодается ${inTime(countDown(plant, strain, stocks))}.`);
  }
  const strength = getPpm(tankNPK) / Math.max(1, getPpm(getFeedPlan(plant)));
  if (strength > STRONG) list.push(`Раствор в баке крепче нормы в ${times(strength)} раза: каждый полив будет оставлять соли.`);
  return list;
};

const foreseeAir = (plant: PlantState): string[] => {
  const ideal = findStrain(plant.strainId)?.idealConditions;
  const left = getMinutesToHarvest(plant);
  if (!ideal || left === null) return [];
  const best = { ...plant, temperature: (ideal.tempMin + ideal.tempMax) / 2, humidity: (ideal.humidityMin + ideal.humidityMax) / 2 };
  const delay = left * (1 - getClimateSpeed(plant) / getClimateSpeed(best));
  return [delay >= MIN_DELAY ? `Если воздух останется таким, урожай задержится на ${formatMinutes(delay)}.` : 'Воздух подходит: урожай из-за него не задержится.'];
};

const foreseeLight = (plant: PlantState): string[] => {
  const settings = getSettings();
  if (plant.isPhotoperiod && plant.stage !== 'flowering' && plant.stage !== 'fruiting') {
    const hours = getDayLength(settings);
    return [hours > FLOWERING_HOURS ? `При дне в ${hours} ч не зацветёт. Когда подрастёт, поставьте ${FLOWERING_HOURS} ч.` : 'День короткий: зацветёт, как только подрастёт.'];
  }
  const hours = getLightHours(settings);
  const left = getMinutesToHarvest(plant);
  if (left === null || !hours || settings.lightManualOverride !== null) return [];
  const best = getBestLightHours(plant);
  const delay = left * (1 - getHoursSpeed(hours, best) / getHoursSpeed(best, best));
  return delay >= MIN_DELAY ? [`При ${hours} ч света урожай задержится на ${formatMinutes(delay)}. Лучше всего ${best} ч.`] : ['Света столько, сколько нужно.'];
};

const foreseePests = (plant: PlantState): string[] => {
  const ideal = findStrain(plant.strainId)?.idealConditions;
  const { profile, season, helpers, climate } = useGameStore.getState();
  if (!ideal) return [];
  const box = EQUIPMENT_SHOP.boxes.find((b) => b.id === getSettings().boxId);
  const { temperature, humidity, stage } = plant;
  const next = stepAilments(
    { plant, stage, ideal, temperature, humidity, season, hasAirflow: climate?.hasAirflow ?? true, isOpen: !box || box.type === 'open', isOverfed: getFeedState(plant) === 'burn' },
    { days: LOOK, age: plant.growthDays ?? 0, level: profile.level, protection: box?.protection ?? 0, helpers, basil: getBasilShare(usePlantStore.getState().plants), isCalm: false },
  );
  return AILMENTS.filter(({ id }) => !plant.diseases.includes(id))
    .map(({ id, name, prevention }) => {
      const now = plant.pests?.[id] ?? 0;
      return { name, prevention, minutes: (((1 - now) * LOOK) / Math.max(1e-9, (next.pests?.[id] ?? 0) - now) * DAY_DURATION_SECONDS) / 60 };
    })
    .filter(({ minutes }) => minutes < MAX_AHEAD)
    .sort((a, b) => a.minutes - b.minutes)
    .map(({ name, prevention, minutes }) => `${name} появится ${inTime(minutes)}. ${prevention}.`);
};

const FORESEE: Record<Theme, (plant: PlantState) => string[]> = { water: foreseeWater, food: foreseeFood, air: foreseeAir, light: foreseeLight, pests: foreseePests };

/** Что будет с растением, если ничего не менять. Числа те же, по которым живёт сад */
export const getForecast = (plant: PlantState, theme: Theme): string[] =>
  isDead(plant) || isRipe(plant) || isAsleep(plant) ? [] : FORESEE[theme](plant);
