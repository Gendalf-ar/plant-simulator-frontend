import type { DiaryPoint, PlantCare, PlantState } from '../types/plant';
import { FLOOD_LIMIT } from './flooding';
import { getFeedScore } from './nutrition';

/** Столько записей хватает на жизнь обычного растения */
const POINTS = 30;
/** Долгая жизнь: лишние записи прореживаем, чтобы сохранение не росло */
const MAX_POINTS = 48;

const NO_CARE: PlantCare = { pours: 0, excess: 0, feeds: 0, sick: 0, flooded: 0, slept: 0 };

const round = (value: number, digits = 0) => Number(value.toFixed(digits));

export const addPoint = (diary: DiaryPoint[] | undefined, age: number, plant: PlantState): DiaryPoint[] => {
  const list = diary ?? [];
  const last = list.at(-1);
  const life = plant.seedDurationDays + plant.sproutDurationDays + (plant.vegDurationDays ?? plant.floweringDurationDays) + plant.floweringDurationDays + plant.fruitingDurationDays;
  if (last && age - last[0] < Math.max(life, age) / POINTS) return list;
  const point: DiaryPoint = [
    round(age, 3), round(plant.temperature, 1), round(plant.humidity), round(plant.co2),
    round(plant.waterLevel), round(getFeedScore(plant) * 100), round(plant.health),
  ];
  // Первую запись не теряем: с неё начинается график
  return [...(list.length >= MAX_POINTS ? list.filter((_, i) => i % 2 === 0) : list), point];
};

export const addCare = (care: PlantCare | undefined, added: Partial<PlantCare>): PlantCare => {
  const sum = { ...NO_CARE, ...care };
  for (const [key, value] of Object.entries(added)) sum[key as keyof PlantCare] += value;
  return sum;
};

/** Болезнь, залитые корни и сон за один шаг расчёта. days – прожитые дни, seconds – настоящее время */
export const trackCare = (plant: PlantState, days: number, seconds: number, isSleeping: boolean): PlantCare | undefined => {
  const sick = plant.diseases.length > 0 ? days : 0;
  const flooded = (plant.flood ?? 0) > FLOOD_LIMIT ? days : 0;
  const slept = isSleeping ? seconds / 60 : 0;
  return sick || flooded || slept ? addCare(plant.care, { sick, flooded, slept }) : plant.care;
};
