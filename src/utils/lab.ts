import type { SeedStrain } from '../config/seeds/types';
import { SIMULATION } from '../config/simulation';
import { findAilment } from '../data/ailments';
import { describeStage } from '../data/labText';
import type { PlantState } from '../types/plant';
import { getAilmentDrain, stepAilments } from './ailments';
import { getThirst } from './air';
import { addClimate } from './climateLog';
import { rangeScore } from './conditions';
import { addPoint, trackCare } from './diary';
import { addFlood, dryFlood, getFloodDamage, getFloodSpeed, getFloodState } from './flooding';
import { getBestLightHours, getHoursSpeed } from './growthTime';
import { getLifeStage, STAGE_APPETITE } from './lifeStage';
import { FLOWERING_HOURS } from './lighting';
import { addToLog, applyWatering, getBurn, getClimateSpeed, getDiet, getFeedPlan, getFeedScore, getFeedSpeed, getFeedState, getUptake, getYieldFactor, PH_BEST } from './nutrition';
import { isAsleep, isRipe } from './plantNeeds';
import { calculateQuality } from './qualityCalculator';
import { explainQuality, getBestCo2 } from './qualityReport';
import type { QualityLine } from './qualityReport';
import { findSubstrate, getSoilSpeed } from './soil';

/** Условия, в которых растёт одно растение опыта. Держатся ровно от семени до урожая */
export interface LabSetup {
  temperature: number;
  humidity: number;
  /** Сколько часов в сутки горит свет */
  hours: number;
  /** Сколько часов горит свет, когда фотопериодный сорт подрос и может зацвести */
  bloomHours: number;
  /** Раз в сколько дней поливать. 0 – когда подсохнет земля */
  watering: number;
  /** Крепость раствора в процентах от нормы */
  feed: number;
  ph: number;
}

export type LabFactor = keyof LabSetup;

export type LabEventKind = 'stage' | 'warning' | 'danger' | 'end';
export interface LabEvent { day: number; kind: LabEventKind; text: string }
export interface LabFrame { day: number; plant: PlantState }

export type LabOutcome = 'ripe' | 'dead' | 'stuck';

export interface LabRun {
  setup: LabSetup;
  frames: LabFrame[];
  events: LabEvent[];
  outcome: LabOutcome;
  /** День, когда опыт с этим растением закончился */
  days: number;
  quality: number;
  /** Урожай в процентах от того, что даёт это растение при идеальном уходе */
  harvest: number;
  /** Что испортило урожай, от главного к мелочам */
  lines: QualityLine[];
}

const DAY = SIMULATION.time.dayDurationSeconds;
const { dailyDrain } = SIMULATION;
const POT = 'pot-medium';
const SOIL = 'substrate-soil-universal';
const POT_HEALTH = 10;
const POUR_LITERS = 0.5;
/** Земля свежая: молодому растению еды в ней хватает */
const FRESH_SOIL = 85;
/** «Когда подсохнет» – это при такой влажности земли */
const DRY_AT = 45;
/** Лаборатория не прощает того, что прощает сад: столько дней растение живёт без воды и на последнем издыхании */
const DROUGHT_DAYS = 3;
const DYING_DAYS = 4;
/** Во сколько раз дольше обычного ждём урожая, прежде чем закончить опыт */
const PATIENCE = 2.2;
const FRAMES = 240;

export const getIdealSetup = ({ idealConditions: ideal }: SeedStrain): LabSetup => ({
  temperature: Math.round((ideal.tempMin + ideal.tempMax) / 2),
  humidity: Math.round((ideal.humidityMin + ideal.humidityMax) / 2),
  hours: ideal.photoperiodVeg,
  bloomHours: ideal.photoperiodFlower,
  watering: 0,
  feed: 100,
  ph: PH_BEST,
});

