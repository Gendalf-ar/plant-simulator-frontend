import type { PlantNature, PlantState } from '../types/plant';
import { getStability } from '../config/seeds/breeding';
import type { SeedStrain } from '../config/seeds/types';
import { isUnnamed } from '../config/seeds/unnamed';
import { isDead } from './flooding';
import { getGraftShare } from './graft';
import { isAutoflower } from './pots';

/** С этого уровня семена вырастают разными и можно брать черенки. Новичку хватает и обычных растений */
export const NATURE_LEVEL = 3;

/** Самое большое отличие от обычного растения, в процентах */
const LIMITS: PlantNature = { crop: 10, speed: 6, hardy: 25, thrift: 15 };
/** Больше этого отбором не прибавить */
const BRED_LIMITS: PlantNature = { crop: 4, speed: 2, hardy: 10, thrift: 6 };
/** Какую часть характера родителей получают потомки */
const INHERITED = 0.5;
/** Чистый сорт повторяет сам себя, и слабая прибавка не стоит отдельной карточки */
const WORTH_CARD = 2;
/** У чистого сорта растения похожи друг на друга: отличия составляют такую долю от самых больших */
const PURE_SHARE = 0.6;
/** Во сколько раз выносливость и экономность дешевле урожая и скорости */
const SMALL_TRAIT = 5;
/** Таким вырастает примерно каждое восьмое семя чистого сорта */
const LUCKY = 4;

export const NATURE_TRAITS: { key: keyof PlantNature; label: string }[] = [
  { key: 'crop', label: 'Урожай' },
  { key: 'speed', label: 'Скорость' },
  { key: 'hardy', label: 'Выносливость' },
  { key: 'thrift', label: 'Экономность' },
];
const KEYS = NATURE_TRAITS.map(({ key }) => key);
const build = (get: (key: keyof PlantNature) => number): PlantNature => Object.fromEntries(KEYS.map((key) => [key, get(key) || 0])) as unknown as PlantNature;

/** Характер нового семени. Чаще всего он близок к обычному. Отбор сдвигает его в лучшую сторону */
export const rollNature = (strain: SeedStrain, random: () => number = Math.random): PlantNature => {
  const share = PURE_SHARE + (1 - PURE_SHARE) * (1 - getStability(strain) / 100);
  return build((key) => Math.round((random() + random() - 1) * LIMITS[key] * share) + (strain.own?.bred?.[key] ?? 0));
};

type Natured = Pick<PlantState, 'nature' | 'graft'>;

/** Доля отличия от обычного растения: 0,05 – на 5% больше. Чужие корни прибавляют своё */
const getShare = (plant: Natured, key: keyof PlantNature): number =>
  Math.max(-LIMITS[key] - BRED_LIMITS[key], Math.min(LIMITS[key] + BRED_LIMITS[key], plant.nature?.[key] ?? 0)) / 100 + getGraftShare(plant.graft, key);

export const getNatureSpeed = (plant: Natured): number => 1 + getShare(plant, 'speed');
/** Насколько сильно куст страдает от плохих условий */
export const getNatureStress = (plant: Natured): number => 1 - getShare(plant, 'hardy');
/** Расход воды и питания */
export const getNatureAppetite = (plant: Natured): number => 1 - getShare(plant, 'thrift');

/** Сколько черенков можно взять с одного куста */
export const MAX_CUTS = 3;
/** Каждый черенок – это ветка, на которой не вырастет урожай */
export const CUT_LOSS = 2;

/** Во сколько раз характер и срезанные черенки изменили урожай */
export const getNatureCrop = (plant: Pick<PlantState, 'nature' | 'graft' | 'cuts'>): number =>
  (1 + getShare(plant, 'crop')) * (1 - (Math.min(MAX_CUTS, plant.cuts ?? 0) * CUT_LOSS) / 100);

/** Характер виден, когда растение подросло */
export const isNatureKnown = (plant: Pick<PlantState, 'stage'>): boolean => plant.stage !== 'seed' && plant.stage !== 'sprout';

const getScore = (n: PlantNature): number => n.crop + n.speed + (n.hardy + n.thrift) / SMALL_TRAIT;
/** Куст заметно лучше других растений того же сорта */
export const isLuckyNature = (nature?: PlantNature, bred?: PlantNature): boolean => !!nature && getScore(nature) - (bred ? getScore(bred) : 0) >= LUCKY;
export const isBetterNature = (a: PlantNature, b?: PlantNature): boolean => getScore(a) > (b ? getScore(b) : 0);
export const isWorthCard = (bred?: PlantNature): boolean => !!bred && getScore(bred) >= WORTH_CARD;

/** Что получат потомки. undefined – родители не лучше обычных, и прибавки не будет */
export const inheritNature = (mother?: PlantNature, father?: PlantNature): PlantNature | undefined => {
  const bred = build((key) => {
    const value = Math.trunc((((mother?.[key] ?? 0) + (father?.[key] ?? 0)) / 2) * INHERITED);
    return Math.max(-BRED_LIMITS[key], Math.min(BRED_LIMITS[key], value));
  });
  return isBetterNature(bred) ? bred : undefined;
};

/** Коротко: «урожай +3%, скорость −1%» */
export const formatNature = (nature: PlantNature): string =>
  NATURE_TRAITS.filter(({ key }) => nature[key]).map(({ key, label }) => `${label.toLowerCase()} ${nature[key] > 0 ? '+' : '−'}${Math.abs(nature[key])}%`).join(', ');

export const describeNature = (nature: PlantNature): string => {
  const score = getScore(nature);
  if (score >= LUCKY) return 'Удачный куст';
  return score <= -LUCKY ? 'Слабее обычного' : 'Обычный куст';
};

/** Почему с куста нельзя взять черенок. null – можно */
export const getCutProblem = (plant: PlantState): string | null => {
  if (isUnnamed(plant.strainId)) return 'Сначала узнайте, что это за сорт.';
  if (isAutoflower(plant)) return 'Автоцветы черенками не размножают: срезанная ветка того же возраста, что и куст, и сразу зацветёт крошечной.';
  if (plant.variety === 'sunflower') return 'Подсолнух черенками не размножают, только семенами.';
  if (isDead(plant)) return 'Растение погибло.';
  if ((plant.cuts ?? 0) >= MAX_CUTS) return `С куста взято ${MAX_CUTS} черенка, больше срезать нельзя.`;
  if (!isNatureKnown(plant)) return 'Растение ещё маленькое. Черенок можно взять, когда оно подрастёт.';
  if (plant.stage === 'fruiting' || (plant.stage === 'flowering' && plant.progress >= 50)) return 'Поздно: ветки одревеснели. Черенки берут, пока куст растёт и только начинает цвести.';
  return null;
};

/** Горшочек и средство для корней: половина цены семени */
export const getCutPrice = (strain: SeedStrain): number => Math.max(5, Math.round(strain.price / 2));
