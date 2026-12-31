import { FLOWERING_DELAY_DAYS } from '../config/seeds/build';
import { EQUIPMENT_SHOP } from '../config/equipment';
import { findStrain } from '../config/seeds/registry';
import { SIMULATION } from '../config/simulation';
import type { useGameStore } from '../store/gameStore';
import type { Pot } from '../types/equipment';
import type { PlantState } from '../types/plant';
import { getAwayFloors } from './awayFloors';
import { getDrain, getLitersPerMinute } from './drain';
import { blurNeed } from './exam';
import { FLOOD_LIMIT, getDrySeconds, getFloodDamage, isDead } from './flooding';
import { formatMinutes, getGrowthSpeed } from './growthTime';
import { findSystem } from './hydro';
import { FLOWERING_HOURS, getDayLength } from './lighting';
import { addToLog, getClimateSpeed, getPpm, getPpmPerMl, getTankPlan, getYieldFactor } from './nutrition';
import { isGreenhouse } from './place';
import { getPlantNeed, isAsleep, isRipe } from './plantNeeds';
import type { PlantNeed } from './plantNeeds';
import { getSettingsLink } from './settingsLink';
import { NEED_ORDER, NEED_TITLES } from './todo';
import { getHealingDays } from './training';

type Game = ReturnType<typeof useGameStore.getState>;

/** На сколько уезжает игрок, в минутах */
export const TRIPS = [
  { minutes: 8 * 60, label: '8 часов' },
  { minutes: 24 * 60, label: 'Сутки' },
  { minutes: 48 * 60, label: '2 дня' },
  { minutes: 72 * 60, label: '3 дня' },
] as const;

const DAY_MINUTES = SIMULATION.time.dayDurationSeconds / 60;
/** Разницу меньше этой игрок не заметит, поэтому и совета не даём */
const WORTH = 0.03;

/** Пока хозяина нет, теплица не морозит растения: зима за это время могла и пройти */
const spare = (plant: PlantState, { selectedEquipment }: Game): PlantState => {
  const ideal = findStrain(plant.strainId)?.idealConditions;
  return isGreenhouse(selectedEquipment.boxId) && ideal ? { ...plant, frozen: undefined, temperature: Math.max(ideal.tempMin, plant.temperature) } : plant;
};

/** Возраст полной спелости в днях. Infinity – сорт не зацветёт, пока день длинный */
const getRipeAge = (plant: PlantState, isShortDay: boolean): number => {
  const strain = findStrain(plant.strainId);
  const { seedDurationDays: seed = 0, sproutDurationDays: sprout = 0, vegDurationDays, floweringDurationDays: flowering = 0, fruitingDurationDays: fruiting = 0 } = plant;
  if (!plant.isPhotoperiod) return seed + sprout + (vegDurationDays ?? strain?.autoflowerTransitionDays ?? 0) + flowering + fruiting;
  const isBlooming = plant.stage === 'flowering' || plant.stage === 'fruiting';
  if (!isShortDay && !isBlooming) return Infinity;
  const trigger = plant.floweringTriggerDay ?? Math.max(strain?.minVegDaysForFlowering ?? 0, plant.growthDays ?? 0);
  return trigger + FLOWERING_DELAY_DAYS + flowering + fruiting;
};

/** Через сколько секунд залитые корни снова задышат */
const getFloodSeconds = (plant: PlantState): number => {
  const strain = findStrain(plant.strainId);
  return strain ? getDrySeconds(plant.flood ?? 0, plant.substrateId, getDrain(plant, strain, plant).thirst) : 0;
};
const getFloodLoss = (plant: PlantState): number => getFloodDamage(plant.flood ?? 0, FLOOD_LIMIT, getFloodSeconds(plant));

export type Outcome = 'ripe' | 'ripens' | 'grows' | 'sleeps' | 'waits-light' | 'dies';

export interface PlantForecast {
  plant: PlantState;
  outcome: Outcome;
  /** Сколько минут до спелости при нынешнем уходе. null – не созреет */
  minutes: number | null;
  /** Влажность земли и питание к возвращению */
  water: number;
  food: number;
}

/** Каким будет растение, когда игрок вернётся. Условия во время отъезда те же, что в минуту ухода */
export const getPlantForecast = (current: PlantState, trip: number, game: Game): PlantForecast => {
  const plant = spare(current, game);
  const floors = getAwayFloors(game.selectedEquipment, plant.potId);
  const food = Math.min(plant.nutrition, plant.nitrogen, plant.phosphorus, plant.potassium);
  const now = { plant: current, minutes: null, water: plant.waterLevel, food };
  if (isRipe(plant)) return { ...now, outcome: 'ripe', minutes: 0 };
  // За несколько часов вода и питание всегда доходят до нижней границы
  const later = { ...now, water: Math.min(plant.waterLevel, floors.water), food: Math.min(food, floors.food) };
  if (getFloodLoss(plant) >= plant.health) return { ...later, outcome: 'dies' };
  if (isAsleep(plant)) return { ...later, outcome: 'sleeps' };
  const age = plant.growthDays ?? 0;
  const left = getRipeAge(plant, getDayLength(game.selectedEquipment) <= FLOWERING_HOURS) - age;
  if (left === Infinity) return { ...later, outcome: 'waits-light' };
  // После обрезки растение сначала вдвое медленнее залечивает срезы
  const minutes = Math.max(0, ((left + Math.min(left, getHealingDays(plant))) * DAY_MINUTES) / getGrowthSpeed(plant));
  return { ...later, minutes, outcome: minutes <= trip ? 'ripens' : 'grows' };
};

