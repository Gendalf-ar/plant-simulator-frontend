import { EQUIPMENT_SHOP } from '../config/equipment';
import { findStrain } from '../config/seeds/registry';
import { MAX_CLAY_PARTS, SOIL_COMPONENTS, SOIL_TASTES } from '../data/soil';
import type { SoilComponent } from '../data/soil';
import type { Pot, Substrate } from '../types/equipment';
import type { PlantState, PlantVariety } from '../types/plant';
import { getLifeQuality } from './soilLife';

/** Доли компонентов: буква → сколько десятых частей. Всего их десять */
export type Recipe = Record<string, number>;
export const PARTS = 10;

/** Лучшая смесь ускоряет рост на столько, худшая на столько замедляет */
const BEST_SPEED = 0.08;
const WORST_SPEED = 0.1;
/** Столько же лучшая смесь прибавляет к качеству, а худшая отнимает */
const BEST_QUALITY = 3;
/** В замес сразу кладут немного удобрений, чтобы бедная смесь не морила росток голодом */
const START_NPK = 40;

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
const isMixId = (id?: string | null): id is string => !!id?.startsWith('mix-');

/** Рецепт записан в самом номере: mix-u5-t2-p2-k1. Поэтому смесь узнают и другой телефон, и друг в гостях */
export const getMixId = (recipe: Recipe): string =>
  ['mix', ...SOIL_COMPONENTS.filter((c) => recipe[c.code] > 0).map((c) => `${c.code}${recipe[c.code]}`)].join('-');

/** null – такой смеси быть не может */
export const parseMix = (id?: string | null): Recipe | null => {
  if (!isMixId(id)) return null;
  const recipe: Recipe = {};
  for (const part of id.slice(4).split('-')) {
    const [, code, count] = /^([a-z])([1-9])$/.exec(part) ?? [];
    if (!SOIL_COMPONENTS.some((c) => c.code === code) || recipe[code]) return null;
    recipe[code] = Number(count);
  }
  return countParts(recipe) === PARTS ? recipe : null;
};

export const countParts = (recipe: Recipe): number => Object.values(recipe).reduce((sum, n) => sum + n, 0);

export const getComponents = (recipe: Recipe): { component: SoilComponent; parts: number }[] =>
  SOIL_COMPONENTS.flatMap((component) => (recipe[component.code] > 0 ? [{ component, parts: recipe[component.code] }] : []));

export const describeRecipe = (recipe: Recipe): string =>
  getComponents(recipe).map(({ component, parts }, i) => `${i ? component.name.toLowerCase() : component.name} ${parts * 10}%`).join(', ');

/** Наполнитель гидропоники сам не кормит и просит раствор обычной крепости */
const hydroSubstrate = (id: string): Substrate | null => {
  const part = EQUIPMENT_SHOP.hydroParts.find((p) => p.id === id);
  return part ? {
    id, name: part.name, nutritionBonus: 1, waterRetention: part.retention, initialNPK: { n: 60, p: 60, k: 60 }, cec: part.retention * 20, price: part.price, requiredLevel: part.requiredLevel,
  } : null;
};
const shopSubstrate = (id?: string | null) => EQUIPMENT_SHOP.substrates.find((s) => s.id === id);
const cache = new Map<string, Substrate | null>();

/** Свойства земли в горшке: товара из магазина или своей смеси */
export const findSubstrate = (id?: string | null): Substrate | null => {
  if (!isMixId(id)) return shopSubstrate(id) ?? (id ? hydroSubstrate(id) : null);
  const known = cache.get(id);
  if (known !== undefined) return known;
  const recipe = parseMix(id);
  const mixed = recipe && blend(id, recipe);
  cache.set(id, mixed);
  return mixed;
};

/** Среднее по долям. Рецепт может быть ещё не собран до 100% */
export const blend = (id: string, recipe: Recipe): Substrate => {
  const parts = getComponents(recipe).map(({ component, parts }) => ({ soil: shopSubstrate(component.id)!, share: parts / Math.max(1, countParts(recipe)) }));
  const average = (get: (soil: Substrate) => number) => parts.reduce((sum, { soil, share }) => sum + get(soil) * share, 0);
  return {
    id,
    name: 'Своя смесь',
    nutritionBonus: average((s) => s.nutritionBonus),
    waterRetention: average((s) => s.waterRetention),
    initialNPK: {
      n: Math.max(START_NPK, average((s) => s.initialNPK.n)),
      p: Math.max(START_NPK, average((s) => s.initialNPK.p)),
      k: Math.max(START_NPK, average((s) => s.initialNPK.k)),
    },
    cec: average((s) => s.cec),
    price: 0,
    requiredLevel: 1,
  };
};

/** Сколько десятых долей смеси рыхлят землю */
export const getAir = (recipe: Recipe): number =>
  getComponents(recipe).reduce((sum, { component, parts }) => sum + component.air * parts, 0);

/** То же, но лишний керамзит не считается: он только занимает место */
const getUsefulAir = (recipe: Recipe): number => getAir(recipe) - Math.max(0, (recipe.k ?? 0) - MAX_CLAY_PARTS);

export interface SoilFit {
  /** От −1 (совсем не подходит) до 1 (лучше некуда) */
  score: number;
  /** Чего не хватает корням */
  trouble: 'dense' | 'loose' | 'hungry' | null;
}

