import { findStrain } from '../config/seeds/registry';
import { AILMENTS } from '../data/ailments';
import { TROUBLES } from '../data/knowledge';
import type { TroubleId } from '../data/knowledge';
import { DETAILS } from '../data/troubles';
import type { useGameStore } from '../store/gameStore';
import type { PlantState } from '../types/plant';
import { getAirAdvice } from './climateAdvice';
import type { AirTrouble } from './climateAdvice';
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

/** Что было не так именно с этим кустом, в числах */
export const explainTrouble = (id: TroubleId, plant: PlantState, settings: Settings, roomTemperature = plant.temperature): string | null => {
  const ideal = findStrain(plant.strainId)?.idealConditions;
  if (!ideal) return null;
  const humidity = `Сейчас влажность ${Math.round(plant.humidity)}%, а сорт любит ${ideal.humidityMin}–${ideal.humidityMax}%.`;
  // Что поможет именно здесь: приборы у всех разные
  const advise = (trouble: AirTrouble) => `${getAirAdvice(trouble, settings, roomTemperature, ideal.tempMax)}.`;
  switch (id) {
    case 'flood': return plant.care?.excess ? `Поливов по сырой земле: ${plant.care.excess} из ${plant.care.pours}.` : null;
    case 'dry': return `Влажность земли сейчас ${Math.round(plant.waterLevel)}%.`;
    case 'hungry': return `Азот ${Math.round(plant.nitrogen)}, фосфор ${Math.round(plant.phosphorus)}, калий ${Math.round(plant.potassium)}. Растению хорошо, когда всё не ниже 60.`;
    case 'salty': return `Солей у корней ${Math.round(plant.salts ?? 0)}, а опасно с 30.`;
    case 'ph': return `В баке pH ${settings.tankPH.toLocaleString('ru-RU', { maximumFractionDigits: 1 })}: корни берут только ${Math.round(getUptake(settings.tankPH) * 100)}% еды.`;
    case 'hot':
    case 'cold': return `Сейчас ${Math.round(plant.temperature)}°, а сорт любит ${ideal.tempMin}–${ideal.tempMax}°. ${advise(id)}`;
    case 'damp':
    case 'arid': return `${humidity} ${advise(id)}`;
    case 'dark': return `Лампа горит ${getLightHours(settings)} ч, а сорту нужно ${getBestLightHours(plant)} ч.`;
    case 'longday': return `Сейчас день длится ${getDayLength(settings)} ч, а зацветает сорт при ${FLOWERING_HOURS} ч и меньше.`;
    default: return AILMENTS.find((a) => a.id === id)?.kind === 'mold' ? humidity : null;
  }
};

/** Верная причина и похожие на неё. Порядок у каждого растения свой, но не скачет */
export const getOptions = (plantId: string, id: TroubleId, others: TroubleId[]): TroubleId[] => {
  // Если похожая беда тоже есть, этот ответ не был бы ошибкой
  const options = [id, ...DETAILS[id].similar.filter((other) => !others.includes(other))];
  const shift = [...plantId, ...id].reduce((sum, char) => sum + char.charCodeAt(0), 0) % options.length;
  return [...options.slice(shift), ...options.slice(0, shift)];
};