export interface LeavingTask {
  id: string;
  title: string;
  text: string;
  /** Куда ведёт. Если пусто, дело решается прямо здесь */
  to?: string;
  plant?: PlantState;
  need?: PlantNeed;
}

const getNames = (plants: PlantState[]) => `${findStrain(plants[0].strainId)?.name ?? 'Растение'}${plants.length > 1 ? ` и ещё ${plants.length - 1}` : ''}`;

const WHY: Partial<Record<PlantNeed['kind'], (plant: PlantState) => string>> = {
  harvest: () => 'место освободится для нового',
  water: (p) => (p.waterLevel <= 0 ? 'пока спит, расти не будет' : 'сама земля влажнее не станет'),
  feed: (p) => (p.nutrition <= 0 && p.stage !== 'seed' ? 'пока спит, расти не будет' : 'останется голодным до возвращения'),
  cold: () => 'пока холодно, расти не будет',
  flood: (p) => `корни задышат примерно через ${formatMinutes(getFloodSeconds(p) / 60)}`,
  flush: () => 'соли жгут корни и тормозят рост',
};

/** Что нужно сделать до отъезда */
export const getTasks = (plants: PlantState[], game: Game): LeavingTask[] => {
  const needs = plants.flatMap((plant) => {
    const need = blurNeed(plant, getPlantNeed(spare(plant, game)), game);
    return need ? [{ plant, need }] : [];
  });
  return NEED_ORDER.flatMap((kind) => {
    const same = needs.filter((n) => n.need.kind === kind);
    if (same.length === 0) return [];
    const { plant, need } = same[0];
    const why = WHY[kind]?.(plant);
    return [{ id: kind, title: NEED_TITLES[kind], text: `${getNames(same.map((n) => n.plant))}${why ? `: ${why}` : ''}`, plant, need }];
  });
};

/** Во сколько раз тяжелее выйдет урожай, если питание не опустится ниже, чем с дозатором */
const getDoserGain = (plants: PlantState[], trip: number, game: Game): number => {
  const { selectedEquipment } = game;
  const gains = plants.map((current) => {
    const plant = spare(current, game);
    const { minutes, outcome } = getPlantForecast(current, trip, game);
    if (findSystem(plant.potId) || (outcome !== 'ripens' && outcome !== 'grows') || minutes === null) return 1;
    const days = (Math.min(minutes, trip) / DAY_MINUTES) * getGrowthSpeed(plant);
    const crop = (level: number) => getYieldFactor({ feedLog: addToLog(plant.feedLog, days, {
      ...plant, stage: 'flowering', nitrogen: Math.min(plant.nitrogen, level), phosphorus: Math.min(plant.phosphorus, level), potassium: Math.min(plant.potassium, level),
    }) });
    return crop(getAwayFloors({ ...selectedEquipment, autoFertilizerId: 'any', autoFertilizerEnabled: true }).food) / crop(getAwayFloors(selectedEquipment).food);
  });
  return Math.max(1, ...gains);
};

/** Какое из своих семян займёт место дольше всего, но успеет созреть. Если не успевает ни одно, берём самое быстрое */
export const chooseSeed = (trip: number, { inventory, selectedEquipment }: Pick<Game, 'inventory' | 'selectedEquipment'>) => {
  const canBloom = getDayLength(selectedEquipment) <= FLOWERING_HOURS;
  const strains = inventory
    .filter((i) => i.type === 'seed' && i.quantity > 0)
    .flatMap((i) => findStrain(i.id) ?? [])
    .filter((s) => canBloom || s.floweringType !== 'photoperiod')
    .sort((a, b) => a.growthMinutes - b.growthMinutes);
  return strains.filter((s) => s.growthMinutes <= trip).at(-1) ?? strains[0] ?? null;
};

