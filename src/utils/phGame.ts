/** Правила «Точного pH»: сосуды, капли и перемешивание */
export interface Jar {
  liters: number;
  /** Что получится, когда всё размешается */
  ph: number;
  /** Что показывает прибор: он отстаёт */
  shown: number;
  min: number;
  max: number;
}

export interface PhGame {
  jars: Jar[];
  index: number;
  /** -1 – льётся кислота, 1 – щёлочь */
  pour: -1 | 0 | 1;
  /** Сколько секунд pH держится в норме */
  calm: number;
  time: number;
  isOver: boolean;
}

export type PhAction = { type: 'pour'; to: -1 | 0 | 1 } | { type: 'tick'; seconds: number };

export const PH_TIME = 60;
/** Столько pH должен продержаться в норме */
export const CALM_SECONDS = 0.7;
export const SCALE = { min: 4, max: 9 };
/** Полоса, которую любят растения в гидропонике */
const NORM = { min: 5.6, max: 6.5 };
const ZONES = [0.44, 0.38, 0.32, 0.28, 0.24];
/** Объём сосуда и на сколько меняется pH за секунду */
const SIZES = [{ liters: 5, speed: 1.1 }, { liters: 2, speed: 1.7 }, { liters: 10, speed: 0.7 }];
const MIX_SECONDS = 0.35;
/** Быстрее этого звёзды: три и две */
export const PH_STAR_SECONDS = [21, 32];

export const createPhGame = (random = Math.random): PhGame => {
  const shift = Math.floor(random() * 2);
  const jars = ZONES.map((width, i): Jar => {
    const min = NORM.min + random() * (NORM.max - NORM.min - width);
    const isAcid = (i + shift) % 2 === 0;
    const ph = isAcid ? 4.2 + random() * 0.6 : 7.4 + random() * 1.1;
    return { liters: SIZES[i % SIZES.length].liters, ph, shown: ph, min, max: min + width };
  });
  return { jars, index: 0, pour: 0, calm: 0, time: 0, isOver: false };
};

const isInside = (jar: Jar, ph: number) => ph >= jar.min && ph <= jar.max;

export const playPh = (game: PhGame, action: PhAction): PhGame => {
  if (game.isOver) return game;
  if (action.type === 'pour') return { ...game, pour: action.to };
  const { seconds } = action;
  const jar = game.jars[game.index];
  const { speed } = SIZES.find((s) => s.liters === jar.liters)!;
  const ph = Math.min(SCALE.max, Math.max(SCALE.min, jar.ph + game.pour * speed * seconds));
  const shown = jar.shown + (ph - jar.shown) * (1 - Math.exp(-seconds / MIX_SECONDS));
  const next = { ...jar, ph, shown };
  const isCalm = game.pour === 0 && isInside(jar, ph) && isInside(jar, shown);
  const calm = isCalm ? game.calm + seconds : 0;
  const time = Math.min(PH_TIME, game.time + seconds);
  const isDone = calm >= CALM_SECONDS;
  const index = game.index + (isDone ? 1 : 0);
  return {
    jars: game.jars.map((j, i) => (i === game.index ? next : j)),
    index,
    pour: isDone ? 0 : game.pour,
    calm: isDone ? 0 : calm,
    time,
    isOver: index >= game.jars.length || time >= PH_TIME,
  };
};

/** Звёзды: все сосуды и быстро – три, хотя бы три сосуда – одна */
export const getPhStars = ({ index, jars, time }: PhGame): number => {
  if (index < jars.length) return index >= 3 ? 1 : 0;
  return time <= PH_STAR_SECONDS[0] ? 3 : time <= PH_STAR_SECONDS[1] ? 2 : 1;
};

/** Цвета универсального индикатора: кислая вода красная, щелочная синяя */
const COLORS: [ph: number, rgb: [number, number, number]][] = [
  [4, [217, 72, 59]], [5, [239, 142, 53]], [6, [236, 200, 62]], [7, [111, 182, 80]], [8, [58, 154, 146]], [9, [59, 111, 181]],
];

export const getPhColor = (ph: number): string => {
  const i = Math.min(COLORS.length - 2, Math.max(0, Math.floor(ph) - COLORS[0][0]));
  const [from, a] = COLORS[i];
  const [, b] = COLORS[i + 1];
  const share = Math.min(1, Math.max(0, ph - from));
  return `rgb(${a.map((v, k) => Math.round(v + (b[k] - v) * share)).join(' ')})`;
};
