import { PlantVariety } from '../../types/plant';
import type { PlantNature } from '../../types/plant';
import { expressForm, getDefaultForm } from './forms';
import type { FruitForm } from './forms';
import { expressTrait } from './genetics';
import type { Allele, Genes, TraitKey } from './genetics';
import { expressScent } from './scents';
import type { Aroma, Scent } from './scents';
import { buildStrain } from './build';
import { findStrain } from './registry';
import type { Habit, SeedConfig, SeedStrain } from './types';

type Pair<T> = [T, T];
/** Время роста и уровень наследуются вместе: иначе получался бы сорт с ценой долгого и скоростью быстрого */
interface Base { growth: number; level: number }
type Ideal = SeedConfig['idealConditions'];

/** С этого уровня можно скрещивать растения */
export const BREEDING_LEVEL = 3;

/** Всё, что передаётся по наследству: по одному гену от матери и отца */
export interface Dna {
  genes: Genes;
  base: Pair<Base>;
  auto: Pair<boolean>;
  habit?: Pair<Habit>;
  resin?: Pair<Allele>;
  form?: Pair<FruitForm>;
  /** Главный запах */
  scent?: Pair<Scent>;
  /** Нотка в запахе */
  note?: Pair<Scent>;
}

/** F – от разных родителей, S – от самоопыления, BX – от возврата к одному из предков */
export interface Generation { kind: 'F' | 'S' | 'BX'; n: number }

/** Сорт, который вывел игрок */
export interface OwnStrain {
  id: string;
  name: string;
  category: PlantVariety;
  dna: Dna;
  ideal: Ideal;
  motherId: string;
  fatherId: string;
  /** Имена остаются в родословной, даже если карточку родителя удалят */
  motherName: string;
  fatherName: string;
  generation: Generation;
  /** Общая у братьев и сестёр */
  family: string;
  /** К какому предку возвращались */
  recurrent?: string;
  note: string;
  createdAt: number;
  /** Отбор: что в среднем прибавлено к характеру каждого семени. При продаже не передаётся */
  bred?: PlantNature;
  /** Семена куплены у другого игрока */
  isBought?: boolean;
}

const twice = <T>(value: T): Pair<T> => [value, value];

/** У сортов, выведенных до появления форм, она как у матери */
const getOldForm = (own: OwnStrain): Pair<FruitForm> | undefined => {
  const form = findStrain(own.motherId)?.form ?? getDefaultForm(own.category);
  return form && twice(form);
};

/** У сортов, выведенных до появления запахов, он тоже как у матери */
const UNKNOWN_AROMA: Aroma = ['earth', 'earth'];
const getOldAroma = (own: OwnStrain): Pick<Dna, 'scent' | 'note'> => {
  if (own.category !== PlantVariety.WEED) return {};
  const [scent, note] = findStrain(own.motherId)?.aroma ?? UNKNOWN_AROMA;
  return { scent: twice(scent), note: twice(note) };
};

/** Записаны ли все признаки, которые есть у этого вида */
export const isFullDna = ({ dna, category }: OwnStrain): boolean => (!!dna.form || !getDefaultForm(category)) && (category !== PlantVariety.WEED || !!dna.scent);
export const getOwnDna = (own: OwnStrain): Dna => (isFullDna(own) ? own.dna : { ...own.dna, ...(!own.dna.scent && getOldAroma(own)), form: own.dna.form ?? getOldForm(own) });
const getForm = (strain: SeedStrain) => strain.form ?? getDefaultForm(strain.category);

export const getDna = (strain: SeedStrain): Dna => (strain.own ? getOwnDna(strain.own) : {
  genes: strain.genes,
  base: twice({ growth: strain.growth, level: strain.requiredLevel }),
  auto: twice(strain.floweringType !== 'photoperiod'),
  ...(strain.habit && { habit: twice(strain.habit) }),
  ...(strain.resin && { resin: twice(strain.resin as Allele) }),
  ...(getForm(strain) && { form: twice(getForm(strain)!) }),
  ...(strain.aroma && { scent: twice(strain.aroma[0]), note: twice(strain.aroma[1]) }),
});

/** Пары генов по одной. Порядок в паре не важен */
const getLoci = ({ genes, base, auto, habit, resin, form, scent, note }: Dna): Pair<string>[] =>
  [...Object.keys(genes).sort().map((k) => genes[k as keyof Genes]), base, auto, habit, resin, form, scent, note]
    .flatMap((pair) => (pair ? [pair.map((v) => (typeof v === 'object' ? `${v.growth}/${v.level}` : String(v))).sort() as Pair<string>] : []));