/** Подходит ли смесь культуре: сначала воздух у корней, потом запас удобрений */
export const getSoilFit = (recipe: Recipe, variety: PlantVariety): SoilFit => {
  const { air: [min, max], hold } = SOIL_TASTES[variety];
  const lack = min - getUsefulAir(recipe);
  const missed = Math.max(0, lack, getAir(recipe) - max);
  const airScore = clamp(1 - missed / 2, -1, 1);
  const held = clamp((blend('', recipe).cec / hold - 0.6) / 0.4, 0, 1);
  const score = airScore > 0 ? airScore * (0.7 + 0.3 * held) : airScore;
  return { score, trouble: missed > 0.01 ? (lack >= missed ? 'dense' : 'loose') : held < 0.95 ? 'hungry' : null };
};

/** На сколько процентов смесь меняет скорость роста и на сколько единиц качество */
export const getFitEffect = ({ score }: SoilFit): { speed: number; quality: number } => ({
  speed: Math.round(score * (score > 0 ? BEST_SPEED : WORST_SPEED) * 100),
  quality: Math.round(score * BEST_QUALITY),
});

const signed = (value: number) => `${value > 0 ? '+' : '−'}${Math.abs(value)}`;

/** «рост +8%, качество +3» */
export const formatFit = (fit: SoilFit): string => {
  const { speed, quality } = getFitEffect(fit);
  return [speed ? `рост ${signed(speed)}%` : 'рост обычный', quality !== 0 && `качество ${signed(quality)}`].filter(Boolean).join(', ');
};

/** Лучшая для культуры смесь, которой хватит на горшок. null – лучше обычная земля. Если обычной нет, подойдёт любая смесь */
export const chooseMix = (mixes: { id: string; liters: number }[], variety: PlantVariety, liters: number, hasPlain = true): string | null =>
  mixes
    .flatMap(({ id, liters: left }) => {
      const recipe = parseMix(id);
      return recipe && left >= liters ? [{ id, score: getSoilFit(recipe, variety).score }] : [];
    })
    .filter(({ score }) => score > 0 || !hasPlain)
    .sort((a, b) => b.score - a.score)[0]?.id ?? null;

const fitOf = (plant: Pick<PlantState, 'substrateId' | 'strainId' | 'variety'>): SoilFit | null => {
  const recipe = parseMix(plant.substrateId);
  return recipe && getSoilFit(recipe, findStrain(plant.strainId)?.category ?? plant.variety);
};

/** Тяжёлая смесь вредит, пока она мокрая: корням нечем дышать. Подсохнет – вреда меньше */
const getWetHarm = (water: number) => 0.3 + 0.7 * clamp((water - 40) / 40, 0, 1);

/** Как своя смесь меняет скорость роста. Обычная земля из магазина ничего не меняет */
export const getSoilSpeed = (plant: PlantState): number => {
  const fit = fitOf(plant);
  if (!fit) return 1;
  if (fit.score > 0) return 1 + BEST_SPEED * fit.score;
  return 1 + WORST_SPEED * fit.score * (fit.trouble === 'dense' ? getWetHarm(plant.waterLevel) : 1);
};

export const getSoilQuality = (plant: PlantState): number => {
  const fit = fitOf(plant);
  return fit ? getFitEffect(fit).quality + getLifeQuality(plant.soilLife) : 0;
};

/** Корни задыхаются в мокрой тяжёлой смеси */
export const isSoaked = (plant: PlantState): boolean => {
  const fit = fitOf(plant);
  return !!fit && fit.score < 0 && fit.trouble === 'dense' && plant.waterLevel > 70;
};

/** «1,5 л» */
export const formatLiters = (liters: number): string => `${(Math.floor(liters * 10 + 1e-6) / 10).toLocaleString('ru-RU')} л`;

/** Сколько литров земли входит в горшок */
export const getPotLiters = (potId?: string | null): number =>
  Math.round(((EQUIPMENT_SHOP.pots as Pot[]).find((p) => p.id === potId)?.volumeMultiplier ?? 1) * 10);

/** Есть ли во что сажать: обычная земля, своя смесь на целый горшок или гидропоника со своим наполнителем */
export const hasSoilFor = (potIds: string[], mixes: { liters: number }[], substrateId: string | null): boolean =>
  !!substrateId || potIds.some((id) => EQUIPMENT_SHOP.hydroSystems.some((s) => s.id === id) || mixes.some((m) => m.liters >= getPotLiters(id)));

export const getMixPrice = (recipe: Recipe, liters: number): number =>
  Math.ceil(liters * getComponents(recipe).reduce((sum, { component, parts }) => sum + (component.price * parts) / PARTS, 0) - 1e-9);

/** Почему компонент нельзя добавить. null – можно */
export const getComponentLock = (component: SoilComponent, level: number, inventory: { id: string; quantity: number }[]): string | null => {
  const { requiredLevel } = shopSubstrate(component.id)!;
  if (level < requiredLevel) return `Откроется на ${requiredLevel} уровне`;
  if (component.needsOwned && !inventory.some((i) => i.id === component.id && i.quantity > 0)) return 'Сначала купите её в магазине';
  return null;
};
