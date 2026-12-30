import type { FruitForm } from '../../config/seeds/forms';
import type { FruitColor } from '../../config/seeds/genetics';
import { isHerb } from '../../config/seeds/waves';
import { getStrainLook } from '../../config/seeds/look';
import { FLOOD_LIMIT, ROT_LIMIT } from '../../utils/flooding';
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
  /** Насколько залиты корни, 0–100 */
  flood?: number;
  /** Сколько раз прищипнули верхушку */
  tops?: number;
  /** Ветки притянуты к краям горшка */
  tied?: boolean;
  /** Признак на листьях: не хватает азота (n), калия (k), фосфора (p) или ожог солями (b) */
  sign?: 'n' | 'k' | 'p' | 'b';
  /** Насколько он заметен, 0–1 */
  signPower?: number;
  /** Размер куста: в тесном горшке он меньше обычного */
  size?: number;
  /** Куст уже собирали: травы после этого отрастают заново */
  cut?: boolean;
}

const KINDS = ['tomato', 'pepper', 'cucumber', 'weed', 'cactus', 'strawberry', 'basil', 'mint', 'sunflower'];
const DEFAULT_COLORS: Record<string, FruitColor> = { tomato: 'red', pepper: 'red', cucumber: 'green', weed: 'green', cactus: 'pink', strawberry: 'red', basil: 'green', mint: 'green', sunflower: 'yellow' };
/** Размер куста на снимках роста: доля от взрослого */
const GROWN = [0.36, 0.55, 0.77, 1];
/** Прогресс всходов, при котором сделаны снимки */
const SPROUTED = [0.2, 0.85];
/** Ниже этой влажности листья повисают */
const WILT_WATER = 20;

/** Во сколько раз снимок на сцене больше, чем в кадре */
const SEED_SCALE = 1.35;
const BUSH_SCALE: Record<string, number> = { pepper: 1.2, weed: 0.9, strawberry: 1.25, basil: 1.15, mint: 1.1 };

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

/** Формы, у которых свои снимки. Обычная форма культуры снята без приставки */
const SHOT_FORMS: Record<string, FruitForm[]> = {
  tomato: ['cherry', 'plum', 'beef', 'striped'],
  pepper: ['cone', 'chili', 'habanero'],
  cucumber: ['gherkin', 'lemon'],
  cactus: ['ball', 'tufts', 'barrel', 'star', 'leaf', 'cluster', 'pads'],
  strawberry: ['wild'],
  sunflower: ['teddy'],
};

/** Начало имени снимка: культура и, если нужно, форма */
const getShape = (kind: string, form?: FruitForm) => (form && SHOT_FORMS[kind]?.includes(form) ? `${kind}-${form}` : kind);

