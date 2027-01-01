import { findStrain } from '../config/seeds/registry';
import { AILMENTS } from '../data/ailments';
import type { TroubleId } from '../data/knowledge';
import { DETAILS } from '../data/troubles';
import type { useGameStore } from '../store/gameStore';
import type { PlantState } from '../types/plant';
import { getAirAdvice } from './climateAdvice';
import type { AirTrouble } from './climateAdvice';
import { getBestLightHours } from './growthTime';
import { FLOWERING_HOURS, getDayLength, getLightHours } from './lighting';
import { getUptake } from './nutrition';

type Settings = ReturnType<typeof useGameStore.getState>['selectedEquipment'];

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