const createPlant = (strain: SeedStrain, co2: number, setup: LabSetup): PlantState => {
  const isPhotoperiod = strain.floweringType === 'photoperiod';
  return {
    // Номер один на всех: стойкость к болезням у растений опыта одинаковая
    plantId: 'lab', variety: strain.category, strainId: strain.id, isAutoflower: !isPhotoperiod, isPhotoperiod,
    stage: 'seed', progress: 0, plantedAt: 0, plantedAtDay: 0, totalGrowthTime: strain.growthMinutes * 60, totalDays: (strain.growthMinutes * 60) / DAY,
    health: 100, waterLevel: 100, lightLevel: 100, nutrition: 100, nitrogen: FRESH_SOIL, phosphorus: FRESH_SOIL, potassium: FRESH_SOIL,
    temperature: setup.temperature, humidity: setup.humidity, co2, potId: POT, substrateId: SOIL,
    diseases: [], quality: null, photoperiod: setup.hours, humidifierWater: 0, lastAutoWaterTime: 0, substrateMoisture: 100, uvBonus: 1, irBonus: 1,
    seedDurationDays: strain.seedDurationDays, sproutDurationDays: strain.sproutDurationDays,
    vegDurationDays: isPhotoperiod ? null : strain.autoflowerTransitionDays,
    floweringDurationDays: strain.floweringDurationDays, fruitingDurationDays: strain.fruitingDurationDays,
    seedElapsedDays: 0, sproutElapsedDays: 0, daysInVeg: 0, floweringTriggerDay: null, daysInFlowering: 0, daysInFruiting: 0,
    growthDays: 0, lastGrowthUpdate: 0,
  };
};

/** Как температура меняет рост: чем дальше от нормы, тем быстрее он останавливается совсем */
const getHeatSpeed = (temperature: number, { tempMin, tempMax }: SeedStrain['idealConditions']): number => {
  if (temperature < tempMin) return Math.max(0, 1 - ((tempMin - temperature) / 12) ** 1.3);
  return Math.max(0, 1 - (Math.max(0, temperature - tempMax) / 11) ** 1.5);
};

/** Сухой воздух закрывает устьица, а без них лист не растёт. В сыром воздухе лист почти не испаряет воду и хуже берёт питание */
const getAirSpeed = (humidity: number, { humidityMin, humidityMax }: SeedStrain['idealConditions']): number =>
  Math.max(0.3, 1 - 0.018 * Math.max(0, humidityMin - humidity) - 0.008 * Math.max(0, humidity - humidityMax));

/** Сколько света достаётся растению. Пара лишних или недостающих часов роли не играет, а дальше оно голодает */
const getLightShare = (hours: number, best: number): number => Math.max(0.15, 1 - 0.09 * Math.max(0, best - hours - 3));

/** Отчего погибло растение: то, что мешало ему сильнее всего */
const findKiller = (plant: PlantState, setup: LabSetup, light: number, { idealConditions: ideal }: SeedStrain): string => {
  if (getFloodState(plant) !== 'none') return 'Погибло: корни сгнили от перелива';
  const reasons: [number, string][] = [
    [1 - rangeScore(setup.temperature, ideal.tempMin, ideal.tempMax), setup.temperature > ideal.tempMax ? 'Погибло от жары' : 'Погибло от холода'],
    [getBurn(plant.salts), 'Погибло: соли сожгли корни'],
    [1 - light, 'Погибло без света'],
    [plant.diseases.length * 0.4, `Погибло от болезни: ${findAilment(plant.diseases[0])?.name.toLowerCase() ?? ''}`],
    [1 - getFeedScore(plant), 'Погибло от голода'],
  ];
  return reasons.sort((a, b) => b[0] - a[0])[0][1];
};