const getDnaKey = (dna: Dna) => JSON.stringify(getLoci(dna));

/** Доля одинаковых пар генов в процентах. При 100% все потомки повторяют родителя */
export const getStability = (strain: SeedStrain): number => {
  const loci = getLoci(getDna(strain));
  return Math.floor((100 * loci.filter(([a, b]) => a === b).length) / loci.length);
};

const crossDna = (mother: Dna, father: Dna, random: () => number): Dna => {
  const pick = <T>(m: Pair<T>, f: Pair<T>): Pair<T> => [m[random() < 0.5 ? 0 : 1], f[random() < 0.5 ? 0 : 1]];
  const m = mother.genes;
  const f = father.genes;
  return {
    genes: {
      speed: pick(m.speed, f.speed), yield: pick(m.yield, f.yield), price: pick(m.price, f.price),
      hardiness: pick(m.hardiness, f.hardiness), thrift: pick(m.thrift, f.thrift), color: pick(m.color, f.color),
    },
    base: pick(mother.base, father.base),
    auto: pick(mother.auto, father.auto),
    ...(mother.habit && father.habit && { habit: pick(mother.habit, father.habit) }),
    ...(mother.resin && father.resin && { resin: pick(mother.resin, father.resin) }),
    ...(mother.form && father.form && { form: pick(mother.form, father.form) }),
    ...(mother.scent && father.scent && { scent: pick(mother.scent, father.scent) }),
    ...(mother.note && father.note && { note: pick(mother.note, father.note) }),
  };
};

/** Разные виды не скрещиваются */
export const canCross = (mother: SeedStrain, father: SeedStrain): boolean => mother.category === father.category;

/** Сколько разных растений встретится среди семян. Чем лучше урожай, тем их больше */
const getSiblingCount = (quality: number) => (quality >= 90 ? 4 : quality >= 60 ? 3 : 2);
const SEEDS_PER_SIBLING = 2;
export const MAX_SEEDS = getSiblingCount(100) * SEEDS_PER_SIBLING;
export const MIN_SEEDS = getSiblingCount(0) * SEEDS_PER_SIBLING;

/** Семена одного опыления. Одинаковые по генам лежат вместе */
export const breedSeeds = (mother: SeedStrain, father: SeedStrain, quality: number, random = Math.random) => {
  const lots = new Map<string, { dna: Dna; count: number }>();
  for (let i = 0; i < getSiblingCount(quality); i++) {
    const dna = crossDna(getDna(mother), getDna(father), random);
    const key = getDnaKey(dna);
    lots.set(key, { dna, count: (lots.get(key)?.count ?? 0) + SEEDS_PER_SIBLING });
  }
  return [...lots.values()];
};

/** То, что у одного из сортов ещё не записано, не сравниваем */
export const isSameDna = (a: Dna, b: Dna) => {
  const known = (dna: Dna): Dna => ({ ...dna, form: a.form && b.form && dna.form, scent: a.scent && b.scent && dna.scent, note: a.note && b.note && dna.note });
  return getDnaKey(known(a)) === getDnaKey(known(b));
};

type Descent = Pick<OwnStrain, 'generation' | 'family' | 'recurrent'>;

const hasAncestor = (strain: SeedStrain | undefined, id: string): boolean =>
  strain?.own !== undefined && [strain.own.motherId, strain.own.fatherId].some((parentId) => parentId === id || hasAncestor(findStrain(parentId), id));

/** Сколько раз подряд возвращались к этому предку. Самоопыление счёт не сбивает */
const countBackcrosses = (strain: SeedStrain | undefined, id: string): number => {
  if (!strain?.own) return 0;
  if (strain.own.recurrent === id) return strain.own.generation.n;
  return strain.own.motherId === strain.own.fatherId ? countBackcrosses(findStrain(strain.own.motherId), id) : 0;
};

const getBackcross = (child: SeedStrain, parent: SeedStrain): Descent | null => {
  if (!hasAncestor(child, parent.id)) return null;
  return { generation: { kind: 'BX', n: countBackcrosses(child, parent.id) + 1 }, family: [child.id, parent.id].sort().join('+'), recurrent: parent.id };
};

