import type { SeedStrain } from '../config/seeds/types';
import { SIMULATION } from '../config/simulation';
import { AILMENTS, findAilment } from '../data/ailments';
import { NEVER_TREAT } from '../data/labLimits';
import { describeStage } from '../data/labText';
import type { CareStage, PlantNature, PlantState } from '../types/plant';
import { getAilmentDrain, stepAilments } from './ailments';
import { getThirst } from './air';
import { addClimate } from './climateLog';
import { rangeScore } from './conditions';
import { addPoint, trackCare } from './diary';
import { addFlood, dryFlood, getFloodDamage, getFloodSpeed, getFloodState, isWetEnough } from './flooding';
import { getBestLightHours, getHoursSpeed } from './growthTime';
import { getCareStage, getLifeStage, getWaterAppetite, STAGE_APPETITE } from './lifeStage';
import { FLOWERING_HOURS } from './lighting';
import { addToLog, applyWatering, flushSoil, getBurn, getClimateSpeed, getDiet, getFeedPlan, getFeedScore, getFeedSpeed, getFeedState, getUptake, getYieldFactor, PH_BEST } from './nutrition';
import { getNatureAppetite, getNatureCrop, getNatureSpeed, getNatureStress } from './nature';
import { isAsleep, isRipe } from './plantNeeds';
import { isAutoflower } from './pots';
import { calculateQuality } from './qualityCalculator';
import { explainQuality, getBestCo2 } from './qualityReport';
import type { QualityLine } from './qualityReport';
import { findSubstrate, getSoilSpeed } from './soil';
import { addScentLog, rateScent } from './scent';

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
  /** Горшок: 0 – так и остался в маленьком, 1 – пересадили подросшим, 2 – сразу посадили в большой */
  pot: number;
  /** На растение напала тля, и через столько дней её обработали. −1 – тли нет, NEVER_TREAT – не лечили */
  treat: number;
  /** Когда собрать урожай, в процентах от срока созревания */
  pick: number;
}

/** Перемена посреди опыта: другие условия и что сделали один раз */
export interface LabChange {
  day: number;
  setup: Partial<LabSetup>;
  /** repot – свежая сухая земля, flush – промывка, spray – средство от болезней и вредителей, feed – накормить сразу, не дожидаясь полива */
  act?: 'repot' | 'flush' | 'spray' | 'feed';
}

export const CARE_STAGES: CareStage[] = ['young', 'growth', 'bloom'];

/** Условия, которые можно менять от этапа к этапу */
export type CareFactor = 'watering' | 'hours' | 'temperature' | 'humidity' | 'feed';
export const CARE_FACTORS: CareFactor[] = ['watering', 'hours', 'temperature', 'humidity', 'feed'];

/** Уход по этапам. Свет на цветении для фотопериодного сорта включается, когда он подрос и может зацвести */
export type CarePlan = Record<CareStage, Pick<LabSetup, CareFactor>>;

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
  /** Урожай в процентах от того, что даёт обычное растение этого сорта при идеальном уходе. У куста с характером бывает и больше 100 */
  harvest: number;
  /** Что испортило урожай, от главного к мелочам */
  lines: QualityLine[];
  /** Сила запаха, 1–100. Только у канны, которая дала урожай */
  scent?: number;
}

const DAY = SIMULATION.time.dayDurationSeconds;
const { dailyDrain } = SIMULATION;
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
/** Кактус запасает воду в стебле и ждёт дождя во столько раз дольше */
const CACTUS_PATIENCE = 6;
/** Во сколько раз дольше обычного ждём урожая, прежде чем закончить опыт */
const PATIENCE = 2.2;
/** В саду лишняя вода уходит быстро, чтобы не наказывать за одну ошибку. Здесь земля сохнет дольше, и тем дольше, чем меньше пьёт растение, а полив по сырой земле всегда вредит */
const DRYING = { soil: 0.25, roots: 0.35 };
const WET_POUR = 40;
const FRAMES = 240;
/** За столько дней тля расселяется по всему растению и за столько пропадает после обработки */
const PEST_SPREAD = 6;
const PEST_RETREAT = 2;
/** За столько дней любая другая напасть охватывает всё растение */
const SICK_SPREAD = 12;

