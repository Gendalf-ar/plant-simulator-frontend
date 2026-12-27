import { getComponents, parseMix } from '../../utils/soil';
import type { Recipe } from '../../utils/soil';

// Общие функции для векторной графики. Всё детерминировано: одинаковые данные дают одинаковую картинку.

/** Мягкий тёмно-зелёный контур: чёрный делает рисунок тяжёлым */
export const OUTLINE = '#2f4b33';

/** Смешивает два цвета #rrggbb: t = 0 – первый, t = 1 – второй */
export const mix = (a: string, b: string, t: number): string => {
  const k = Math.max(0, Math.min(1, t));
  // Короткая запись #fff значит то же, что #ffffff
  const [full, target] = [a, b].map((c) => (c.length === 4 ? c.replace(/\w/g, '$&$&') : c));
  const channel = (i: number) => {
    const from = parseInt(full.slice(i, i + 2), 16);
    const to = parseInt(target.slice(i, i + 2), 16);
    return Math.round(from + (to - from) * k).toString(16).padStart(2, '0');
  };
  return `#${channel(1)}${channel(3)}${channel(5)}`;
};

/** Контур в тон заливке: темнее, но того же оттенка */
export const ink = (color: string): string => mix(color, '#1b2430', 0.52);

/** Псевдослучайное число 0..1, постоянное для одного seed */
export const rnd = (seed: number): number => {
  const x = Math.sin(seed * 127.1 + 11.7) * 43758.5453;
  return x - Math.floor(x);
};

const n = (value: number) => Math.round(value * 10) / 10;

/** Зубчатый лист вдоль оси X */
export const serratedLeaf = (len: number, width: number, teeth: number, half = false): string => {
  const edge: [number, number][] = [];
  for (let i = 1; i < teeth * 2; i++) {
    const t = i / (teeth * 2);
    const w = width * Math.sin(Math.PI * Math.pow(t, 0.8));
    // Нечётные точки – зубцы, чуть сдвинутые к кончику, чётные – впадины
    const tooth = i % 2 === 1;
    edge.push([len * (t + (tooth ? 0.03 : 0)), w * (tooth ? 1.1 : 0.8)]);
  }
  const lower = [...edge].reverse().map(([x, y]) => `L ${n(x)} ${n(y)}`).join(' ');
  const upper = half ? '' : edge.map(([x, y]) => `L ${n(x)} ${n(-y)}`).join(' ');
  return `M 0 0 ${upper} L ${n(len)} 0 ${lower} Z`;
};

export type SubstrateKind = { color: string; grain: string; size: number };

const SUBSTRATES: Record<string, SubstrateKind> = {
  'substrate-soil-universal': { color: '#6b4527', grain: '#8c6240', size: 1.3 },
  'substrate-soil-rich': { color: '#442a18', grain: '#6d4a2e', size: 1.4 },
  'substrate-soil-living': { color: '#33241a', grain: '#7fa05a', size: 1.6 },
  'substrate-coconut': { color: '#8f5d37', grain: '#b98554', size: 1.2 },
  'substrate-perlite': { color: '#d9d6cb', grain: '#ffffff', size: 2 },
  'substrate-vermiculite': { color: '#b98f49', grain: '#e2c27b', size: 1.8 },
  'substrate-clay': { color: '#94492a', grain: '#c8744a', size: 3 },
  'hydro-clay': { color: '#8fc4cf', grain: '#e6f7fa', size: 3 },
  'hydro-perlite': { color: '#d9d6cb', grain: '#ffffff', size: 2.2 },
  'hydro-wool': { color: '#b9b487', grain: '#d9d5ae', size: 1 },
  'hydro-stone': { color: '#94492a', grain: '#c8744a', size: 3 },
  'hydro-nozzle': { color: '#23282e', grain: '#3a424b', size: 1 },
  'substrate-peat': { color: '#4b3023', grain: '#6f4b38', size: 1.2 },
};

/** Основа смеси и крупинки каждого компонента. seed выбирает крупинку: чем больше доля, тем она чаще */
export const getSoilLook = (recipe: Recipe): { color: string; getGrain: (seed: number) => SubstrateKind } => {
  const kinds = getComponents(recipe).flatMap(({ component, parts }) => Array<SubstrateKind>(parts).fill(SUBSTRATES[component.id]));
  if (!kinds.length) return { color: SUBSTRATES['substrate-soil-universal'].color, getGrain: () => SUBSTRATES['substrate-soil-universal'] };
  // Тёмная мелкая земля заполняет промежутки, поэтому светлые крупинки видны, а не разбавляют цвет
  const base = [...kinds].sort((a, b) => a.size - b.size).slice(0, Math.ceil(kinds.length / 2));
  return { color: base.reduce((color, kind, i) => mix(color, kind.color, 1 / (i + 1)), base[0].color), getGrain: (seed) => kinds[Math.floor(rnd(seed) * kinds.length)] };
};

export const getSubstrate = (id?: string | null): ReturnType<typeof getSoilLook> => {
  const recipe = parseMix(id);
  if (recipe) return getSoilLook(recipe);
  const kind = (id && SUBSTRATES[id]) || SUBSTRATES['substrate-soil-universal'];
  return { color: kind.color, getGrain: () => kind };
};

export type PotSpec = { id: string; top: number; bottom: number; height: number };

const POTS: Record<string, PotSpec> = {
  'pot-small': { id: 'pot-small', top: 33, bottom: 23, height: 40 },
  'pot-medium': { id: 'pot-medium', top: 40, bottom: 28, height: 46 },
  'pot-glazed': { id: 'pot-glazed', top: 46, bottom: 34, height: 50 },
  'pot-xl': { id: 'pot-xl', top: 50, bottom: 45, height: 54 },
  'pot-air': { id: 'pot-air', top: 49, bottom: 40, height: 54 },
  'pot-flow': { id: 'pot-flow', top: 24, bottom: 46, height: 50 },
  'pot-dwc': { id: 'pot-dwc', top: 22, bottom: 40, height: 54 },
  'pot-aero': { id: 'pot-aero', top: 18, bottom: 42, height: 56 },
  'pot-large': { id: 'pot-large', top: 47, bottom: 41, height: 50 },
};

export const getPot = (id?: string | null): PotSpec => (id && POTS[id]) || POTS['pot-small'];
