// src/utils/comfortScore.ts

import { PlantStage } from '../types/plant';

interface IdealConditions {
  tempMin: number;
  tempMax: number;
  humidityMin: number;
  humidityMax: number;
  npk: { n: number; p: number; k: number };
}

// Сигмоид для плавной нормализации
const sigmoid = (value: number, center: number, width: number): number => {
  return 1 / (1 + Math.exp(-(value - center) / width));
};

// Нормализация от 0 до 1 с учётом допустимого диапазона
const normalizeParam = (value: number, ideal: number, tolerance: number = 0.3): number => {
  const width = ideal * tolerance;
  return sigmoid(value, ideal, width);
};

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
  const tempCenter = (ideal.tempMin + ideal.tempMax) / 2;
  const tempScore = normalizeParam(plant.temperature, tempCenter, 0.4);

  const humCenter = (ideal.humidityMin + ideal.humidityMax) / 2;
  const humScore = normalizeParam(plant.humidity, humCenter, 0.35);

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

  const nScore = normalizeParam(plant.nitrogen, ideal.npk.n, 0.3) * nWeight;
  const pScore = normalizeParam(plant.phosphorus, ideal.npk.p, 0.3) * pWeight;
  const kScore = normalizeParam(plant.potassium, ideal.npk.k, 0.3) * kWeight;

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