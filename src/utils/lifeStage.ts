import { FLOWERING_DELAY_DAYS } from '../config/seeds/build';
import type { SeedStrain } from '../config/seeds/types';
import { SIMULATION } from '../config/simulation';
import type { PlantStage, PlantState } from '../types/plant';

const { stages } = SIMULATION;

/** Сколько воды и питания берёт растение на каждой стадии: 1 – столько же, сколько взрослое */
export const STAGE_APPETITE: Record<PlantStage, { water: number; nutrition: number; npk: number }> = {
  seed: { water: 0.05, nutrition: 0, npk: 0 },
  sprout: { water: 0.3, nutrition: 0.3, npk: 0.3 },
  vegetative: { water: 0.7, nutrition: 0.7, npk: 0.7 },
  flowering: { water: 1, nutrition: 1, npk: 1 },
  fruiting: { water: 1, nutrition: 0.8, npk: 0.8 },
};

/** Вода в веге: маленький куст пьёт мало, а к цветению – как взрослый */
const VEG_WATER = { from: 0.4, to: 1 };

/** Сколько воды пьёт растение сейчас: 1 – столько же, сколько цветущее */
export const getWaterAppetite = (stage: PlantStage, progress: number): number =>
  stage === 'vegetative' ? VEG_WATER.from + (VEG_WATER.to - VEG_WATER.from) * Math.min(1, progress / 100) : STAGE_APPETITE[stage].water;

type LifeStage = Pick<PlantState, 'stage' | 'progress' | 'seedElapsedDays' | 'sproutElapsedDays' | 'daysInVeg' | 'daysInFlowering' | 'daysInFruiting' | 'floweringTriggerDay'>;

const percent = (done: number, total: number) => Math.min(100, Math.max(0, (done / total) * 100));

/** Возраст, с которого растение цветёт */
const getFlowerStart = (plant: PlantState, strain: SeedStrain, floweringTriggerDay: number | null): number => {
  const veg = plant.vegDurationDays ?? strain.autoflowerTransitionDays ?? stages.defaultVegDurationAuto;
  const vegStart = (plant.seedDurationDays ?? stages.defaultSeedDuration) + (plant.sproutDurationDays ?? stages.defaultSproutDuration);
  return !plant.isPhotoperiod ? vegStart + veg : floweringTriggerDay === null ? Infinity : floweringTriggerDay + FLOWERING_DELAY_DAYS;
};

/** Возраст, в котором урожай созревает */
export const getRipeAge = (plant: PlantState, strain: SeedStrain): number =>
  getFlowerStart(plant, strain, plant.floweringTriggerDay)
    + (plant.floweringDurationDays ?? stages.defaultFloweringDuration) + (plant.fruitingDurationDays ?? stages.defaultFruitingDuration);

/** Стадия растения по его возрасту. isShortDay – день достаточно короткий, чтобы фотопериодный сорт зацвёл */
export const getLifeStage = (plant: PlantState, strain: SeedStrain, age: number, isShortDay: boolean): LifeStage => {
  const seed = plant.seedDurationDays ?? stages.defaultSeedDuration;
  const sprout = plant.sproutDurationDays ?? stages.defaultSproutDuration;
  const flowering = plant.floweringDurationDays ?? stages.defaultFloweringDuration;
  const fruiting = plant.fruitingDurationDays ?? stages.defaultFruitingDuration;
  const vegStart = seed + sprout;
  const minVegDays = strain.minVegDaysForFlowering ?? stages.defaultMinVegDaysForFlowering;

  let { floweringTriggerDay } = plant;
  // Пока игрока не было, растение могло дорасти до цветения: считаем с того дня, а не с возвращения
  if (plant.isPhotoperiod && isShortDay && floweringTriggerDay === null && age >= minVegDays) {
    floweringTriggerDay = Math.max(minVegDays, Math.min(age, plant.growthDays ?? age));
  }
  // Длинный день останавливает только подготовку к цветению. Бутоны, которые уже есть, не пропадают
  if (plant.isPhotoperiod && !isShortDay && plant.stage !== 'flowering' && plant.stage !== 'fruiting') floweringTriggerDay = null;

  const life: LifeStage = {
    stage: plant.stage, progress: 0, floweringTriggerDay,
    seedElapsedDays: plant.seedElapsedDays, sproutElapsedDays: plant.sproutElapsedDays,
    daysInVeg: plant.daysInVeg, daysInFlowering: plant.daysInFlowering, daysInFruiting: plant.daysInFruiting,
  };
  if (age < seed) return { ...life, stage: 'seed', seedElapsedDays: age, progress: percent(age, seed) };
  if (age < vegStart) return { ...life, stage: 'sprout', sproutElapsedDays: age - seed, progress: percent(age - seed, sprout) };
  life.daysInVeg = age - vegStart;

  const veg = plant.vegDurationDays ?? strain.autoflowerTransitionDays ?? stages.defaultVegDurationAuto;
  const flowerStart = getFlowerStart(plant, strain, floweringTriggerDay);
  if (age < flowerStart) {
    return { ...life, stage: 'vegetative', progress: percent(age - vegStart, plant.isPhotoperiod ? Math.max(1, minVegDays - vegStart) : veg) };
  }
  if (age < flowerStart + flowering) return { ...life, stage: 'flowering', daysInFlowering: age - flowerStart, progress: percent(age - flowerStart, flowering) };
  const fruitElapsed = Math.min(fruiting, age - flowerStart - flowering);
  return { ...life, stage: 'fruiting', daysInFruiting: fruitElapsed, progress: percent(fruitElapsed, fruiting) };
};
