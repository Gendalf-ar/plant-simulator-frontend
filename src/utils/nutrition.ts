import { EQUIPMENT_SHOP } from '../config/equipment';
import { IDEAL_CONDITIONS } from './constants';
import { findStrain } from '../config/seeds/registry';
import { findSubstrate } from './soil';
import { getLifeNeed } from './soilLife';
import type { Fertilizer } from '../types/equipment';
import { PlantVariety } from '../types/plant';
import type { PlantStage, PlantState } from '../types/plant';
import { POUR_GAIN } from './flooding';
import { isHerb } from '../config/seeds/waves';
import { npkLevelScore, rangeScore } from './conditions';

export interface NPK { n: number; p: number; k: number }
export const ELEMENTS = ['n', 'p', 'k'] as const;
export const ELEMENT_NAMES: Record<keyof NPK, string> = { n: 'Азот (N)', p: 'Фосфор (P)', k: 'Калий (K)' };

const VEG: NPK = { n: 3, p: 1, k: 2 };
/** Цветам и плодам больше всего нужен калий */
const BLOOM: NPK = { n: 1, p: 2, k: 3 };
/** Крепость раствора (ppm, это мг на литр) и состав для каждой стадии. Семени хватает того, что внутри него */
const STAGES: Record<PlantStage, { ppm: number; ratio: NPK }> = {
  seed: { ppm: 0, ratio: VEG },
  sprout: { ppm: 180, ratio: VEG },
  vegetative: { ppm: 300, ratio: VEG },
  flowering: { ppm: 360, ratio: BLOOM },
  fruiting: { ppm: 300, ratio: BLOOM },
};
/** Кактусы едят мало: и раствор им нужен слабее, и запас в земле уходит медленнее */
const CACTUS_DIET = 0.7;
/** Насколько состав зависит от сорта. Остальное решает стадия */
const STRAIN_SHARE = 0.25;

/** Столько N, P и K даёт один полив раствором по норме. С запасом: в дождь поливать приходится реже, а едят растения всегда */
const GAIN = 45;
const POUR_LITERS = 0.5;

/** Во сколько раз раствор может быть крепче нормы без вреда: для суммы и для одного элемента */
const SAFE_TOTAL = 1.5;
const SAFE_ELEMENT = 2.2;
const SALT_RATE = 35;
/** С этого уровня соли жгут корни */
export const SALT_LIMIT = 30;

/** pH, при котором корни берут всё. За единицу в стороне теряется треть питания */
export const PH_MIN = 5.5;
export const PH_MAX = 6.8;
export const PH_BEST = 6.2;
/** Вода из крана */
export const TAP_PH = 7.4;

export const getPpm = ({ n, p, k }: NPK): number => n + p + k;
const share = (v: NPK): NPK => ({ n: v.n / getPpm(v), p: v.p / getPpm(v), k: v.k / getPpm(v) });
const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

type Eater = Pick<PlantState, 'stage' | 'strainId' | 'substrateId' | 'soilLife'>;

/** Травы всю жизнь растят листья, поэтому и едят как растущий куст */
const getMenu = ({ stage, strainId }: Eater) =>
  STAGES[(stage === 'flowering' || stage === 'fruiting') && isHerb(findStrain(strainId)?.category) ? 'vegetative' : stage];

const getRatio = (plant: Eater): NPK => {
  const byStage = share(getMenu(plant).ratio);
  const own = findStrain(plant.strainId)?.idealConditions?.npk;
  if (!own) return byStage;
  const byStrain = share(own);
  const mix = (el: keyof NPK) => byStage[el] * (1 - STRAIN_SHARE) + byStrain[el] * STRAIN_SHARE;
  return { n: mix('n'), p: mix('p'), k: mix('k') };
};

/** Бедный грунт быстро теряет питание и просит раствор крепче, жирный – слабее */
const getSoilNeed = (substrateId?: string): number => {
  const soil = findSubstrate(substrateId);
  return soil ? clamp(soil.waterRetention * (20 / soil.cec), 0.7, 2) : 1;
};

/** Сколько еды нужно виду по сравнению с обычным растением */
export const getDiet = (strainId?: string): number => (findStrain(strainId)?.category === PlantVariety.CACTUS ? CACTUS_DIET : 1);

/** Какой раствор нужен растению сейчас, ppm */
export const getFeedPlan = (plant: Eater): NPK => {
  const total = getMenu(plant).ppm * getDiet(plant.strainId) * getSoilNeed(plant.substrateId) * getLifeNeed(plant.soilLife);
  const ratio = getRatio(plant);
  return { n: total * ratio.n, p: total * ratio.p, k: total * ratio.k };
};

/** Норма, от которой считают пережог. Живая земля просит меньше, но обычный раствор её не жжёт */
export const getSafePlan = (plant: Eater): NPK => getFeedPlan({ ...plant, soilLife: undefined });