/** Что ещё поможет саду. Без этого тоже можно ехать */
export const getTips = (plants: PlantState[], trip: number, game: Game, freePlaces: number, canPlant: boolean): LeavingTask[] => {
  const tips: LeavingTask[] = [];
  const settings = game.selectedEquipment;
  const growing = plants.filter((p) => !isDead(p) && !isRipe(p));

  if (freePlaces > 0) {
    const seed = chooseSeed(trip, game);
    tips.push(canPlant && seed
      ? { id: 'plant', title: `Посадите ещё: свободных мест ${freePlaces}`, text: `Из ваших семян подойдёт ${seed.name}: растёт примерно ${formatMinutes(seed.growthMinutes)}` }
      : { id: 'shop', title: `Свободных мест: ${freePlaces}`, text: 'Чтобы посадить ещё, нужны семя, горшок и земля', to: '/shop' });
  }

  const waiting = growing.filter((p) => getPlantForecast(p, trip, game).outcome === 'waits-light');
  if (waiting.length > 0) {
    tips.push({ id: 'light', title: `Включите короткий день: ${FLOWERING_HOURS} часов`, text: `${getNames(waiting)}: иначе зацвести не сможет`, to: getSettingsLink(settings.lightManualOverride === 'on' || !settings.timerId ? 'light' : 'timer') });
  }

  // CO₂ здесь ни при чём: без него рост просто обычный
  const slow = growing.map((p) => ({ plant: p, loss: 1 - getClimateSpeed({ ...spare(p, game), isLit: false }) })).filter(({ loss }) => loss >= WORTH).sort((a, b) => b.loss - a.loss);
  if (slow.length > 0) {
    tips.push({ id: 'air', title: 'Поправьте воздух', text: `${getNames(slow.map((s) => s.plant))}: рост медленнее на ${Math.round(slow[0].loss * 100)}%, и так до вашего возвращения`, to: '/settings' });
  }

  const gain = getDoserGain(growing, trip, game) - 1;
  if (!(settings.autoFertilizerId && settings.autoFertilizerEnabled) && gain >= WORTH) {
    tips.push({
      id: 'doser', title: settings.autoFertilizerId ? 'Включите дозатор' : 'Поставьте дозатор удобрений', text: `Растения останутся сытыми: урожая до ${Math.round(gain * 100)}% больше`,
      to: settings.autoFertilizerId ? getSettingsLink('automation') : '/shop?category=automations',
    });
  }
  return tips;
};

export interface Supply {
  id: 'water' | 'food' | 'co2' | 'mist';
  name: string;
  /** Сколько осталось */
  left: string;
  /** На сколько этого хватит, пока игра открыта */
  lasts: string;
}

const formatLiters = (liters: number) => `${liters.toLocaleString('ru-RU', { maximumFractionDigits: 1 })} л`;

/** На сколько хватит запасов при открытой игре. Пока она закрыта, запасы почти не тратятся */
export const getSupplies = (plants: PlantState[], game: Game): Supply[] => {
  const { selectedEquipment: settings, inventory } = game;
  const growing = plants.filter((p) => !isDead(p) && !isRipe(p) && !isAsleep(p));
  const supplies: Supply[] = [];
  const litersPerMinute = growing.reduce((sum, p) => {
    const volume = (inventory.find((i) => i.id === p.potId)?.equipment as Pot | undefined)?.volumeMultiplier ?? 1;
    return sum + getLitersPerMinute(p, volume);
  }, 0);

  const tank = settings.tankWater ?? 0;
  if (litersPerMinute > 0) {
    const refills = settings.autoWaterEnabled !== false && EQUIPMENT_SHOP.automations.some((a) => a.id === settings.autoWaterId && a.autoRefill);
    supplies.push({ id: 'water', name: 'Вода в баке', left: formatLiters(tank), lasts: refills ? 'набирается сама' : tank <= 0 ? 'пусто' : `на ${formatMinutes(tank / litersPerMinute)}` });

    const plan = getTankPlan(growing);
    // Сколько питания в запасе: миллиграммы в баке и во флаконах
    const inTank = getPpm(settings.tankNPK ?? { n: 0, p: 0, k: 0 }) * tank;
    const bottles = inventory.flatMap((i) => {
      const config = i.type === 'fertilizer' && i.quantity > 0 ? EQUIPMENT_SHOP.fertilizers.find((f) => f.id === i.id) : undefined;
      return config ? [{ ml: i.quantity, mg: getPpm(getPpmPerMl(config, 1)) * i.quantity }] : [];
    });
    if (plan) {
      const mg = inTank + bottles.reduce((sum, b) => sum + b.mg, 0);
      const ml = Math.round(bottles.reduce((sum, b) => sum + b.ml, 0));
      const minutes = mg / (getPpm(plan) * litersPerMinute);
      supplies.push({ id: 'food', name: 'Удобрения', left: `${ml.toLocaleString('ru-RU')} мл`, lasts: minutes < 1 ? 'пусто' : `на ${formatMinutes(minutes)}` });
    }
  }

  if (settings.co2GeneratorId && settings.co2Mode !== 'off') {
    const hours = settings.co2Remaining ?? 0;
    supplies.push({ id: 'co2', name: 'CO₂ в баллоне', left: '', lasts: hours > 0 ? `на ${formatMinutes(hours * 60)} работы` : 'пусто' });
  }

  const humidifier = EQUIPMENT_SHOP.humidifiers.find((h) => h.id === settings.humidifierId);
  if (humidifier && settings.humidifierMode !== 'off') {
    const liters = settings.humidifierWater ?? 0;
    supplies.push({ id: 'mist', name: 'Вода в увлажнителе', left: formatLiters(liters), lasts: liters > 0 ? `на ${formatMinutes((liters / humidifier.evaporationRate) * 60)} работы` : 'пусто' });
  }
  return supplies;
};
