import type { Pot } from '../types/equipment';
import { PlantVariety } from '../types/plant';
import type { PlantState } from '../types/plant';
import { findStrain } from '../config/seeds/registry';
import { getWaves } from '../config/seeds/waves';
import { getNow } from './clock';
import { startNextTraining } from './training';

/** Сколько ещё раз с этого куста можно собрать урожай, считая ближайший */
export const getWavesLeft = (plant: PlantState): number => Math.max(1, getWaves(plant.variety) - (plant.wavesDone ?? 0));

/** Куст после сбора: снова зацветает или отрастает. null – он своё отдал */
export const startNextWave = (plant: PlantState): PlantState | null => {
  if (getWavesLeft(plant) <= 1) return null;
  const age = plant.growthDays ?? 0;
  const { organic, root } = plant.boosters ?? {};
  return {
    ...plant,
    wavesDone: (plant.wavesDone ?? 0) + 1,
    stage: 'flowering',
    progress: 0,
    // Возраст продолжает расти, поэтому дневник остаётся целым. Прожитое считается временем до цветения
    vegDurationDays: age - plant.seedDurationDays - plant.sproutDurationDays,
    daysInFlowering: 0,
    daysInFruiting: 0,
    ripeAt: undefined,
    training: startNextTraining(plant.training),
    lastGrowthUpdate: getNow(),
    // Бустер цветения действует на один сбор
    boosters: { ...(organic !== undefined && { organic }), ...(root !== undefined && { root }) },
    pollenTaken: undefined,
    pollinated: undefined,
    beeDays: undefined,
  };
};

/** Высокому подсолнуху нужен горшок не меньше этого */
const TALL_POT = 1.3;

/** Во сколько раз тесный горшок уменьшает урожай высокого подсолнуха */
export const getPotFactor = (plant: Pick<PlantState, 'variety' | 'strainId'>, pot?: Pot): number => {
  if (plant.variety !== PlantVariety.SUNFLOWER || findStrain(plant.strainId)?.form === 'teddy') return 1;
  return Math.min(1, 0.6 + (0.4 * (pot?.volumeMultiplier ?? 1)) / TALL_POT);
};