/** Раствор для общего бака: среднее между нормами всех, кто уже ест */
export const getTankPlan = (plants: (Eater & Pick<PlantState, 'progress'>)[]): NPK | null => {
  const plans = plants.filter((p) => p.stage !== 'seed' && !(p.stage === 'fruiting' && p.progress >= 100)).map(getFeedPlan);
  if (plans.length === 0) return null;
  const average = (el: keyof NPK) => plans.reduce((sum, plan) => sum + plan[el], 0) / plans.length;
  return { n: average('n'), p: average('p'), k: average('k') };
};

/** Какую долю питания корни усвоят при таком pH */
export const getUptake = (ph: number): number => clamp(1 - Math.max(0, PH_MIN - ph, ph - PH_MAX) / 3, 0.2, 1);

export interface Solution { npk: NPK; ph: number; /** Микроэлементы: 0 – нет, 1 – полный набор */ micro: number }
type Fed = Eater & Pick<PlantState, 'waterLevel' | 'nutrition' | 'nitrogen' | 'phosphorus' | 'potassium' | 'salts' | 'micro'>;
type Meal = Pick<PlantState, 'waterLevel' | 'nutrition' | 'nitrogen' | 'phosphorus' | 'potassium' | 'salts' | 'micro'>;

/** Полив из бака: вода, питание по нормам стадии и соли, если раствор слишком крепкий */
export const applyWatering = (plant: Fed, volume: number, { npk, ph, micro }: Solution): Meal => {
  const pour = volume / POUR_LITERS;
  const uptake = getUptake(ph);
  // Норма для грунта уже учитывает потери, поэтому питание считаем от нормы для обычного грунта
  const base = getFeedPlan({ ...plant, substrateId: undefined, soilLife: undefined });
  const plan = getSafePlan(plant);
  const isEating = getPpm(base) > 0;
  const gain = (el: keyof NPK) => (isEating ? Math.min(90, GAIN * (npk[el] / base[el]) * uptake) * pour : 0);
  const n = gain('n');
  const p = gain('p');
  const k = gain('k');

  const strength = isEating ? getPpm(npk) / getPpm(plan) : 0;
  const strongest = isEating ? Math.max(...ELEMENTS.map((el) => npk[el] / plan[el])) : 0;
  const excess = Math.max(0, strength - SAFE_TOTAL, strongest - SAFE_ELEMENT);
  // Слишком кислая или щелочная вода жжёт корни сама по себе
  const acid = Math.max(0, PH_MIN - 1.5 - ph, ph - PH_MAX - 1.7) * 15;
  const washed = (plant.salts ?? 0) * (strength < 0.5 ? 0.6 : 0.9);
  return {
    waterLevel: Math.min(100, plant.waterLevel + POUR_GAIN),
    nutrition: Math.min(100, plant.nutrition + (n + p + k) / 2),
    nitrogen: Math.min(100, plant.nitrogen + n),
    phosphorus: Math.min(100, plant.phosphorus + p),
    potassium: Math.min(100, plant.potassium + k),
    salts: Math.min(100, washed + Math.min(60, excess * SALT_RATE) + Math.min(40, acid)),
    // Чистая вода микроэлементов не добавляет, но и не отнимает
    micro: strength > 0.2 ? ((plant.micro ?? 0) + micro) / 2 : plant.micro ?? 0,
  };
};

/** Промывка чистой водой: уносит соли и немного питания */
export const flushSoil = <T extends Meal>(plant: T): T => ({
  ...plant,
  waterLevel: 100,
  salts: (plant.salts ?? 0) * 0.25,
  nitrogen: Math.max(0, plant.nitrogen - 10),
  phosphorus: Math.max(0, plant.phosphorus - 10),
  potassium: Math.max(0, plant.potassium - 10),
});

/** Насколько растение сыто с учётом стадии: в росте важнее азот, в цвету – калий и фосфор */
export const getFeedScore = (plant: Eater & Pick<PlantState, 'nitrogen' | 'phosphorus' | 'potassium'>): number => {
  if (plant.stage === 'seed') return 1;
  const ratio = getRatio(plant);
  return ratio.n * npkLevelScore(plant.nitrogen) + ratio.p * npkLevelScore(plant.phosphorus) + ratio.k * npkLevelScore(plant.potassium);
};

/** Ожог корней: 0 – нет, 1 – самый сильный */
export const getBurn = (salts = 0): number => clamp((salts - SALT_LIMIT) / (100 - SALT_LIMIT), 0, 1);

/** Как питание меняет скорость роста: голодное растёт на пятую часть медленнее, сытое чуть быстрее обычного, обожжённое вдвое медленнее */
export const getFeedSpeed = (plant: PlantState): number => (0.8 + 0.25 * getFeedScore(plant)) * (1 - 0.5 * getBurn(plant.salts));

