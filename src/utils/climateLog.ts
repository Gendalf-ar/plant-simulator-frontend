import { findStrain } from '../config/seeds/registry';
import type { PlantState } from '../types/plant';
import { IDEAL_CONDITIONS } from './constants';
import { rangeScore } from './conditions';
import { getNatureStress } from './nature';

/** Дневник климата за всю жизнь растения: суммы за прожитые дни. CO₂ считается только на свету, в темноте он не нужен */
export interface ClimateLog { days: number; temperature: number; humidity: number; litDays: number; co2: number; rays: number }

interface ClimateMarks { temperature: number; humidity: number; co2: number }

/** Оценка воздуха прямо сейчас, 0–1. Капризный сорт теряет больше, выносливый – меньше */
const rateNow = (plant: PlantState): ClimateMarks | null => {
  const strain = findStrain(plant.strainId);
  const ideal = strain?.idealConditions ?? IDEAL_CONDITIONS[plant.variety];
  if (!ideal) return null;
  const stress = (strain?.stress ?? 1) * getNatureStress(plant);
  return {
    temperature: rangeScore(plant.temperature, ideal.tempMin, ideal.tempMax, 16 / stress),
    humidity: rangeScore(plant.humidity, ideal.humidityMin, ideal.humidityMax, 20 / stress),
    co2: 1 - Math.min(1, (Math.abs(plant.co2 - (ideal.co2Min + ideal.co2Max) / 2) * stress) / 500),
  };
};

const getRaysNow = (plant: PlantState): number => (plant.uvBonus || 1) * (plant.irBonus || 1);

export const addClimate = (log: ClimateLog | undefined, days: number, plant: PlantState): ClimateLog | undefined => {
  const now = rateNow(plant);
  if (days <= 0 || plant.stage === 'seed' || !now) return log;
  const old = log ?? { days: 0, temperature: 0, humidity: 0, litDays: 0, co2: 0, rays: 0 };
  const lit = plant.isLit === false ? 0 : days;
  return {
    days: old.days + days,
    temperature: old.temperature + days * now.temperature,
    humidity: old.humidity + days * now.humidity,
    litDays: old.litDays + lit,
    co2: old.co2 + lit * now.co2,
    rays: old.rays + days * getRaysNow(plant),
  };
};

/** Климат в оценке качества: половина за сегодня, половина за всю жизнь. Ночью CO₂ сегодня не в счёт */
export const getClimateMarks = (plant: PlantState): ClimateMarks | null => {
  const now = rateNow(plant);
  const log = plant.climateLog;
  if (!now || !log?.days) return now;
  const co2 = log.litDays > 0 ? log.co2 / log.litDays : now.co2;
  return {
    temperature: (now.temperature + log.temperature / log.days) / 2,
    humidity: (now.humidity + log.humidity / log.days) / 2,
    co2: plant.isLit === false ? co2 : (now.co2 + co2) / 2,
  };
};

/** Прибавка от УФ и ИК в среднем за жизнь: включить их перед самым сбором мало */
export const getRays = (plant: PlantState): number =>
  plant.climateLog?.days ? plant.climateLog.rays / plant.climateLog.days : getRaysNow(plant);