export const getPlantFrame = ({ variety, strainId, stage, progress, health = 100, water = 100, flood = 0, cut = false, sign, signPower = 1, size = 1 }: PlantLook): PlantFrame => {
  const p = clamp(progress / 100);
  const kind = getKind(variety);
  const cactus = kind === 'cactus';
  const sunflower = kind === 'sunflower';
  const herb = isHerb(kind);
  const look = getStrainLook(strainId);
  const color = look?.fruit ?? getDefaultColor(kind);
  const shape = getShape(kind, look?.form);
  // Форма меняет кактус целиком, а у овощей только плоды: куст общий
  const bush = kind === 'weed' ? `weed-${look?.habit ?? 'hybrid'}` : cactus || sunflower ? shape : kind === 'basil' && color === 'purple' ? 'basil-purple' : kind;
  const young = herb ? bush : kind;

  if (stage === 'seed') {
    const base = `${kind}-s${p < 0.65 ? 1 : 2}`;
    return { base, scale: SEED_SCALE, layers: [{ name: base, opacity: 1 }] };
  }

  let base = `${bush}-v4`;
  let scale = (stage !== 'sprout' && BUSH_SCALE[kind]) || 1;
  // Плоды и цветы поверх куста: спелый цвет проступает постепенно
  const top: { name: string; opacity: number; wilts: boolean; raw?: boolean }[] = [];

  if (stage === 'sprout') {
    const late = p >= 0.5;
    base = `${young}-p${late ? 2 : 1}`;
    scale = getSmoothScale(SPROUTED.map((_, i) => `${young}-p${i + 1}`), SPROUTED, p, late ? 1 : 0);
  } else if (stage === 'vegetative' && cactus && shape !== kind) {
    // Начинаем с высоты всходов, чтобы кактус не прыгнул
    const from = Math.max(0.36, getTop('cactus-p2') / getTop(base));
    scale *= from + (1 - from) * p;
  } else if (stage === 'vegetative' || herb) {
    // Травы набирают листья до самого сбора, а после срезки начинают с половины
    const grown = !herb ? 0.36 + p * 0.64 : stage === 'vegetative' ? 0.36 + p * 0.3 : stage === 'fruiting' ? 0.86 + p * 0.14 : cut ? 0.45 + p * 0.41 : 0.66 + p * 0.2;
    const distance = (g: number) => Math.abs(Math.log(g / grown));
    const i = GROWN.reduce((best, g, k) => (distance(g) < distance(GROWN[best]) ? k : best), 0);
    base = `${bush}-v${i + 1}`;
    scale *= getSmoothScale(GROWN.map((_, k) => `${bush}-v${k + 1}`), GROWN, grown, i);
  } else if (cactus) {
    if (stage === 'flowering') top.push({ name: `${bush}-l${p < 0.5 ? 1 : 2}-${color}`, opacity: 1, wilts: false });
    if (stage === 'fruiting') {
      top.push({ name: `${bush}-r2-raw`, opacity: 1, wilts: false }, { name: `${bush}-r2-${color}`, opacity: clamp(p * 1.2), wilts: false });
    }
  } else if (sunflower) {
    // Голова снята отдельно: раскрывается, потом семена темнеют
    if (stage === 'flowering') top.push({ name: `${bush}-l${p < 0.5 ? 1 : 2}-${color}`, opacity: 1, wilts: false });
    else {
      if (p < 0.75) top.push({ name: `${bush}-l2-${color}`, opacity: 1, wilts: false });
      top.push({ name: `${bush}-r2-${color}`, opacity: clamp((p - 0.15) / 0.6), wilts: false });
    }
  } else if (stage === 'flowering') {
    base = `${bush}-l${p < 0.5 ? 1 : 2}`;
  } else if (stage === 'fruiting') {
    const small = kind !== 'weed' && p < 0.35;
    // У особых форм плоды лежат отдельным слоем на обычном кусте
    if (shape === kind || kind === 'weed') base = `${bush}-r${small ? 1 : 2}`;
    else top.push({ name: `${shape}-r${small ? 1 : 2}`, opacity: 1, wilts: true, raw: true });
    if (!small) top.push({ name: `${kind === 'weed' ? bush : shape}-r2`, opacity: clamp(kind === 'weed' ? p * 1.1 : (p - 0.4) / 0.5), wilts: true });
  }

  // Гнилые корни не поднимают воду, поэтому листья повисают и в мокрой земле
  const dry = water < WILT_WATER || flood > ROT_LIMIT || health <= 0;
  const body = dry ? `${base}-d` : base;
  const layers = [{ name: body, opacity: 1 }];
  if (sign && !dry) layers.push({ name: `${base}-${sign}`, opacity: signPower });
  // Слабое растение желтеет. Повисшие листья на снимке уже потускнели
  const yellow = Math.max(clamp((60 - health) / 60) * 0.95, clamp((40 - water) / 40) * 0.5, clamp((flood - FLOOD_LIMIT) / 30) * 0.8);
  if (yellow > 0 && !dry) layers.push({ name: `${base}-y`, opacity: yellow });
  for (const { name, opacity, wilts, raw } of top) {
    if (opacity > 0) layers.push({ name: wilts ? `${name}${dry ? '-d' : ''}-${raw ? 'raw' : color}` : name, opacity });
  }
  return { base: body, scale: scale * size, layers };
};

/** Прищипанный и подвязанный куст ниже и шире обычного */
export const getSpread = ({ tops = 0, tied = false }: PlantLook): [x: number, y: number] => [1 + 0.08 * tops + (tied ? 0.14 : 0), 1 - 0.08 * tops - (tied ? 0.08 : 0)];

/** Высота растения над землёй */
export const getPlantTop = (look: PlantLook): number => {
  const { layers, scale } = getPlantFrame(look);
  return Math.max(...layers.map(({ name }) => -(PLANT_SHOTS[name]?.[1] ?? 0))) * scale * getSpread(look)[1];
};

/** Крупный снимок плода. Опунцию узнают по плоду, остальные кактусы – по цветущему растению */
const getPortrait = (variety: string, color: FruitColor, form?: FruitForm) =>
  `${getShape(getKind(variety), form === 'pads' ? undefined : form)}-${color}`;

export const getFruitShot = (variety: string, color = getDefaultColor(variety), form?: FruitForm): string =>
  `fruit-${getPortrait(variety, color, form)}`;

/** Пакет семян: на этикетке плод сорта */
export const getSeedPacket = (variety: string, color = getDefaultColor(variety), form?: FruitForm): string =>
  `/images/seeds/packet-${getPortrait(variety, color, form)}.webp`;
