import type { SeedStrain } from '../config/seeds/types';
import { findStrain } from '../config/seeds/registry';
import { SIMULATION } from '../config/simulation';
import type { PlantState } from '../types/plant';
import { getThirst } from './air';
import { POUR_GAIN } from './flooding';
import { getBoost } from './boosters';
import { DAY_DURATION_SECONDS, IDEAL_CONDITIONS } from './constants';
import { getWaterAppetite, STAGE_APPETITE } from './lifeStage';
import { getNatureAppetite } from './nature';
import { getDiet } from './nutrition';
import { findSubstrate } from './soil';
import { getLifeNeed } from './soilLife';

const { dailyDrain } = SIMULATION;

/** Сколько воды и питания уходит за секунду. volume – во сколько раз горшок больше обычного */
export const getDrain = (plant: PlantState, strain: SeedStrain, air: { temperature: number; humidity: number }, volume = 1) => {
  const substrate = findSubstrate(plant.substrateId);
  const appetite = (strain.appetite ?? 1) * getNatureAppetite(plant);
  const hunger = appetite * getDiet(plant.strainId);
  // Сухой и тёплый воздух тянет воду, сырой почти не берёт. Погода и утепление бокса уже учтены в этом воздухе
  const thirst = getThirst(air, strain.idealConditions ?? IDEAL_CONDITIONS[plant.variety]);
  const thrift = (1 - getBoost(plant, 'organic')) * getLifeNeed(plant.soilLife);
  const stage = STAGE_APPETITE[plant.stage];
  return {
    thirst,
    water: ((dailyDrain.water / DAY_DURATION_SECONDS) * getWaterAppetite(plant.stage, plant.progress) * appetite * thirst) / (substrate?.waterRetention ?? 1) / (volume || 1),
    npk: (((dailyDrain.npk / DAY_DURATION_SECONDS) * stage.npk * hunger) / ((substrate?.cec ?? 20) / 20)) * thrift,
    // Питательный субстрат сам кормит растение: 1 – обычный расход
    nutrition: (((dailyDrain.nutrition / DAY_DURATION_SECONDS) * stage.nutrition * hunger) / (0.5 + 0.5 * (substrate?.nutritionBonus ?? 1))) * thrift,
  };
};

/** Столько литров выливает один полив в обычный горшок */
const POUR = 0.5;

/** Сколько литров воды из бака растение выпивает за минуту при нынешнем воздухе */
export const getLitersPerMinute = (plant: PlantState, volume = 1): number => {
  const strain = findStrain(plant.strainId);
  return strain ? (getDrain(plant, strain, plant, volume).water * 60 * POUR * volume) / POUR_GAIN : 0;
};
