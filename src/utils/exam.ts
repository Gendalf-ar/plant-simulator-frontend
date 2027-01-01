import { findStrain } from '../config/seeds/registry';
import { AILMENTS } from '../data/ailments';
import { TROUBLES } from '../data/knowledge';
import type { TroubleId } from '../data/knowledge';
import type { useGameStore } from '../store/gameStore';
import type { PlantState } from '../types/plant';
import { getFloodState, isDead } from './flooding';
import { getBestLightHours } from './growthTime';
import { getExamKey } from '../store/knowledge';
import { getKnowledge } from './knowledge';
import type { Learned } from './knowledge';
import { FLOWERING_HOURS, getDayLength, getLightHours } from './lighting';
import { getFeedScore, getFeedState, getPpm, getUptake } from './nutrition';
import { isRipe } from './plantNeeds';
import type { PlantNeed } from './plantNeeds';

type Game = ReturnType<typeof useGameStore.getState>;
type Settings = Game['selectedEquipment'];

/** Насколько воздух должен отойти от нормы, чтобы это было видно по листьям */
const AIR_GAP = { temperature: 3, humidity: 10 };
const DRY_BELOW = 30;
const STARVING = 20;
/** Короткий день для цветения – не темнота, поэтому фотопериодным хватает двенадцати часов */
const DARK_GAP = 4;

const isIll = (plant: PlantState, id: string) => plant.diseases.includes(id) && !plant.helped?.includes(id);

/** Все беды растения, от главной к мелочам */
export const findTroubles = (plant: PlantState, settings: Settings): TroubleId[] => {
  const ideal = findStrain(plant.strainId)?.idealConditions;
  if (!ideal || isDead(plant) || isRipe(plant)) return [];
  const isSeed = plant.stage === 'seed';
  const timer = getLightHours(settings);
  const checks: [TroubleId, boolean][] = [
    ['flood', getFloodState(plant) !== 'none'],
    ['salty', getFeedState(plant) === 'burn'],
    ...AILMENTS.map(({ id }): [TroubleId, boolean] => [id, isIll(plant, id)]),
    ['dry', plant.waterLevel < DRY_BELOW],
    ['hot', plant.temperature > ideal.tempMax + AIR_GAP.temperature],
    ['cold', plant.temperature < ideal.tempMin - AIR_GAP.temperature],
    ['ph', !isSeed && getPpm(settings.tankNPK) > 20 && getUptake(settings.tankPH) < 0.75 && getFeedScore(plant) < 0.85],
    ['hungry', !isSeed && (getFeedState(plant) === 'hungry' || plant.nutrition < STARVING)],
    ['damp', plant.humidity > ideal.humidityMax + AIR_GAP.humidity],
    ['arid', plant.humidity < ideal.humidityMin - AIR_GAP.humidity],
    ['dark', !isSeed && settings.lightManualOverride === null && timer !== null && timer < Math.min(getBestLightHours(plant), plant.isPhotoperiod ? FLOWERING_HOURS : 24) - DARK_GAP],
    ['longday', plant.isPhotoperiod && plant.stage === 'vegetative' && plant.progress >= 100 && getDayLength(settings) > FLOWERING_HOURS],
  ];
  return checks.filter(([, isHere]) => isHere).map(([id]) => id);
};

/** Причину игрок пока не знает: видны только признаки */
export const isMystery = (plant: PlantState, id: TroubleId, game: Learned & Pick<Game, 'exams'>): boolean => {
  const { theme, isUrgent } = TROUBLES[id];
  if (isUrgent || getKnowledge(game, theme).step > 0) return false;
  return !(getExamKey(plant.plantId, id) in game.exams);
};

/** То, что нужно растению. Пока игрок не знает причины, вместо неё признак */
export const blurNeed = (plant: PlantState, need: PlantNeed | null, game: Learned & Pick<Game, 'exams'>): PlantNeed | null => {
  if (!need || (need.kind !== 'disease' && need.kind !== 'pest' && need.kind !== 'flush')) return need;
  const id = need.kind === 'flush' ? 'salty' : AILMENTS.find((a) => isIll(plant, a.id))?.id;
  return id && isMystery(plant, id, game) ? { kind: 'exam', icon: 'status.critical', label: TROUBLES[id].sign } : need;
};