export const getIdealSetup = ({ idealConditions: ideal }: SeedStrain): LabSetup => ({
  temperature: Math.round((ideal.tempMin + ideal.tempMax) / 2),
  humidity: Math.round((ideal.humidityMin + ideal.humidityMax) / 2),
  hours: ideal.photoperiodVeg,
  bloomHours: ideal.photoperiodFlower,
  watering: 0,
  feed: 100,
  ph: PH_BEST,
  pot: 1,
  treat: -1,
  pick: 100,
});

/** Уход, который любит сорт: на каждом этапе свой */
export const getIdealCare = (strain: SeedStrain): CarePlan => {
  const { watering, hours, bloomHours, temperature, humidity, feed } = getIdealSetup(strain);
  const care = { watering, hours, temperature, humidity, feed };
  return { young: care, growth: { ...care }, bloom: { ...care, hours: strain.floweringType === 'photoperiod' ? bloomHours : hours } };
};

const createPlant = (strain: SeedStrain, co2: number, setup: LabSetup, nature?: PlantNature): PlantState => {
  const isPhotoperiod = strain.floweringType === 'photoperiod';
  return {
    // Номер один на всех: стойкость к болезням у растений опыта одинаковая
    plantId: 'lab', variety: strain.category, strainId: strain.id, isAutoflower: !isPhotoperiod, isPhotoperiod,
    stage: 'seed', progress: 0, plantedAt: 0, plantedAtDay: 0, totalGrowthTime: strain.growthMinutes * 60, totalDays: (strain.growthMinutes * 60) / DAY,
    health: 100, waterLevel: 100, lightLevel: 100, nutrition: 100, nitrogen: FRESH_SOIL, phosphorus: FRESH_SOIL, potassium: FRESH_SOIL,
    temperature: setup.temperature, humidity: setup.humidity, co2, potId: setup.pot === 2 ? 'pot-large' : 'pot-small', substrateId: SOIL,
    diseases: [], quality: null, photoperiod: setup.hours, humidifierWater: 0, lastAutoWaterTime: 0, substrateMoisture: 100, uvBonus: 1, irBonus: 1,
    seedDurationDays: strain.seedDurationDays, sproutDurationDays: strain.sproutDurationDays,
    vegDurationDays: isPhotoperiod ? null : strain.autoflowerTransitionDays,
    floweringDurationDays: strain.floweringDurationDays, fruitingDurationDays: strain.fruitingDurationDays,
    seedElapsedDays: 0, sproutElapsedDays: 0, daysInVeg: 0, floweringTriggerDay: null, daysInFlowering: 0, daysInFruiting: 0,
    growthDays: 0, lastGrowthUpdate: 0, nature,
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

/** Вся жизнь растения в заданных условиях. Правила те же, что в саду, но ошибки не прощаются. С care условия сменяются от этапа к этапу, nature – характер куста */
export const runLab = (strain: SeedStrain, start: LabSetup, changes: LabChange[] = [], care?: CarePlan, nature?: PlantNature): LabRun => {
  let setup = start;
  const ideal = strain.idealConditions;
  const co2 = getBestCo2(ideal);
  let plant = createPlant(strain, co2, setup, nature);
  const appetiteShare = strain.appetite * getNatureAppetite(plant);
  const stress = strain.stress * getNatureStress(plant);
  const maxDays = plant.totalDays * PATIENCE;
  const endurance = strain.category === 'cactus' ? CACTUS_PATIENCE : 1;
  // У долгих сортов шаг длиннее, иначе опыт считался бы слишком долго
  const seconds = Math.min(60, Math.max(10, (plant.totalDays * DAY) / 1500));
  const days = seconds / DAY;
  const frameDays = maxDays / FRAMES / 2;
  const read = (now: LabSetup) => ({
    thirst: getThirst(now, ideal),
    // Корни, которым вода не по вкусу, растут хуже и сами. Выносливый куст теряет меньше
    comfort: Math.max(0, 1 - (1 - getHeatSpeed(now.temperature, ideal) * getAirSpeed(now.humidity, ideal) * (0.4 + 0.6 * getUptake(now.ph))) * getNatureStress({ nature })),
    // Несколько лишних градусов только тормозят рост, а большая жара и холод убивают
    heatStress: Math.min(1, Math.max(0, ideal.tempMin - now.temperature - 6, now.temperature - ideal.tempMax - 6) / 8),
  });
  let { thirst, comfort, heatStress } = read(setup);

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
  let comfortSum = 0;
  let crowdedDays = 0;
  /** Когда появилась тля, сколько её сейчас (0–1) и сколько она успела съесть */
  let pestDay = Infinity;
  let treatDay = Infinity;
  let infest = 0;
  let bitten = 0;
  let overripe = 0;
  /** Насколько растение поражено грибком или другой напастью, 0–1 */
  let sickness = 0;
  let applied = 0;
  let day = 0;
  let steps = 0;

  while (day < maxDays) {
    day += days;
    steps += 1;
    while (applied < changes.length && day >= changes[applied].day) {
      const cure = changes[applied];
      applied += 1;
      setup = { ...setup, ...cure.setup };
      ({ thirst, comfort, heatStress } = read(setup));
      if (cure.act === 'repot') plant = { ...plant, flood: 0, waterLevel: 60 };
      if (cure.act === 'flush') plant = flushSoil(plant);
      if (cure.act === 'spray') {
        treatDay = day;
        plant = { ...plant, diseases: [], pests: undefined, diseaseProtection: Object.fromEntries(AILMENTS.map(({ id }) => [id, (plant.growthDays ?? 0) + 3])) };
      }
    }
    const isFedNow = applied > 0 && changes[applied - 1].act === 'feed' && day - days < changes[applied - 1].day;
    const canBloom = plant.isPhotoperiod && (plant.growthDays ?? 0) >= strain.minVegDaysForFlowering;
    const hours = canBloom ? setup.bloomHours : setup.hours;
    const isLit = (day % 1) * 24 < hours;
    const light = getLightShare(hours, getBestLightHours(plant));
    lightSum += light;
    comfortSum += comfort;

    // Горшок: подросшему тесно в маленьком, а росток в большом горшке не успевает выпить воду, и земля закисает
    const isGrown = plant.stage === 'flowering' || plant.stage === 'fruiting' || (plant.stage === 'vegetative' && plant.progress >= 40);
    // Автоцвет зацветает по возрасту: в тесноте он не отстаёт, а остаётся маленьким. Сеют его сразу в большой горшок
    const isAuto = isAutoflower(plant);
    const isCrowded = setup.pot === 0 && isGrown;
    if (isCrowded) crowdedDays += days;
    if (isCrowded) report('crowded', day, 'warning', isAuto ? 'Корням тесно, куст останется маленьким' : 'Корням тесно, рост замедлился');
    const isSwamped = setup.pot === 2 && !isGrown && !isAuto;
    if (isSwamped && plant.stage === 'sprout') report('swamped', day, 'warning', 'Земли много, корней мало: она долго не сохнет');
    if (setup.pot === 1 && plant.potId === 'pot-small' && plant.stage === 'vegetative') plant = { ...plant, potId: 'pot-medium' };

    // Тля прилетает на подросшее растение
    if (setup.treat >= 0 && pestDay === Infinity && isGrown) {
      pestDay = day;
      if (setup.treat < NEVER_TREAT) treatDay = Math.min(treatDay, day + 1 + setup.treat);
    }
    if (day >= pestDay) infest = day < treatDay ? Math.min(1, infest + days / PEST_SPREAD) : Math.max(0, infest - days / PEST_RETREAT);
    const harm = Math.max(infest, sickness);
    bitten += harm * days;

    const speed = isAsleep(plant) ? 0
      : getHoursSpeed(hours, getBestLightHours(plant)) * light * comfort * getFeedSpeed(plant) * getClimateSpeed(plant) * getSoilSpeed(plant) * getFloodSpeed(plant) * getNatureSpeed(plant)
        * ((isCrowded && !isAuto) || isSwamped ? 0.6 : 1) * (1 - 0.35 * harm);
    const age = (plant.growthDays ?? 0) + days * speed;
    const life = getLifeStage(plant, strain, age, hours <= FLOWERING_HOURS);
    if (life.stage !== plant.stage) {
      report(life.stage, day, 'stage', describeStage(life.stage, strain.category));
      if (care && getCareStage(life.stage) !== getCareStage(plant.stage)) {
        setup = { ...setup, ...care[getCareStage(life.stage)] };
        ({ thirst, comfort, heatStress } = read(setup));
      }
    }

    // Расход воды и питания
    const appetite = STAGE_APPETITE[life.stage];
    const drinks = getWaterAppetite(life.stage, life.progress);
    const soil = findSubstrate(SOIL)!;
    const hunger = appetiteShare * getDiet(strain.id);
    const drain = (level: number, perDay: number) => Math.max(0, level - perDay * days);
    const npkDrain = (dailyDrain.npk * appetite.npk * hunger) / (soil.cec / 20);
    const before = plant.flood ?? 0;
    const flood = dryFlood(before, seconds * (DRYING.soil + DRYING.roots * drinks), SOIL, thirst);
    const floodDamage = getFloodDamage(before, flood, seconds);
    let next: PlantState = {
      ...plant, ...life, growthDays: age, isLit, photoperiod: hours, flood, temperature: setup.temperature, humidity: setup.humidity,
      waterLevel: drain(plant.waterLevel, (dailyDrain.water * drinks * appetiteShare * thirst * (isCrowded ? 1.6 : 1)) / soil.waterRetention),
      nutrition: drain(plant.nutrition, (dailyDrain.nutrition * appetite.nutrition * hunger) / (0.5 + 0.5 * soil.nutritionBonus)),
      nitrogen: drain(plant.nitrogen, npkDrain), phosphorus: drain(plant.phosphorus, npkDrain), potassium: drain(plant.potassium, npkDrain),
    };

    // Полив раствором
    sinceWater += days;
    if (isFedNow || (setup.watering === 0 ? next.waterLevel < DRY_AT : sinceWater >= setup.watering)) {
      sinceWater = 0;
      const plan = getFeedPlan(next);
      const share = setup.feed / 100;
      next = {
        ...next, flood: isFedNow ? flood : isWetEnough(next) ? Math.min(100, Math.max(addFlood(next), flood + WET_POUR)) : addFlood(next),
        ...applyWatering(next, POUR_LITERS, { npk: { n: plan.n * share, p: plan.p * share, k: plan.k * share }, ph: setup.ph, micro: share > 0 ? 0.65 : 0 }),
      };
    }
    dryDays = next.waterLevel <= 0 ? dryDays + days : 0;

    // Болезни. Воздух в лаборатории движется, улицы рядом нет, а тля бывает только там, где её ждут: иначе она заслонит то, что проверяют
    const ailments = stepAilments(
      { plant: next, stage: next.stage, ideal, temperature: setup.temperature, humidity: setup.humidity, season: 'autumn', hasAirflow: true, isOpen: false, isOverfed: false },
      { days, age, level: 99, protection: 0, helpers: {}, isCalm: false },
    );
    sickness = Math.min(1, Math.max(0, sickness + (ailments.diseases.length > 0 ? days / SICK_SPREAD : -days / PEST_RETREAT)));
    const hasAphids = infest > 0.1 && !ailments.diseases.includes('aphids');
    next = { ...next, diseases: hasAphids ? [...ailments.diseases, 'aphids'] : ailments.diseases, pests: ailments.pests };

    // Здоровье: та же сумма, что в саду, и ещё удар от жары, холода и темноты
    const factor = Math.max(0, rangeScore(setup.temperature, ideal.tempMin, ideal.tempMax) * 0.25 + rangeScore(setup.humidity, ideal.humidityMin, ideal.humidityMax) * 0.2
      + 0.2 + getFeedScore(next) * 0.25 - 0.6 * getBurn(next.salts) - getAilmentDrain(ailments.diseases) - 0.5 * heatStress - 0.65 * (1 - light));
    const change = (factor + POT_HEALTH / 300 - 0.5) * 0.5;
    let health = next.health + (change < 0 ? change * stress : floodDamage > 0 ? 0 : change) * seconds;
    if (next.waterLevel <= 0 || next.nutrition <= 0) health -= 0.2 * stress * seconds;
    const floor = SIMULATION.absence.minHealth;
    health = Math.min(100, Math.max(Math.min(plant.health, floor), health)) - floodDamage;
    dyingDays = health <= floor + 0.5 ? dyingDays + days : 0;
    next.health = Math.max(0, Math.min(health, 100 - 70 * Math.max(infest, sickness)));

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
      ...next, feedLog: addToLog(plant.feedLog, lived, next), climateLog: addClimate(plant.climateLog, lived, next), scentLog: addScentLog(plant.scentLog, lived, next),
      care: trackCare(next, lived, 0, false), diary: next.stage === 'seed' ? undefined : addPoint(plant.diary, age, next),
    };
    plant = next;

    const isKilled = plant.health <= 0 || dryDays >= DROUGHT_DAYS * endurance || dyingDays >= DYING_DAYS * (plant.waterLevel <= 0 ? endurance : 1);
    if (isKilled) {
      report('end', day, 'end', plant.waterLevel <= 0 ? 'Погибло от засухи' : findKiller(plant, setup, light, strain));
      plant = { ...plant, health: 0 };
      outcome = 'dead';
    } else if (isRipe(plant) || (plant.stage === 'fruiting' && plant.progress >= setup.pick)) {
      const late = (setup.pick - 100) / 100;
      if (late > 0) {
        report('ripe', day, 'stage', 'Урожай созрел');
        overripe += days / strain.fruitingDurationDays;
      }
      if (overripe > 0.1) report('overripe', day, 'warning', 'Урожай перезревает');
      if (overripe >= late) {
        report('end', day, 'end', late < 0 ? 'Сняли недозрелым' : late > 0 ? 'Сняли перезрелым' : 'Урожай созрел');
        outcome = 'ripe';
      }
    }
    if (outcome !== 'stuck' || day - frames[frames.length - 1].day >= frameDays) frames.push({ day, plant });
    if (outcome !== 'stuck') break;
  }

  if (outcome === 'stuck') {
    report('end', day, 'end', plant.isPhotoperiod && plant.stage === 'vegetative' ? 'Так и не зацвело: день слишком длинный' : 'Урожая не дождались: растёт слишком медленно');
    frames.push({ day, plant });
  }
  // Недозрелому не хватает сахара и аромата, перезрелое портится
  const unripe = Math.max(0, 100 - setup.pick) / 100;
  const quality = outcome === 'ripe' ? Math.round(calculateQuality(plant) * Math.max(0.1, 1 - 1.1 * unripe - 0.9 * overripe)) : 0;
  const mass = getYieldFactor(plant) * (0.4 + (0.6 * quality) / 100) * (lightSum / steps) * (0.4 + 0.6 * (comfortSum / steps))
    * (1 - 0.65 * (crowdedDays / day)) * Math.max(0.25, 1 - 1.6 * (bitten / day)) * (1 - 0.5 * unripe);
  return {
    setup: start, frames, events, outcome, days: day, quality,
    harvest: outcome === 'ripe' ? Math.round(Math.min(100, mass * 100) * getNatureCrop({ nature })) : 0,
    lines: outcome === 'ripe' ? explainQuality(plant, quality, { decor: 0, filter: 0 }).lines : [],
    ...(outcome === 'ripe' && strain.aroma && { scent: rateScent(plant, quality, unripe, overripe > 0.1).strength }),
  };
};

/** Жизнь растения, за которым на каждом этапе ухаживают по-своему */
export const runCare = (strain: SeedStrain, care: CarePlan): LabRun =>
  runLab(strain, { ...getIdealSetup(strain), ...care.young, bloomHours: care.bloom.hours }, [], care);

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

/** Кто пахнет сильнее всех. Правила те же */
export const findScentWinners = (runs: LabRun[]): number[] => {
  const best = Math.max(...runs.map(({ scent = 0 }) => scent));
  return best > 0 ? runs.map((_, i) => i).filter((i) => (runs[i].scent ?? 0) >= best - SAME_HARVEST) : [];
};

/** Ближе этого урожаи считаются одинаковыми */
const SAME_HARVEST = 3;
/** А этот срок – одинаковым */
const SAME_DAYS = 1.08;

/** Кто показал себя лучше. Несколько номеров, если разница незаметна. Пусто – урожая нет ни у кого */
export const findWinners = (runs: LabRun[], gap = SAME_HARVEST, sameDays = SAME_DAYS): number[] => {
  const best = Math.max(...runs.map((run) => run.harvest));
  if (best <= 0) return [];
  const top = runs.map((_, i) => i).filter((i) => runs[i].harvest >= best - gap);
  const fastest = Math.min(...top.map((i) => runs[i].days));
  // При равном урожае лучше тот, кто заметно быстрее
  return top.filter((i) => runs[i].days <= fastest * sameDays);
};
