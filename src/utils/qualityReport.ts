import { findStrain } from '../config/seeds/registry';
import type { DiaryPoint, PlantState } from '../types/plant';
import { getClimateMarks } from './climateLog';
import { IDEAL_CONDITIONS } from './constants';
import { getHydroQuality } from './hydro';
import { ELEMENT_NAMES, getBurn, getFeedQuality, getShortage } from './nutrition';
import { getSoilQuality } from './soil';
import { getStormQuality } from './storm';

export interface QualityLine {
  key: 'temperature' | 'humidity' | 'co2' | 'feed' | 'health' | 'disease' | 'burn' | 'soil' | 'storm' | 'hydro' | 'decor' | 'filter' | 'early';
  /** Сколько процентов качества прибавилось или пропало */
  points: number;
  title: string;
  /** Что сделать в следующий раз */
  advice?: string;
}

export interface QualityReport {
  quality: number;
  lines: QualityLine[];
}

export const getIdeal = (plant: PlantState) => findStrain(plant.strainId)?.idealConditions ?? IDEAL_CONDITIONS[plant.variety];

/** При таком содержании CO₂ оценка самая высокая */
export const getBestCo2 = ({ co2Min, co2Max }: { co2Min: number; co2Max: number }) => Math.round((co2Min + co2Max) / 2);

/** Чего в дневнике было больше: выше нормы или ниже */
const getSide = (diary: DiaryPoint[] | undefined, index: 1 | 2 | 3, now: number, min: number, max: number): 'high' | 'low' => {
  const values = [...(diary ?? []).map((point) => point[index]), now];
  const over = values.reduce((sum, v) => sum + Math.max(0, v - max), 0);
  const under = values.reduce((sum, v) => sum + Math.max(0, min - v), 0);
  return over >= under ? 'high' : 'low';
};

/**
 * Раскладывает качество урожая по причинам. Порядок тот же, что в calculateQuality:
 * сначала климат и питание, потом слабое здоровье, болезни и соли, в конце прибавки
 */
export const explainQuality = (plant: PlantState, quality: number, bonus: { decor: number; filter: number }): QualityReport => {
  const ideal = getIdeal(plant);
  const climate = getClimateMarks(plant);
  if (!ideal || !climate) return { quality, lines: [] };
  const side = (index: 1 | 2 | 3, now: number, min: number, max: number) => getSide(plant.diary, index, now, min, max);
  const feed = getFeedQuality(plant);
  const average = (climate.temperature + climate.humidity + climate.co2 + 3 * feed) / 6;
  const shortage = getShortage(plant);
  const hot = side(1, plant.temperature, ideal.tempMin, ideal.tempMax) === 'high';
  const damp = side(2, plant.humidity, ideal.humidityMin, ideal.humidityMax) === 'high';
  // CO₂ оценивается по расстоянию до середины, а не до края нормы
  const bestCo2 = getBestCo2(ideal);
  const stuffy = side(3, plant.co2, bestCo2, bestCo2) === 'high';

  const lines: QualityLine[] = [
    { key: 'feed', points: -(1 - feed) * 50, title: 'Не хватало питания', advice: shortage ? `Сильнее всего не хватало: ${ELEMENT_NAMES[shortage]}. Подкармливайте, когда над растением появится флакон.` : 'Подкармливайте, когда над растением появится флакон.' },
    { key: 'temperature', points: (-(1 - climate.temperature) * 100) / 6, title: hot ? 'Было жарко' : 'Было холодно', advice: `Держите ${ideal.tempMin}–${ideal.tempMax}°. ${hot ? 'Помогут вытяжка и кондиционер.' : 'Помогут лампа помощнее и сплит-система.'}` },
    { key: 'humidity', points: (-(1 - climate.humidity) * 100) / 6, title: damp ? 'Было сыро' : 'Воздух был сухим', advice: `Держите влажность ${ideal.humidityMin}–${ideal.humidityMax}%. ${damp ? 'Поможет вытяжка.' : 'Поможет увлажнитель.'}` },
    { key: 'co2', points: (-(1 - climate.co2) * 100) / 6, title: stuffy ? 'CO₂ было слишком много' : 'Не хватало CO₂', advice: `Лучше всего около ${bestCo2} ppm на свету. ${stuffy ? 'Убавьте генератор CO₂.' : 'Поможет генератор CO₂.'}` },
    { key: 'health', points: -average * (0.5 - plant.health / 200) * 100, title: `Здоровье ${Math.round(plant.health)}%`, advice: 'Слабое растение теряет до половины качества. Не давайте ему сохнуть, голодать и болеть.' },
    { key: 'disease', points: -10 * plant.diseases.length, title: 'Собрано больным', advice: 'Вылечите растение перед сбором.' },
    { key: 'burn', points: -25 * getBurn(plant.salts), title: 'Соли жгли корни', advice: 'Промойте землю и берите раствор слабее.' },
    { key: 'soil', points: getSoilQuality(plant), title: getSoilQuality(plant) > 0 ? 'Хорошая земля' : 'Неподходящая земля', advice: getSoilQuality(plant) < 0 ? 'Замесите смесь под эту культуру.' : undefined },
    { key: 'storm', points: getStormQuality(plant), title: getStormQuality(plant) > 0 ? 'Закалка непогодой' : 'Досталось от непогоды', advice: getStormQuality(plant) < 0 ? 'Загляните в прогноз по значку погоды и приготовьтесь заранее.' : undefined },
    { key: 'hydro', points: getHydroQuality(plant.potId), title: 'Гидропоника' },
    { key: 'decor', points: bonus.decor, title: 'Украшения сада' },
    { key: 'filter', points: bonus.filter, title: 'Чистый воздух' },
  ];
  return {
    quality,
    lines: lines.filter(({ points }) => Math.abs(points) >= 0.5).sort((a, b) => a.points - b.points),
  };
};
