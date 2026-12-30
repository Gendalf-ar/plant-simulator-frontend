import { EQUIPMENT_SHOP } from '../config/equipment';
import { findStrain } from '../config/seeds/registry';

interface ClimateSettings {
  climateControllerId: string | null;
  targetTemperature: number | null;
  targetHumidity: number | null;
  targetCo2: number | null;
}

export interface ClimateTargets {
  temperature: number | null;
  humidity: number | null;
  co2: number | null;
  /** Значения подобрал контроллер, а не игрок */
  isAuto: boolean;
}

export const hasAutoTargets = (controllerId: string | null) =>
  EQUIPMENT_SHOP.climateControllers.some((c) => c.id === controllerId && c.autoTargets);

/** До скольких градусов охлаждает и греет кондиционер. Если есть климат-контроль с заданной температурой, командует он */
export const getCoolerTarget = (settings: ClimateSettings & { coolerTargetTemp?: number | null }, targets: ClimateTargets): number =>
  (settings.climateControllerId ? targets.temperature : null) ?? settings.coolerTargetTemp ?? 25;

/** До скольких градусов греет обогреватель. С климат-контролем командует он */
export const getHeaterTarget = (settings: ClimateSettings & { heaterTargetTemp?: number | null }, targets: ClimateTargets): number =>
  (settings.climateControllerId ? targets.temperature : null) ?? settings.heaterTargetTemp ?? 24;

/** Какой климат держать. Контроллер PRO сам берёт середину между пожеланиями всех растений в саду */
export const getClimateTargets = (settings: ClimateSettings, plants: { strainId: string }[]): ClimateTargets => {
  const manual = { temperature: settings.targetTemperature, humidity: settings.targetHumidity, co2: settings.targetCo2, isAuto: false };
  if (!hasAutoTargets(settings.climateControllerId)) return manual;
  const ideals = plants.flatMap((p) => findStrain(p.strainId)?.idealConditions ?? []);
  if (ideals.length === 0) return manual;
  const average = (pick: (ideal: (typeof ideals)[number]) => number) => Math.round(ideals.reduce((sum, i) => sum + pick(i), 0) / ideals.length * 10) / 10;
  return {
    temperature: average((i) => (i.tempMin + i.tempMax) / 2),
    humidity: average((i) => (i.humidityMin + i.humidityMax) / 2),
    co2: average((i) => (i.co2Min + i.co2Max) / 2),
    isAuto: true,
  };
};