/** Как климат меняет скорость роста: жара, холод и сушь тормозят, лишний CO₂ помогает, но только на свету */
export const getClimateSpeed = (plant: PlantState): number => {
  const ideal = findStrain(plant.strainId)?.idealConditions ?? IDEAL_CONDITIONS[plant.variety];
  if (!ideal) return 1;
  const air = (rangeScore(plant.temperature, ideal.tempMin, ideal.tempMax) + rangeScore(plant.humidity, ideal.humidityMin, ideal.humidityMax)) / 2;
  const co2 = plant.isLit === false ? 0 : clamp((plant.co2 - 450) / Math.max(100, (ideal.co2Min + ideal.co2Max) / 2 - 450), 0, 1);
  return (0.8 + 0.2 * air) * (1 + 0.08 * co2);
};

/** Дневник питания за всю жизнь растения. Из него складываются вес и качество урожая */
export interface FeedLog { days: number; score: number; burn: number; micro: number }

export const addToLog = (log: FeedLog | undefined, days: number, plant: PlantState): FeedLog | undefined => {
  if (days <= 0 || plant.stage === 'seed') return log;
  const { days: d, score, burn, micro } = log ?? { days: 0, score: 0, burn: 0, micro: 0 };
  return { days: d + days, score: score + days * getFeedScore(plant), burn: burn + days * getBurn(plant.salts), micro: micro + days * (plant.micro ?? 0) };
};

const average = ({ days, score, burn, micro }: FeedLog) => ({ score: score / days, burn: burn / days, micro: micro / days });

/** Насколько вес урожая отличается от обычного: от −50% у голодного до +5% у того, кто получал все микроэлементы */
export const getYieldFactor = ({ feedLog }: Pick<PlantState, 'feedLog'>): number => {
  if (!feedLog?.days) return 1;
  const { score, burn, micro } = average(feedLog);
  return (0.65 + 0.35 * score) * (1 + 0.05 * micro) * (1 - 0.3 * burn);
};

/** Питание в оценке качества: половина за сегодняшний день, половина за всю жизнь */
export const getFeedQuality = (plant: PlantState): number => {
  const now = getFeedScore(plant);
  return plant.feedLog?.days ? (now + average(plant.feedLog).score) / 2 : now;
};

export type FeedState = 'burn' | 'hungry' | 'low' | 'good';
export const getFeedState = (plant: PlantState): FeedState => {
  if ((plant.salts ?? 0) > SALT_LIMIT) return 'burn';
  const score = getFeedScore(plant);
  return score < 0.5 ? 'hungry' : score < 0.85 ? 'low' : 'good';
};

/** Чего не хватает сильнее всего */
export const getShortage = (plant: PlantState): keyof NPK | null => {
  const levels: NPK = { n: plant.nitrogen, p: plant.phosphorus, k: plant.potassium };
  const lowest = ELEMENTS.reduce((a, b) => (levels[b] < levels[a] ? b : a));
  return npkLevelScore(levels[lowest]) < 0.85 ? lowest : null;
};

/** Набор микроэлементов в удобрении */
export const getMicro = ({ tier }: Pick<Fertilizer, 'tier'>): number => ({ 1: 0.3, 2: 0.65, 3: 1 })[tier];

/** Сколько ppm даёт миллилитр удобрения в таком объёме воды */
export const getPpmPerMl = ({ npkPercent }: Pick<Fertilizer, 'npkPercent'>, liters: number): NPK => ({
  n: (npkPercent.n * 10) / liters, p: (npkPercent.p * 10) / liters, k: (npkPercent.k * 10) / liters,
});

/** Удобрение и доза, которые сильнее всего приблизят раствор к норме. null – ближе уже не сделать */
export const chooseDose = (current: NPK, plan: NPK, liters: number, stock: { id: string; quantity: number }[]): { config: Fertilizer; ml: number } | null => {
  let best: { config: Fertilizer; ml: number; gain: number } | null = null;
  for (const { id, quantity } of stock) {
    const config = EQUIPMENT_SHOP.fertilizers.find((f) => f.id === id);
    if (!config || quantity <= 0) continue;
    const step = getPpmPerMl(config, liters);
    const dot = ELEMENTS.reduce((sum, el) => sum + (plan[el] - current[el]) * step[el], 0);
    const size = ELEMENTS.reduce((sum, el) => sum + step[el] ** 2, 0);
    const ml = Math.min(quantity, dot / size);
    if (ml * getPpm(step) < 3) continue;
    // Из двух одинаково подходящих берём то, где больше микроэлементов
    const gain = (2 * ml * dot - ml ** 2 * size) * (1 + config.tier * 0.01);
    if (!best || gain > best.gain) best = { config, ml, gain };
  }
  return best && { config: best.config, ml: best.ml };
};
