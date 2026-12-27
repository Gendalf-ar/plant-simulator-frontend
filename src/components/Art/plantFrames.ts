import type { FruitColor } from '../../config/seeds/genetics';
import { getStrainLook } from '../../config/seeds/look';
import { PLANT_SHOTS } from './plantShots';

/** Что нарисовать: снимки одного кадра накладываются друг на друга и растут из точки 0,0 */
export interface PlantFrame {
  /** Основной снимок. По нему же берутся места для пятен и тли */
  base: string;
  scale: number;
  layers: { name: string; opacity: number }[];
}

export interface PlantLook {
  variety?: string;
  strainId?: string;
  stage: string;
  /** Прогресс внутри стадии, 0–100 */
  progress: number;
  health?: number;
  water?: number;
}

const KINDS = ['tomato', 'pepper', 'cucumber', 'weed', 'cactus'];
const DEFAULT_COLORS: Record<string, FruitColor> = { tomato: 'red', pepper: 'red', cucumber: 'green', weed: 'green', cactus: 'pink' };
/** Размер куста на снимках роста: доля от взрослого */
const GROWN = [0.36, 0.55, 0.77, 1];
/** Прогресс всходов, при котором сделаны снимки */
const SPROUTED = [0.2, 0.85];
/** Ниже этой влажности листья повисают */
const WILT_WATER = 20;

/** Во сколько раз снимок на сцене больше, чем в кадре */
const SEED_SCALE = 1.35;
const BUSH_SCALE: Record<string, number> = { pepper: 1.2, weed: 0.9 };

const clamp = (v: number) => Math.max(0, Math.min(1, v));
const getTop = (name: string) => -PLANT_SHOTS[name][1];

/** Масштаб снимка: высота растёт плавно от кадра к кадру и не прыгает при их смене */
const getSmoothScale = (names: string[], marks: number[], value: number, shown: number) => {
  const next = Math.min(marks.length - 1, Math.max(1, marks.findIndex((mark) => value <= mark)));
  const share = (value - marks[next - 1]) / (marks[next] - marks[next - 1]);
  const [from, to] = [getTop(names[next - 1]), getTop(names[next])];
  return (from + (to - from) * (value > marks[marks.length - 1] ? 1 : share)) / getTop(names[shown]);
};

export const getKind = (variety = 'tomato') => (KINDS.includes(variety) ? variety : 'tomato');
export const getDefaultColor = (variety?: string): FruitColor => DEFAULT_COLORS[getKind(variety)];

export const getPlantFrame = ({ variety, strainId, stage, progress, health = 100, water = 100 }: PlantLook): PlantFrame => {
  const p = clamp(progress / 100);
  const kind = getKind(variety);
  const cactus = kind === 'cactus';
  const look = getStrainLook(strainId);
  const color = look?.fruit ?? getDefaultColor(kind);
  const bush = kind === 'weed' ? `weed-${look?.habit ?? 'hybrid'}` : kind;

  if (stage === 'seed') {
    const base = `${kind}-s${p < 0.65 ? 1 : 2}`;
    return { base, scale: SEED_SCALE, layers: [{ name: base, opacity: 1 }] };
  }

  let base = `${bush}-v4`;
  let scale = (stage !== 'sprout' && BUSH_SCALE[kind]) || 1;
  // Плоды и цветы поверх куста: спелый цвет проступает постепенно
  const top: { name: string; opacity: number; wilts: boolean }[] = [];

  if (stage === 'sprout') {
    const late = p >= 0.5;
    base = `${kind}-p${late ? 2 : 1}`;
    scale = getSmoothScale(SPROUTED.map((_, i) => `${kind}-p${i + 1}`), SPROUTED, p, late ? 1 : 0);
  } else if (stage === 'vegetative') {
    const grown = 0.36 + p * 0.64;
    const distance = (g: number) => Math.abs(Math.log(g / grown));
    const i = GROWN.reduce((best, g, k) => (distance(g) < distance(GROWN[best]) ? k : best), 0);
    base = `${bush}-v${i + 1}`;
    scale *= getSmoothScale(GROWN.map((_, k) => `${bush}-v${k + 1}`), GROWN, grown, i);
  } else if (cactus) {
    if (stage === 'flowering') top.push({ name: `cactus-l${p < 0.5 ? 1 : 2}-${color}`, opacity: 1, wilts: false });
    if (stage === 'fruiting') {
      top.push({ name: 'cactus-r2-raw', opacity: 1, wilts: false }, { name: `cactus-r2-${color}`, opacity: clamp(p * 1.2), wilts: false });
    }
  } else if (stage === 'flowering') {
    base = `${bush}-l${p < 0.5 ? 1 : 2}`;
  } else if (stage === 'fruiting') {
    const small = kind !== 'weed' && p < 0.35;
    base = `${bush}-r${small ? 1 : 2}`;
    if (!small) top.push({ name: `${bush}-r2`, opacity: clamp(kind === 'weed' ? p * 1.1 : (p - 0.4) / 0.5), wilts: true });
  }

  const dry = water < WILT_WATER;
  const body = dry ? `${base}-d` : base;
  const layers = [{ name: body, opacity: 1 }];
  // Слабое растение желтеет. Повисшие листья на снимке уже потускнели
  const yellow = Math.max(clamp((60 - health) / 60) * 0.95, clamp((40 - water) / 40) * 0.5);
  if (yellow > 0 && !dry) layers.push({ name: `${base}-y`, opacity: yellow });
  for (const { name, opacity, wilts } of top) {
    if (opacity > 0) layers.push({ name: wilts ? `${name}${dry ? '-d' : ''}-${color}` : name, opacity });
  }
  return { base: body, scale, layers };
};

/** Высота растения над землёй */
export const getPlantTop = (look: PlantLook): number => {
  const { layers, scale } = getPlantFrame(look);
  return Math.max(...layers.map(({ name }) => -(PLANT_SHOTS[name]?.[1] ?? 0))) * scale;
};

/** Пакет семян: цвет плода на этикетке – как у сорта */
export const getSeedPacket = (variety: string, color = getDefaultColor(variety)): string =>
  `/images/seeds/packet-${getKind(variety)}-${color}.webp`;
