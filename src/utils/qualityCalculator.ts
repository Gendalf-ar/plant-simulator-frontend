// src/utils/qualityCalculator.ts

import type { PlantState } from '../types/plant';
import { IDEAL_CONDITIONS } from './constants';
import { npkLevelScore } from './conditions';
import { SEED_STRAINS } from '../data/seedData';

/**
 * Рассчитывает качество урожая (0–100) на основе средних отклонений
 * от идеальных условий за весь цикл роста.
 */
export const calculateQuality = (plant: PlantState): number => {
  if (!plant) return 0;

  const strain = SEED_STRAINS.find((s) => s.id === plant.strainId);
  const ideal = strain?.idealConditions ?? IDEAL_CONDITIONS[plant.variety];
  if (!ideal) return 0;

  // Оценка каждого параметра (0–1), где 1 – идеально. Капризный сорт теряет больше, выносливый – меньше
  const stress = strain?.stress ?? 1;
  const tempScore = 1 - Math.min(1, Math.abs(plant.temperature - (ideal.tempMin + ideal.tempMax) / 2) * stress / 20);
  const humidityScore = 1 - Math.min(1, Math.abs(plant.humidity - (ideal.humidityMin + ideal.humidityMax) / 2) * stress / 30);
  const co2Score = 1 - Math.min(1, Math.abs(plant.co2 - (ideal.co2Min + ideal.co2Max) / 2) * stress / 500);

  const nScore = npkLevelScore(plant.nitrogen);
  const pScore = npkLevelScore(plant.phosphorus);
  const kScore = npkLevelScore(plant.potassium);

  const avg = (tempScore + humidityScore + co2Score + nScore + pScore + kScore) / 6;
  // Растение больше не гибнет, поэтому плохой уход виден по урожаю: слабое растение теряет до половины качества
  const healthFactor = 0.5 + plant.health / 200;

  // Штраф за болезни (каждое заболевание снижает качество на 10%)
  const diseasePenalty = plant.diseases.length * 0.1;
  const finalScore = Math.max(0, avg * healthFactor - diseasePenalty);

  return Math.min(100, Math.max(0, Math.round(finalScore * 100)));
};