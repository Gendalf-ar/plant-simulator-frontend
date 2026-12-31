import type { Album } from '../data/album';
import { useGameStore } from '../store/gameStore';
import { usePlantStore } from '../store/plantStore';
import type { PlantState } from '../types/plant';
import { addClimate } from './climateLog';
import { DAY_DURATION_SECONDS } from './constants';
import { isDead } from './flooding';
import { getMinutesToHarvest } from './growthTime';
import type { Learned } from './knowledge';
import { addToLog, getFeedScore } from './nutrition';
import { isRipe } from './plantNeeds';
import { BEST_CROP } from './ripeness';
import { getSeasonAfter } from './weather';

/** Насколько хорошо игрок знает сорт: с какого урожая и на сколько единиц качества может ошибиться прогноз */
export const STRAIN_STEPS = [
  { from: 0, name: 'Незнаком', spread: null },
  { from: 1, name: 'Пробовали', spread: 15 },
  { from: 3, name: 'Знаком', spread: 9 },
  { from: 6, name: 'Изучен', spread: 5 },
] as const;

export interface StrainKnowledge {
  step: number;
  /** Сколько урожаев до следующей ступени. null – выше некуда */
  left: number | null;
}

/** Каждый урожай сорта – шаг. Закон, открытый на нём в лаборатории, – ещё один */
export const getStrainKnowledge = ({ album, labBook }: { album: Album; labBook: Learned['labBook'] }, strainId: string): StrainKnowledge => {
  const isStudied = Object.values(labBook?.laws ?? {}).some((strains) => strains.includes(strainId));
  const points = (album[strainId]?.harvests ?? 0) + (isStudied ? 1 : 0);
  const step = STRAIN_STEPS.filter((s) => points >= s.from).length - 1;
  return { step, left: step < STRAIN_STEPS.length - 1 ? STRAIN_STEPS[step + 1].from - points : null };
};

export interface CropForecast {
  quality: [from: number, to: number];
  /** Верхняя граница – если собрать в лучший момент */
  coins: [from: number, to: number];
  /** Урожай созреет в свой сезон, и надбавка уже в цене. maybe – сезон может смениться раньше */
  inSeason: 'yes' | 'no' | 'maybe';
}

/** Сколько последних записей дневника говорят о том, как растение кормят сейчас */
const RECENT = 6;
/** На такую долю может ошибиться расчёт срока. Если за это время сменится сезон, цена остаётся под вопросом */
const TIME_ERROR = 0.07;

/** Сытость скачет от подкормки до подкормки: средняя по последним записям дневника и её обычный разброс */
const getFeeding = (plant: PlantState): { mean: number; swing: number } => {
  const recent = [getFeedScore(plant), ...(plant.diary ?? []).slice(-RECENT).map((point) => point[5] / 100)];
  const mean = recent.reduce((sum, score) => sum + score, 0) / recent.length;
  return { mean, swing: Math.sqrt(recent.reduce((sum, score) => sum + (score - mean) ** 2, 0) / recent.length) };
};

/** Уровень питания, который даёт такую сытость */
const getLevel = (score: number): number => 10 + 50 * score;

/** Каким станет растение к сбору, если ухаживать за ним так же, как сейчас */
const growUp = (plant: PlantState, days: number, score: number): PlantState => {
  const level = getLevel(score);
  const grown: PlantState = {
    ...plant, stage: 'fruiting', progress: 100,
    health: plant.health < 60 ? plant.health : 100,
    nitrogen: level, phosphorus: level, potassium: level,
    climateLog: addClimate(plant.climateLog, days, plant),
  };
  return { ...grown, feedLog: addToLog(plant.feedLog, days, grown) };
};

/** У каждого куста прогноз смещён по-своему, иначе середина выдавала бы точный ответ */
const getSkew = (plantId: string): number =>
  ([...plantId].reduce((sum, char) => (sum * 31 + char.charCodeAt(0)) % 997, 7) / 997 - 0.5) * 0.6;

const round = (coins: number): number => {
  const step = coins >= 2000 ? 100 : coins >= 200 ? 10 : 1;
  return Math.round(coins / step) * step;
};

/** Сколько даст куст при таком же уходе. null – сорт ещё незнаком или загадывать нечего */
export const getCropForecast = (plant: PlantState): CropForecast | null => {
  const game = useGameStore.getState();
  const { spread } = STRAIN_STEPS[getStrainKnowledge(game, plant.strainId).step];
  if (spread === null || plant.stage === 'seed' || isDead(plant) || isRipe(plant)) return null;

  const minutes = getMinutesToHarvest(plant);
  const days = minutes === null ? Math.max(0, plant.totalDays - (plant.growthDays ?? 0)) : (minutes * 60) / DAY_DURATION_SECONDS;
  const { estimateHarvest } = usePlantStore.getState();
  const { mean, swing } = getFeeding(plant);
  const grown = growUp(plant, days, mean);
  // Все сезоны, в которые урожай может созреть: у долгих сортов их бывает несколько
  const first = Math.max(0, Math.floor(days * (1 - TIME_ERROR) - 0.5));
  const last = Math.ceil(days * (1 + TIME_ERROR) + 0.5);
  const seasons = [...new Set(Array.from({ length: last - first + 1 }, (_, i) => getSeasonAfter(game.season, game.day, first + i)))];
  const middle = estimateHarvest(grown);
  if (!middle) return null;

  // Качество зависит и от сытости в миг сбора. Кто кормит рывками, может попасть и на сытый день, и на голодный
  const hungry = getLevel(Math.max(0, mean - swing));
  const luck = middle.quality - (estimateHarvest({ ...grown, nitrogen: hungry, phosphorus: hungry, potassium: hungry })?.quality ?? middle.quality);
  const from = Math.max(0, Math.round(middle.quality - luck - spread * (1 + getSkew(plant.plantId))));
  const to = Math.min(100, Math.round(from + (spread + luck) * 2));
  const guesses = seasons.flatMap((season) => [from, to].map((quality) => estimateHarvest(grown, { season, quality })!));
  const coins = guesses.map(({ reward }) => reward.coins);
  const isMixed = guesses.some((g) => g.inSeason !== guesses[0].inSeason);
  return {
    quality: [from, to], coins: [round(Math.min(...coins)), round(Math.max(...coins) * (1 + BEST_CROP))],
    inSeason: isMixed ? 'maybe' : guesses[0].inSeason ? 'yes' : 'no',
  };
};
