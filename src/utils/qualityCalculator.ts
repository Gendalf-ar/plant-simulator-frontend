// src/utils/qualityCalculator.ts

import type { PlantState } from '../types/plant';
import { IDEAL_CONDITIONS } from './constants';

/**
 * Рассчитывает качество урожая (0–100) на основе средних отклонений
 * от идеальных условий за весь цикл роста.
 */
export const calculateQuality = (plant: PlantState): number => {
  if (!plant) return 0;

  const ideal = IDEAL_CONDITIONS[plant.variety];
  if (!ideal) return 0;

  // Оценка каждого параметра (0–1), где 1 – идеально
  const tempScore = 1 - Math.min(1, Math.abs(plant.temperature - (ideal.tempMin + ideal.tempMax) / 2) / 20);
  const humidityScore = 1 - Math.min(1, Math.abs(plant.humidity - (ideal.humidityMin + ideal.humidityMax) / 2) / 30);
  const co2Score = 1 - Math.min(1, Math.abs(plant.co2 - (ideal.co2Min + ideal.co2Max) / 2) / 500);

  const nScore = 1 - Math.min(1, Math.abs(plant.nitrogen - ideal.npk.n) / 50);
  const pScore = 1 - Math.min(1, Math.abs(plant.phosphorus - ideal.npk.p) / 50);
  const kScore = 1 - Math.min(1, Math.abs(plant.potassium - ideal.npk.k) / 50);

  const healthScore = plant.health / 100;

  // Среднее арифметическое всех оценок
  const avg = (tempScore + humidityScore + co2Score + nScore + pScore + kScore + healthScore) / 7;

  // Штраф за болезни (каждое заболевание снижает качество на 10%)
  const diseasePenalty = plant.diseases.length * 0.1;
  const finalScore = Math.max(0, avg - diseasePenalty);

  return Math.min(100, Math.max(0, Math.round(finalScore * 100)));
};