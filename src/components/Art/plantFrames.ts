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
  /** Имя кадра. Пока оно не меняется, меняются только размер и прозрачность оттенков */
  key: string;
  /** Оттенки (tint) не меняют форму куста: leaf – признаки на листьях, желтизна и болезни, fruit – спелый цвет */
  layers: { name: string; opacity: number; tint?: 'leaf' | 'fruit' }[];
}

/** 0 – листья бодрые, 1 – клонятся, 2 – повисли */
export type Droop = 0 | 1 | 2;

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
  /** На стебле видно место прививки */
  grafted?: boolean;
  /** Признак на листьях: не хватает азота (n), калия (k), фосфора (p) или ожог солями (b) */
  sign?: 'n' | 'k' | 'p' | 'b';
  /** Насколько он заметен, 0–1 */
  signPower?: number;
  /** Болезни и вредители: следы на листьях разрастаются, пока падает здоровье */
  diseases?: string[];
  /** Насколько повисли листья. Если не указано, решают вода, корни и здоровье */
  droop?: Droop;
  /** Размер куста: в тесном горшке он меньше обычного */
  size?: number;
  /** Куст уже собирали: травы после этого отрастают заново */
  cut?: boolean;
}

const KINDS = ['tomato', 'pepper', 'cucumber', 'weed', 'cactus', 'strawberry', 'basil', 'mint', 'sunflower'];
const DEFAULT_COLORS: Record<string, FruitColor> = { tomato: 'red', pepper: 'red', cucumber: 'green', weed: 'green', cactus: 'pink', strawberry: 'red', basil: 'green', mint: 'green', sunflower: 'yellow' };
/** Размер куста на снимках роста: доля от взрослого. Каждый следующий больше на одну и ту же долю */
const GROWN = Array.from({ length: 12 }, (_, i) => 0.36 ** (1 - i / 11));
const GROWN_NAMES = GROWN.map((_, i) => (i < 11 ? `g${i + 1}` : 'v4'));
/** Прогресс всходов, при котором сделаны снимки */
const SPROUTED = [0.2, 0.36, 0.52, 0.68, 0.85];
const SPROUTED_NAMES = ['p1', 'q1', 'q2', 'q3', 'p2'];
/** Снимки цветения и налива по порядку */
const BLOOM = ['f1', 'l1', 'f2', 'l2'];
const WEED_BLOOM = ['f1', 'f2', 'l1', 'f3', 'l2'];
const HEAD_BLOOM = ['l1', 'f1', 'f2', 'l2'];
/** С какого прогресса плод вырос до следующего снимка. Спелый цвет проступает на последнем */
const SWELL: [number, string][] = [[0.6, 'r2'], [0.38, 'h2'], [0.18, 'r1'], [0, 'h1']];
/** Ниже этой влажности листья повисают, а чуть раньше начинают клониться */
const WILT_WATER = 20;
const TIRED_WATER = 26;
/** Сразу после всходов на кусте два-три листа. До какого прогресса показывать эти снимки */
const YOUNG: [number, string][] = [[0.06, 'u1'], [0.12, 'u2']];

/** Во сколько раз снимок на сцене больше, чем в кадре */
const SEED_SCALE = 1.35;
const BUSH_SCALE: Record<string, number> = { pepper: 1.2, weed: 0.9, strawberry: 1.25, basil: 1.15, mint: 1.1 };

const clamp = (v: number) => Math.max(0, Math.min(1, v));
const pick = (names: string[], p: number) => names[Math.min(names.length - 1, Math.floor(p * names.length))];
const getNearest = (marks: number[], distance: (mark: number) => number) => marks.reduce((best, mark, i) => (distance(mark) < distance(marks[best]) ? i : best), 0);
const getTop = (name: string) => -PLANT_SHOTS[name][1];

