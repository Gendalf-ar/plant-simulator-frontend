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

/** Гладкий лист вдоль оси X длиной len. half – только нижняя половина (для тени) */
export const smoothLeaf = (len: number, width: number, half = false): string => {
  const lower = `C ${n(len * 0.7)} ${n(width * 0.75)} ${n(len * 0.25)} ${n(width)} 0 0 Z`;
  return half
    ? `M 0 0 L ${n(len)} 0 ${lower}`
    : `M 0 0 C ${n(len * 0.25)} ${n(-width)} ${n(len * 0.7)} ${n(-width * 0.75)} ${n(len)} 0 ${lower}`;
};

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

/** Пятилопастный лист огурца: черешок в точке 0,0, лист вправо */
export const lobedLeaf = (radius: number): string => {
  const points: string[] = [];
  for (let deg = -160; deg <= 160; deg += 8) {
    const a = (deg * Math.PI) / 180;
    const r = radius * (0.83 + 0.17 * Math.cos(a * 5)) * (1 - 0.22 * Math.abs(deg / 160));
    points.push(`${n(radius * 0.72 + r * Math.cos(a))} ${n(r * Math.sin(a))}`);
  }
  return `M 0 0 L ${points.join(' L ')} Z`;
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
  'substrate-peat': { color: '#4b3023', grain: '#6f4b38', size: 1.2 },
};

export const getSubstrate = (id?: string | null): SubstrateKind =>
  (id && SUBSTRATES[id]) || SUBSTRATES['substrate-soil-universal'];

export type PotSpec = { top: number; bottom: number; height: number; color: string; rim: string; fabric: boolean };

const POTS: Record<string, PotSpec> = {
  'pot-small': { top: 33, bottom: 23, height: 40, color: '#d0703f', rim: '#e9925f', fabric: false },
  'pot-medium': { top: 40, bottom: 28, height: 46, color: '#3a9aa0', rim: '#6cc4c4', fabric: false },
  'pot-xl': { top: 50, bottom: 45, height: 54, color: '#5b7a4e', rim: '#86a876', fabric: true },
  'pot-air': { top: 49, bottom: 40, height: 54, color: '#33507d', rim: '#f0a63c', fabric: false },
  'pot-large': { top: 47, bottom: 41, height: 50, color: '#566079', rim: '#76819b', fabric: true },
};

export const getPot = (id?: string | null): PotSpec => (id && POTS[id]) || POTS['pot-small'];
