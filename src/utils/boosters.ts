import { boosters } from '../config/equipment/boosters';
import type { Booster, BoosterKind } from '../types/equipment';
import { PlantVariety } from '../types/plant';
import type { PlantState } from '../types/plant';
import { isHerb } from '../config/seeds/waves';
import { isRipe } from './plantNeeds';

/** Польза, внесённая вовремя */
const EFFECT = { organic: 0.35, root: 0.1, bloom: 0.15, resin: 1 } satisfies Record<BoosterKind, number>;
/** Не вовремя удобрение даёт только четверть пользы, но и не вредит */
const WEAK = 0.25;

/** early – ещё рано, now – самое время, late – уже поздно */
export type BoosterTiming = 'early' | 'now' | 'late';

const isYoung = (p: PlantState) => p.stage === 'sprout' || p.stage === 'vegetative';

const TIMING: Record<BoosterKind, (p: PlantState) => BoosterTiming> = {
  organic: (p) => (p.stage === 'seed' ? 'early' : isYoung(p) ? 'now' : 'late'),
  root: (p) => (p.stage === 'seed' ? 'early' : isYoung(p) ? 'now' : 'late'),
  bloom: (p) => (p.stage === 'flowering' ? 'now' : p.stage === 'fruiting' ? 'late' : 'early'),
  resin: (p) => (p.stage === 'fruiting' || (p.stage === 'flowering' && p.progress >= 50) ? 'now' : 'early'),
};

export const getBoosterTiming = (kind: BoosterKind, plant: PlantState): BoosterTiming => TIMING[kind](plant);

const getStrength = (kind: BoosterKind, plant: PlantState): number => (getBoosterTiming(kind, plant) === 'now' ? 1 : WEAK);

/** Прибавка от уже внесённого удобрения. 0 – его не вносили */
export const getBoost = (plant: Pick<PlantState, 'boosters'>, kind: BoosterKind): number => EFFECT[kind] * (plant.boosters?.[kind] ?? 0);

export const suitsPlant = (kind: BoosterKind, plant: PlantState): boolean => (kind !== 'resin' || plant.variety === PlantVariety.WEED) && (kind !== 'bloom' || !isHerb(plant.variety));

/** Второй раз удобрение вносят, только если первый был не вовремя, а сейчас самое время */
export const canBoost = (kind: BoosterKind, plant: PlantState): boolean =>
  suitsPlant(kind, plant) && plant.health > 0 && !isRipe(plant) && getStrength(kind, plant) > (plant.boosters?.[kind] ?? 0);

export const applyBooster = (kind: BoosterKind, plant: PlantState): PlantState =>
  ({ ...plant, boosters: { ...plant.boosters, [kind]: getStrength(kind, plant) } });

const percent = (value: number) => `${Math.round(value * 100)}%`;
const DESCRIBE: Record<BoosterKind, (effect: number) => string> = {
  organic: (e) => `питание тратится на ${percent(e)} медленнее`,
  root: (e) => `рост быстрее на ${(e * 100).toLocaleString('ru-RU')}%`,
  bloom: (e) => `урожай больше на ${percent(e)}`,
  resin: (e) => `смолистость выше на ${e.toLocaleString('ru-RU')}`,
};
/** Что удобрение даст прямо сейчас */
export const describeOffer = (kind: BoosterKind, plant: PlantState): string => DESCRIBE[kind](EFFECT[kind] * getStrength(kind, plant));
/** Что даёт уже внесённое удобрение */
export const describeBoost = (kind: BoosterKind, plant: PlantState): string => DESCRIBE[kind](getBoost(plant, kind));

/** Удобрение из запаса, которое пора внести прямо сейчас */
export const findTimelyBooster = (plant: PlantState, inventory: { id: string; quantity: number }[]): Booster | undefined =>
  boosters.find((b) => inventory.some((i) => i.id === b.id && i.quantity > 0) && canBoost(b.kind, plant) && getBoosterTiming(b.kind, plant) === 'now');