/** Масштаб снимка: высота растёт плавно от кадра к кадру и не прыгает при их смене */
const getSmoothScale = (names: string[], marks: number[], value: number, shown: number) => {
  const last = marks.length - 1;
  const next = value > marks[last] ? last : Math.max(1, marks.findIndex((mark) => value <= mark));
  const share = Math.min(1, (value - marks[next - 1]) / (marks[next] - marks[next - 1]));
  const [from, to] = [getTop(names[next - 1]), getTop(names[next])];
  return (from + (to - from) * share) / getTop(names[shown]);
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

/** Какой след оставляет напасть: f – бурые пятна, m – белый налёт, t – бледные точки там, где пили сок */
const MARKS: Record<string, 'f' | 'm' | 't'> = { phytophthora: 'f', mildew: 'm', mites: 't', whitefly: 't', aphids: 't' };

/** Болезнь развивается: сначала мелкие пятна (1), а чем слабее растение, тем заметнее разросшиеся (2) */
const getIllness = (diseases: string[], health: number) => {
  const power = clamp((100 - health) / 60);
  const marks = new Set(diseases.flatMap((id) => MARKS[id] ?? []));
  return [...marks].flatMap((mark) => (mark === 't'
    ? [{ mark: 't2', opacity: 0.3 + 0.7 * power }]
    : [{ mark: `${mark}1`, opacity: 0.7 + 0.3 * power }, { mark: `${mark}2`, opacity: power }])).filter(({ opacity }) => opacity > 0);
};

/** Рамка снимка. У оттенков и следов болезни она общая с кустом, у плодов разного цвета – с красным */
export const getShotBox = (name: string) => PLANT_SHOTS[name] ?? PLANT_SHOTS[name.replace(/-ill-..$|-[nkpby]$/, '').replace(/-(purple|green|orange|yellow|pink|white)$/, '-red')];

/** Начало имени снимка: культура и, если нужно, форма */
const getShape = (kind: string, form?: FruitForm) => (form && SHOT_FORMS[kind]?.includes(form) ? `${kind}-${form}` : kind);

/** Гнилые корни не поднимают воду, поэтому листья повисают и в мокрой земле */
export const getDroop = ({ stage, water = 100, flood = 0, health = 100 }: PlantLook): Droop => {
  if (stage === 'seed') return 0;
  if (water < WILT_WATER || flood > ROT_LIMIT || health <= 0) return 2;
  return water < TIRED_WATER || flood > ROT_LIMIT - 8 ? 1 : 0;
};

export const getPlantFrame = ({ variety, strainId, stage, progress, health = 100, water = 100, flood = 0, cut = false, sign, signPower = 1, size = 1, diseases = [], droop = getDroop({ stage, progress, water, flood, health }) }: PlantLook): PlantFrame => {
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
    return { base, key: base, scale: SEED_SCALE, layers: [{ name: base, opacity: 1 }] };
  }

  let base = `${bush}-v4`;
  let scale = (stage !== 'sprout' && BUSH_SCALE[kind]) || 1;
  // Плоды и цветы поверх куста: спелый цвет проступает постепенно
  const top: { name: string; opacity: number; wilts: boolean; raw?: boolean; tint?: 'fruit' }[] = [];

  if (stage === 'sprout') {
    const i = getNearest(SPROUTED, (mark) => Math.abs(mark - p));
    const names = SPROUTED_NAMES.map((name) => `${young}-${name}`);
    base = names[i];
    scale = getSmoothScale(names, SPROUTED, p, i);
  } else if (stage === 'vegetative' && cactus && shape !== kind) {
    // Начинаем с высоты всходов, чтобы кактус не прыгнул
    const from = Math.max(0.36, getTop('cactus-p2') / getTop(base));
    scale *= from + (1 - from) * p;
  } else if (stage === 'vegetative' || herb) {
    // Травы набирают листья до самого сбора, а после срезки начинают с половины
    const grown = !herb ? 0.36 + p * 0.64 : stage === 'vegetative' ? 0.36 + p * 0.3 : stage === 'fruiting' ? 0.86 + p * 0.14 : cut ? 0.45 + p * 0.41 : 0.66 + p * 0.2;
    const i = getNearest(GROWN, (g) => Math.abs(Math.log(g / grown)));
    const names = GROWN_NAMES.map((name) => `${bush}-${name}`);
    base = names[i];
    scale *= getSmoothScale(names, GROWN, grown, i);
    const young = stage === 'vegetative' && YOUNG.find(([to]) => p < to);
    if (young && PLANT_SHOTS[`${bush}-${young[1]}`]) {
      scale *= getTop(base);
      base = `${bush}-${young[1]}`;
      scale /= getTop(base);
    }
  } else if (cactus) {
    if (stage === 'flowering') top.push({ name: `${bush}-l${p < 0.5 ? 1 : 2}-${color}`, opacity: 1, wilts: false });
    if (stage === 'fruiting') {
      top.push({ name: `${bush}-r2-raw`, opacity: 1, wilts: false }, { name: `${bush}-r2-${color}`, opacity: clamp(p * 1.2), wilts: false, tint: 'fruit' });
    }
  } else if (sunflower) {
    // Голова снята отдельно: раскрывается, потом семена темнеют
    if (stage === 'flowering') top.push({ name: `${bush}-${pick(HEAD_BLOOM, p)}-${color}`, opacity: 1, wilts: false });
    else {
      const isRipe = p >= 0.75;
      if (!isRipe) top.push({ name: `${bush}-l2-${color}`, opacity: 1, wilts: false });
      top.push({ name: `${bush}-r2-${color}`, opacity: clamp((p - 0.15) / 0.6), wilts: false, tint: isRipe ? undefined : 'fruit' });
    }
  } else if (stage === 'flowering') {
    base = `${bush}-${pick(kind === 'weed' ? WEED_BLOOM : BLOOM, p)}`;
  } else if (stage === 'fruiting') {
    const size = kind === 'weed' ? (p < 0.12 ? 'f4' : 'r2') : SWELL.find(([from]) => p >= from)![1];
    // У особых форм плоды лежат отдельным слоем на обычном кусте
    if (shape === kind || kind === 'weed') base = `${bush}-${size}`;
    else top.push({ name: `${shape}-${size}`, opacity: 1, wilts: true, raw: true });
    if (size === 'r2') top.push({ name: `${kind === 'weed' ? bush : shape}-r2`, opacity: clamp(kind === 'weed' ? (p - 0.1) * 1.2 : (p - 0.6) / 0.3), wilts: true, tint: 'fruit' });
  }

  const dry = droop === 2;
  const body = droop ? `${base}-${droop === 2 ? 'd' : 'e'}` : base;
  const layers: PlantFrame['layers'] = [{ name: body, opacity: 1 }];
  if (sign && !droop) layers.push({ name: `${base}-${sign}`, opacity: signPower, tint: 'leaf' });
  // Слабое растение желтеет
  const yellow = Math.max(clamp((60 - health) / 60) * 0.95, clamp((40 - water) / 40) * 0.5, clamp((flood - FLOOD_LIMIT) / 30) * 0.8);
  if (yellow > 0) layers.push({ name: `${body}-y`, opacity: yellow, tint: 'leaf' });
  layers.push(...getIllness(diseases, health).map(({ mark, opacity }) => ({ name: `${body}-ill-${mark}`, opacity, tint: 'leaf' as const })));
  for (const { name, opacity, wilts, raw, tint } of top) {
    if (opacity > 0) layers.push({ name: wilts ? `${name}${dry ? '-d' : ''}-${raw ? 'raw' : color}` : name, opacity, tint });
  }
  return { base: body, key: layers.filter((layer) => !layer.tint).map(({ name }) => name).join(), scale: scale * size, layers };
};

/** Прищипанный и подвязанный куст ниже и шире обычного */
export const getSpread = ({ tops = 0, tied = false }: PlantLook): [x: number, y: number] => [1 + 0.08 * tops + (tied ? 0.14 : 0), 1 - 0.08 * tops - (tied ? 0.08 : 0)];

/** Высота растения над землёй */
export const getPlantTop = (look: PlantLook): number => {
  const { layers, scale } = getPlantFrame(look);
  return Math.max(...layers.map(({ name }) => -(getShotBox(name)?.[1] ?? 0))) * scale * getSpread(look)[1];
};

/** Крупный снимок плода. Опунцию узнают по плоду, остальные кактусы – по цветущему растению */
const getPortrait = (variety: string, color: FruitColor, form?: FruitForm) =>
  `${getShape(getKind(variety), form === 'pads' ? undefined : form)}-${color}`;

export const getFruitShot = (variety: string, color = getDefaultColor(variety), form?: FruitForm): string =>
  `fruit-${getPortrait(variety, color, form)}`;

/** Пакет семян: на этикетке плод сорта */
export const getSeedPacket = (variety: string, color = getDefaultColor(variety), form?: FruitForm): string =>
  `/images/seeds/packet-${getPortrait(variety, color, form)}.webp`;
