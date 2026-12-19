// src/utils/comfortScore.ts

import { PlantStage } from '../types/plant';
import { npkLevelScore, rangeScore } from './conditions';

interface IdealConditions {
  tempMin: number;
  tempMax: number;
  humidityMin: number;
  humidityMax: number;
}

export const calculateComfortScore = (
  plant: {
    stage: PlantStage;
    temperature: number;
    humidity: number;
    nitrogen: number;
    phosphorus: number;
    potassium: number;
    health: number;
    diseases: string[];
  },
  ideal: IdealConditions
): number => {
  const isVeg = plant.stage === PlantStage.SEED || plant.stage === PlantStage.SPROUT || plant.stage === PlantStage.VEGETATIVE;
  const isFlower = plant.stage === PlantStage.FLOWERING || plant.stage === PlantStage.FRUITING;

  // ---- 1. Климат и питание (базовый балл) ----
  const tempScore = rangeScore(plant.temperature, ideal.tempMin, ideal.tempMax);
  const humScore = rangeScore(plant.humidity, ideal.humidityMin, ideal.humidityMax);

  // Веса NPK в зависимости от стадии
  let nWeight = 1, pWeight = 1, kWeight = 1;
  if (isVeg) {
    nWeight = 1.5;
    pWeight = 0.8;
    kWeight = 0.8;
  } else if (isFlower) {
    nWeight = 0.7;
    pWeight = 1.4;
    kWeight = 1.4;
  }

  const nScore = npkLevelScore(plant.nitrogen) * nWeight;
  const pScore = npkLevelScore(plant.phosphorus) * pWeight;
  const kScore = npkLevelScore(plant.potassium) * kWeight;

  // Суммарный базовый балл (0–1)
  const totalWeight = 1 + 1 + nWeight + pWeight + kWeight;
  let baseScore = (tempScore + humScore + nScore + pScore + kScore) / totalWeight;

  // ---- 2. Штраф за низкое здоровье ----
  const healthFactor = Math.min(1, Math.max(0.2, plant.health / 50));
  baseScore *= healthFactor;

  // ---- 3. Штраф за болезни ----
  const diseasePenalty = plant.diseases.length * 0.1;
  baseScore = Math.max(0, baseScore - diseasePenalty);

  // ---- 4. Итоговый процент ----
  return Math.round(Math.min(100, Math.max(0, baseScore * 100)));
};