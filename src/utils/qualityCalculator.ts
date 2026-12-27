// src/utils/qualityCalculator.ts

import type { PlantState } from '../types/plant';
import { IDEAL_CONDITIONS } from './constants';
import { getBurn, getFeedQuality } from './nutrition';
import { getHydroQuality } from './hydro';
import { getSoilQuality } from './soil';
import { findStrain } from '../config/seeds/registry';

/**
 * Рассчитывает качество урожая (0–100) на основе средних отклонений
 * от идеальных условий за весь цикл роста. bonus – прибавка в процентах, например за украшения и чистый воздух.
 */
export const calculateQuality = (plant: PlantState, bonus = 0): number => {
  if (!plant) return 0;

  const strain = findStrain(plant.strainId);
  const ideal = strain?.idealConditions ?? IDEAL_CONDITIONS[plant.variety];
  if (!ideal) return 0;

  // Оценка каждого параметра (0–1), где 1 – идеально. Капризный сорт теряет больше, выносливый – меньше
  const stress = strain?.stress ?? 1;
  const tempScore = 1 - Math.min(1, Math.abs(plant.temperature - (ideal.tempMin + ideal.tempMax) / 2) * stress / 20);
  const humidityScore = 1 - Math.min(1, Math.abs(plant.humidity - (ideal.humidityMin + ideal.humidityMax) / 2) * stress / 30);
  const co2Score = 1 - Math.min(1, Math.abs(plant.co2 - (ideal.co2Min + ideal.co2Max) / 2) * stress / 500);

  // Питание весит столько же, сколько весь климат
  const avg = (tempScore + humidityScore + co2Score + 3 * getFeedQuality(plant)) / 6;
  // Растение больше не гибнет, поэтому плохой уход виден по урожаю: слабое растение теряет до половины качества
  const healthFactor = 0.5 + plant.health / 200;

  // Штраф за болезни (каждое заболевание снижает качество на 10%)
  const diseasePenalty = plant.diseases.length * 0.1;
  const finalScore = Math.max(0, avg * healthFactor - diseasePenalty - 0.25 * getBurn(plant.salts));

  return Math.min(100, Math.max(0, Math.round(finalScore * 100) + bonus + getSoilQuality(plant) + getHydroQuality(plant.potId)));
};