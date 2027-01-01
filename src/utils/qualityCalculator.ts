// src/utils/qualityCalculator.ts

import type { PlantState } from '../types/plant';
import { getClimateMarks } from './climateLog';
import { getBurn, getFeedQuality } from './nutrition';
import { getHydroQuality } from './hydro';
import { getSoilQuality } from './soil';
import { getStormQuality } from './storm';

/**
 * Рассчитывает качество урожая (0–100): климат и питание сейчас и за всю жизнь растения.
 * bonus – прибавка в процентах, например за украшения и чистый воздух.
 */
export const calculateQuality = (plant: PlantState, bonus = 0): number => {
  if (!plant) return 0;

  const climate = getClimateMarks(plant);
  if (!climate) return 0;

  // Питание весит столько же, сколько весь климат
  const avg = (climate.temperature + climate.humidity + climate.co2 + 3 * getFeedQuality(plant)) / 6;
  // Плохой уход виден по урожаю: слабое растение теряет до половины качества
  const healthFactor = 0.5 + plant.health / 200;

  // Штраф за болезни (каждое заболевание снижает качество на 10%)
  const diseasePenalty = plant.diseases.length * 0.1;
  const finalScore = Math.max(0, avg * healthFactor - diseasePenalty - 0.25 * getBurn(plant.salts));

  return Math.min(100, Math.max(0, Math.round(finalScore * 100) + bonus + getSoilQuality(plant) + getHydroQuality(plant.potId) + getStormQuality(plant)));
};