/** Как называется поколение от этих родителей */
export const getDescent = (mother: SeedStrain, father: SeedStrain): Descent => {
  if (mother.id === father.id) {
    const n = mother.own?.generation.kind === 'S' ? mother.own.generation.n + 1 : 1;
    return { generation: { kind: 'S', n }, family: `${mother.id}*` };
  }
  const back = getBackcross(mother, father) ?? getBackcross(father, mother);
  if (back) return back;
  if (mother.own && father.own && mother.own.family === father.own.family) {
    return { generation: { kind: 'F', n: Math.max(mother.own.generation.n, father.own.generation.n) + 1 }, family: mother.own.family };
  }
  return { generation: { kind: 'F', n: 1 }, family: [mother.id, father.id].sort().join('+') };
};

export const formatGeneration = ({ kind, n }: Generation) => `${kind}${n}`;

const round1 = (value: number) => Math.round(value * 10) / 10;
const HABIT_SCALE: Record<Habit, number> = { indica: 0, hybrid: 1, sativa: 2 };

/** Условия, которые подходят потомкам: среднее между родителями */
export const mixIdeal = (a: Ideal, b: Ideal): Ideal => {
  const mix = <T extends object>(x: T, y: T): T =>
    Object.fromEntries(Object.entries(x).map(([key, value]) => {
      const other = y[key as keyof T];
      return [key, typeof value === 'object' ? mix(value, other as object) : round1((value + (other as number)) / 2)];
    })) as T;
  return mix(a, b);
};

/** Собирает сорт игрока для всех расчётов игры */
export const buildOwnStrain = (own: OwnStrain): SeedStrain => {
  const { genes, base: [a, b], auto, habit, resin } = own.dna;
  const { form, scent, note } = getOwnDna(own);
  const lean = habit && HABIT_SCALE[habit[0]] + HABIT_SCALE[habit[1]];
  return {
    ...buildStrain({
      id: own.id,
      name: own.name,
      category: own.category,
      description: `${formatGeneration(own.generation)}: ${own.motherName} × ${own.fatherName}`,
      growth: Math.sqrt(a.growth * b.growth),
      genes,
      requiredLevel: Math.round((a.level + b.level) / 2),
      idealConditions: own.ideal,
      // Автоцвет – слабый ген: проявится, только если достался от обоих родителей
      floweringType: auto[0] && auto[1] ? 'auto' : 'photoperiod',
      ...(own.category === PlantVariety.WEED && { isAutoflower: auto[0] && auto[1] }),
      ...(lean !== undefined && { habit: lean <= 1 ? 'indica' : lean >= 3 ? 'sativa' : 'hybrid' } as const),
      ...(resin && { resin: expressTrait(resin) }),
      ...(form && { form: expressForm(form) }),
      ...(scent && note && { aroma: [expressScent(scent), expressScent(note)] as Aroma }),
    }),
    own,
  };
};

/** Будут ли потомки цвести сами: все, некоторые или никто */
export const getAutoForecast = (mother: SeedStrain, father: SeedStrain): 'all' | 'some' | 'none' => {
  const [m, f] = [getDna(mother).auto, getDna(father).auto];
  if ([...m, ...f].every(Boolean)) return 'all';
  return m.some(Boolean) && f.some(Boolean) ? 'some' : 'none';
};

/** Какие запахи встретятся у потомков */
export const getAromaForecast = (mother: SeedStrain, father: SeedStrain): { main: Scent[]; note: Scent[] } | null => {
  const [m, f] = [getDna(mother), getDna(father)];
  if (!m.scent || !f.scent || !m.note || !f.note) return null;
  const mix = (a: Pair<Scent>, b: Pair<Scent>) => [...new Set(a.flatMap((x) => b.map((y) => expressScent([x, y]))))];
  return { main: mix(m.scent, f.scent), note: mix(m.note, f.note) };
};

export interface TraitRange { key: TraitKey | 'resin'; min: number; max: number }

/** В каких пределах получатся признаки потомков */
export const getForecast = (mother: SeedStrain, father: SeedStrain): TraitRange[] => {
  const m = getDna(mother);
  const f = getDna(father);
  const range = (key: TraitRange['key'], a: Pair<Allele>, b: Pair<Allele>): TraitRange => {
    const values = a.flatMap((x) => b.map((y) => expressTrait([x, y])));
    return { key, min: Math.min(...values), max: Math.max(...values) };
  };
  return [
    ...(['speed', 'yield', 'price', 'hardiness', 'thrift'] as const).map((key) => range(key, m.genes[key], f.genes[key])),
    ...(m.resin && f.resin ? [range('resin', m.resin, f.resin)] : []),
  ];
};