/** Вся жизнь растения в заданных условиях. Правила те же, что в саду, но условия не меняются, а ошибки не прощаются */
export const runLab = (strain: SeedStrain, setup: LabSetup): LabRun => {
  const ideal = strain.idealConditions;
  const co2 = getBestCo2(ideal);
  let plant = createPlant(strain, co2, setup);
  const maxDays = plant.totalDays * PATIENCE;
  // У долгих сортов шаг длиннее, иначе опыт считался бы слишком долго
  const seconds = Math.min(60, Math.max(10, (plant.totalDays * DAY) / 1500));
  const days = seconds / DAY;
  const frameDays = maxDays / FRAMES / 2;
  const thirst = getThirst(setup, ideal);
  // Корни, которым вода не по вкусу, растут хуже и сами
  const comfort = getHeatSpeed(setup.temperature, ideal) * getAirSpeed(setup.humidity, ideal) * (0.4 + 0.6 * getUptake(setup.ph));
  // Несколько лишних градусов только тормозят рост, а большая жара и холод убивают
  const heatStress = Math.min(1, Math.max(0, ideal.tempMin - setup.temperature - 6, setup.temperature - ideal.tempMax - 6) / 8);

  const frames: LabFrame[] = [{ day: 0, plant }];
  const events: LabEvent[] = [];
  const seen = new Set<string>();
  const report = (key: string, day: number, kind: LabEventKind, text: string) => {
    if (seen.has(key)) return;
    seen.add(key);
    events.push({ day, kind, text });
  };

  let outcome: LabOutcome = 'stuck';
  let sinceWater = 0;
  let dryDays = 0;
  let dyingDays = 0;
  let lightSum = 0;
  let day = 0;
  let steps = 0;

  while (day < maxDays) {
    day += days;
    steps += 1;
    const canBloom = plant.isPhotoperiod && (plant.growthDays ?? 0) >= strain.minVegDaysForFlowering;
    const hours = canBloom ? setup.bloomHours : setup.hours;
    const isLit = (day % 1) * 24 < hours;
    const light = getLightShare(hours, getBestLightHours(plant));
    lightSum += light;

    const speed = isAsleep(plant) ? 0
      : getHoursSpeed(hours, getBestLightHours(plant)) * light * comfort * getFeedSpeed(plant) * getClimateSpeed(plant) * getSoilSpeed(plant) * getFloodSpeed(plant);
    const age = (plant.growthDays ?? 0) + days * speed;
    const life = getLifeStage(plant, strain, age, hours <= FLOWERING_HOURS);
    if (life.stage !== plant.stage) report(life.stage, day, 'stage', describeStage(life.stage, strain.category));

    // Расход воды и питания
    const appetite = STAGE_APPETITE[life.stage];
    const soil = findSubstrate(SOIL)!;
    const hunger = strain.appetite * getDiet(strain.id);
    const drain = (level: number, perDay: number) => Math.max(0, level - perDay * days);
    const npkDrain = (dailyDrain.npk * appetite.npk * hunger) / (soil.cec / 20);
    const before = plant.flood ?? 0;
    const flood = dryFlood(before, seconds, SOIL, thirst);
    const floodDamage = getFloodDamage(before, flood, seconds);
    let next: PlantState = {
      ...plant, ...life, growthDays: age, isLit, photoperiod: hours, flood,
      waterLevel: drain(plant.waterLevel, (dailyDrain.water * appetite.water * strain.appetite * thirst) / soil.waterRetention),
      nutrition: drain(plant.nutrition, (dailyDrain.nutrition * appetite.nutrition * hunger) / (0.5 + 0.5 * soil.nutritionBonus)),
      nitrogen: drain(plant.nitrogen, npkDrain), phosphorus: drain(plant.phosphorus, npkDrain), potassium: drain(plant.potassium, npkDrain),
    };

    // Полив раствором
    sinceWater += days;
    if (setup.watering === 0 ? next.waterLevel < DRY_AT : sinceWater >= setup.watering) {
      sinceWater = 0;
      const plan = getFeedPlan(next);
      const share = setup.feed / 100;
      next = {
        ...next, flood: addFlood(next),
        ...applyWatering(next, POUR_LITERS, { npk: { n: plan.n * share, p: plan.p * share, k: plan.k * share }, ph: setup.ph, micro: share > 0 ? 0.65 : 0 }),
      };
    }
    dryDays = next.waterLevel <= 0 ? dryDays + days : 0;

    // Болезни. Воздух в лаборатории движется, улицы рядом нет
    const ailments = stepAilments(
      { plant: next, stage: next.stage, ideal, temperature: setup.temperature, humidity: setup.humidity, season: 'autumn', hasAirflow: true, isOpen: false, isOverfed: getFeedState(next) === 'burn' },
      { days, age, level: 99, protection: 0, helpers: {}, isCalm: false },
    );
    next = { ...next, diseases: ailments.diseases, pests: ailments.pests };

    // Здоровье: та же сумма, что в саду, и ещё удар от жары, холода и темноты
    const factor = Math.max(0, rangeScore(setup.temperature, ideal.tempMin, ideal.tempMax) * 0.25 + rangeScore(setup.humidity, ideal.humidityMin, ideal.humidityMax) * 0.2
      + 0.2 + getFeedScore(next) * 0.25 - 0.6 * getBurn(next.salts) - getAilmentDrain(next.diseases) - 0.5 * heatStress - 0.3 * (1 - light));
    const change = (factor + POT_HEALTH / 300 - 0.5) * 0.5;
    let health = next.health + (change < 0 ? change * strain.stress : floodDamage > 0 ? 0 : change) * seconds;
    if (next.waterLevel <= 0 || next.nutrition <= 0) health -= 0.2 * strain.stress * seconds;
    const floor = SIMULATION.absence.minHealth;
    health = Math.min(100, Math.max(Math.min(plant.health, floor), health)) - floodDamage;
    dyingDays = health <= floor + 0.5 ? dyingDays + days : 0;
    next.health = Math.max(0, health);

    if (next.waterLevel < 20 && next.stage !== 'seed') report('dry', day, 'warning', 'Земля почти сухая');
    if (next.waterLevel <= 0) report('drought', day, 'danger', 'Воды нет, растение перестало расти');
    if (getFloodState(next) === 'wet') report('wet', day, 'warning', 'Корни залиты и задыхаются');
    if (getFloodState(next) === 'rot') report('rot', day, 'danger', 'Корни гниют');
    if (getFeedState(next) === 'burn') report('burn', day, 'danger', 'Соли жгут корни');
    if (next.stage !== 'seed' && getFeedScore(next) < 0.5) report('hungry', day, 'warning', 'Не хватает питания');
    if (next.stage !== 'seed' && next.nutrition <= 0) report('starved', day, 'danger', 'Еда кончилась, растение перестало расти');
    for (const id of next.diseases) report(id, day, 'danger', `Появилась напасть: ${findAilment(id)?.name.toLowerCase()}`);
    if (next.health < 50) report('weak', day, 'warning', 'Растение ослабло');

    const lived = age - (plant.growthDays ?? 0);
    next = {
      ...next, feedLog: addToLog(plant.feedLog, lived, next), climateLog: addClimate(plant.climateLog, lived, next),
      care: trackCare(next, lived, 0, false), diary: next.stage === 'seed' ? undefined : addPoint(plant.diary, age, next),
    };
    plant = next;

    const isKilled = plant.health <= 0 || dryDays >= DROUGHT_DAYS || dyingDays >= DYING_DAYS;
    if (isKilled) {
      report('end', day, 'end', plant.waterLevel <= 0 ? 'Погибло от засухи' : findKiller(plant, setup, light, strain));
      plant = { ...plant, health: 0 };
      outcome = 'dead';
    } else if (isRipe(plant)) {
      report('end', day, 'end', 'Урожай созрел');
      outcome = 'ripe';
    }
    if (outcome !== 'stuck' || day - frames[frames.length - 1].day >= frameDays) frames.push({ day, plant });
    if (outcome !== 'stuck') break;
  }

  if (outcome === 'stuck') {
    report('end', day, 'end', plant.isPhotoperiod && plant.stage === 'vegetative' ? 'Так и не зацвело: день слишком длинный' : 'Урожая не дождались: растёт слишком медленно');
    frames.push({ day, plant });
  }
  const quality = outcome === 'ripe' ? calculateQuality(plant) : 0;
  const mass = getYieldFactor(plant) * (0.4 + (0.6 * quality) / 100) * (lightSum / steps) * (0.4 + 0.6 * comfort);
  return {
    setup, frames, events, outcome, days: day, quality,
    harvest: outcome === 'ripe' ? Math.min(100, Math.round(mass * 100)) : 0,
    lines: outcome === 'ripe' ? explainQuality(plant, quality, { decor: 0, filter: 0 }).lines : [],
  };
};

/** Кадр в этот день. Растение, которое уже созрело или погибло, остаётся как есть */
export const getFrame = ({ frames }: LabRun, day: number): LabFrame => {
  let from = 0;
  let to = frames.length - 1;
  while (from < to) {
    const middle = Math.ceil((from + to) / 2);
    if (frames[middle].day <= day) from = middle;
    else to = middle - 1;
  }
  return frames[from];
};

/** Ближе этого урожаи считаются одинаковыми */
const SAME_HARVEST = 3;

/** Кто показал себя лучше. Несколько номеров, если разница незаметна. Пусто – урожая нет ни у кого */
export const findWinners = (runs: LabRun[]): number[] => {
  const best = Math.max(...runs.map((run) => run.harvest));
  if (best <= 0) return [];
  const top = runs.map((_, i) => i).filter((i) => runs[i].harvest >= best - SAME_HARVEST);
  const fastest = Math.min(...top.map((i) => runs[i].days));
  // При равном урожае лучше тот, кто заметно быстрее
  return top.filter((i) => runs[i].days <= fastest * 1.08);
};
