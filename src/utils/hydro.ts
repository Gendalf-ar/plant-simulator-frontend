import { EQUIPMENT_SHOP } from '../config/equipment';
import { findStrain } from '../config/seeds/registry';
import type { HydroPart, HydroSystem } from '../types/equipment';
import type { PlantState } from '../types/plant';
import { getFeedPlan, getPpm } from './nutrition';
import type { Solution } from './nutrition';

/** Ниже этой влажности у корней насос подаёт раствор */
export const PUMP_LEVEL = 75;

/** Раствор считается точным, если он отличается от нормы не больше чем во столько раз */
const PPM_MIN = 0.75;
const PPM_MAX = 1.35;
const HYDRO_PH_MIN = 5.6;
const HYDRO_PH_MAX = 6.5;
/** Худший раствор замедляет рост на столько, умноженное на строгость системы */
const WORST_SPEED = 0.05;

export const findSystem = (potId?: string | null): HydroSystem | null =>
  EQUIPMENT_SHOP.hydroSystems.find((s) => s.id === potId) ?? null;

export const findPart = (id?: string | null): HydroPart | null => EQUIPMENT_SHOP.hydroParts.find((p) => p.id === id) ?? null;

/** Земля даёт вкус, раствор – только скорость: качество в гидропонике чуть ниже */
const HYDRO_QUALITY = -4;
export const getHydroQuality = (potId?: string | null): number => (findSystem(potId) ? HYDRO_QUALITY : 0);

type Stock = { id: string; quantity: number }[];
type Seated = Pick<PlantState, 'substrateId'>;

/** Сколько расходника нужно на урожай: порция или часы работы */
export const getPartNeed = (part: HydroPart, strainId?: string | null): number =>
  part.use === 'hours' ? Math.max(1, Math.ceil((findStrain(strainId)?.growthMinutes ?? 60) / 60)) : 1;

/** Сколько расходника свободно. Шарики не тратятся, но заняты, пока в них растут */
export const getPartLeft = (part: HydroPart, inventory: Stock, plants: Seated[]): number =>
  (inventory.find((i) => i.id === part.id)?.quantity ?? 0) - (part.use === 'forever' ? plants.filter((p) => p.substrateId === part.id).length : 0);

export const getPartUnit = (part: HydroPart, count: number): string => (part.use === 'hours' ? `${count} ч` : `${count} шт.`);

/** Чем посадить по умолчанию: тем, что уже есть, начиная с вечного */
export const choosePart = (system: HydroSystem, strainId: string | null, inventory: Stock, plants: Seated[]): string => {
  const parts = system.hydro.parts.map((id) => findPart(id)!);
  return (parts.find((part) => getPartLeft(part, inventory, plants) >= getPartNeed(part, strainId)) ?? parts[parts.length - 1]).id;
};

export interface HydroFit {
  /** От −1 (раствор вредит) до 1 (точно по норме) */
  score: number;
  trouble: 'weak' | 'strong' | 'acid' | 'alkaline' | null;
  /** Прибавка к скорости в процентах, может быть меньше нуля */
  speed: number;
}

/** Насколько раствор в баке подходит растению. Чем сложнее система, тем дороже ошибка */
export const getHydroFit = (system: HydroSystem, plant: Pick<PlantState, 'stage' | 'strainId' | 'substrateId'>, { npk, ph }: Solution): HydroFit => {
  const norm = getPpm(getFeedPlan(plant));
  const ratio = norm > 0 ? getPpm(npk) / norm : 1;
  // Крепость сравниваем в разах: вдвое слабее так же плохо, как вдвое крепче
  const ppmMiss = Math.min(1.5, Math.max(0, Math.log(PPM_MIN / Math.max(ratio, 0.01)), Math.log(Math.max(ratio, 0.01) / PPM_MAX)));
  const phMiss = Math.max(0, HYDRO_PH_MIN - ph, ph - HYDRO_PH_MAX);
  const score = Math.max(-1, 1 - system.hydro.strictness * (ppmMiss + phMiss));
  const trouble = ppmMiss + phMiss < 0.01 ? null
    : ppmMiss >= phMiss ? (ratio < 1 ? 'weak' : 'strong')
    : ph < HYDRO_PH_MIN ? 'acid' : 'alkaline';
  const speed = score > 0 ? system.hydro.bonus * score : WORST_SPEED * system.hydro.strictness * score;
  return { score, trouble, speed: Math.round(speed * 1000) / 10 };
};

/** Как гидропоника меняет скорость роста. В обычном горшке – никак */
export const getHydroSpeed = (plant: PlantState, solution: Solution): number => {
  const system = findSystem(plant.potId);
  return system ? 1 + getHydroFit(system, plant, solution).speed / 100 : 1;
};
