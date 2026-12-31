import { SIMULATION } from '../config/simulation';
import { findSystem } from './hydro';

const { absence } = SIMULATION;

export interface AwaySettings {
  autoWaterId: string | null;
  autoWaterEnabled?: boolean;
  autoFertilizerId: string | null;
  autoFertilizerEnabled?: boolean;
}

/** Ниже чего не опустятся вода и питание, пока игра закрыта. Автоматика и гидропоника держат больше */
export const getAwayFloors = (settings: AwaySettings, potId?: string | null) => {
  if (findSystem(potId)) return { water: absence.automatedFloor, food: absence.automatedFloor };
  return {
    water: settings.autoWaterId && (settings.autoWaterEnabled ?? true) ? absence.automatedFloor : absence.waterFloor,
    food: settings.autoFertilizerId && settings.autoFertilizerEnabled ? absence.automatedFloor : absence.nutritionFloor,
  };
};
