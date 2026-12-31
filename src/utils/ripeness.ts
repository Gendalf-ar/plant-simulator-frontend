import type { PlantState } from '../types/plant';

/** С какой спелости урожай уже можно снять, в процентах стадии созревания */
export const EARLIEST = 75;
/** Прибавка к весу, если попасть в лучший момент */
export const BEST_CROP = 0.06;
/** Насколько лучший момент раньше или позже полной спелости. Доля стадии созревания */
const PEAK = { from: -0.06, to: 0.08 };
/** Половина лучшего времени и за сколько после него прибавка сходит на нет: доля стадии, но не меньше стольких дней */
const FLAT = { share: 0.04, days: 0.2 };
const TAIL = { share: 0.3, days: 2 };
/** Сколько веса и качества теряет урожай, снятый до срока. Недобор считается от лучшего момента */
const EARLY_CROP = 1;
const EARLY_QUALITY = 0.9;
/** На столько можно поторопиться без потери качества */
const EARLY_SPARE = 0.06;
/** За какую часть стадии наливаются зёрна под лупой */
const SWELL = 0.3;

type Ripening = Pick<PlantState, 'plantId' | 'stage' | 'progress' | 'fruitingDurationDays' | 'health' | 'ripeDays' | 'wavesDone'>;

/** 0–1, постоянно для куста и сбора: соседние кусты созревают не в один день */
const getLuck = ({ plantId, wavesDone = 0 }: Ripening): number =>
  [...`${plantId}/${wavesDone}`].reduce((sum, char) => (sum * 31 + char.charCodeAt(0)) % 9973, 17) / 9973;

/** Урожай уже можно снять, хотя бы и раньше срока */
export const canPick = (plant: Ripening): boolean => plant.stage === 'fruiting' && plant.health > 0 && plant.progress >= EARLIEST;

export type Phase = 'early' | 'best' | 'late' | 'usual';

export interface Ripeness {
  /** early – зреет, best – лучший момент, late – прибавка уходит, usual – обычный спелый урожай */
  phase: Phase;
  /** Во сколько раз меняются вес и качество, если собрать сейчас */
  crop: number;
  quality: number;
  /** Сколько дней роста до лучшего момента. 0 – он наступил или прошёл */
  daysToBest: number;
  /** Дни относительно середины лучшего времени */
  shift: number;
  flat: number;
  tail: number;
  swell: number;
}

export const getRipeness = (plant: Ripening): Ripeness => {
  const total = Math.max(0.01, plant.fruitingDurationDays);
  const flat = Math.max(FLAT.share * total, FLAT.days);
  const tail = Math.max(TAIL.share * total, TAIL.days);
  const swell = SWELL * total;
  const isDone = plant.progress >= 100;
  const best = (PEAK.from + (PEAK.to - PEAK.from) * getLuck(plant)) * total;
  // Урожай из старого сохранения мог висеть давно: он обычный
  const shift = isDone ? (plant.ripeDays ?? Infinity) - best : (plant.progress / 100 - 1) * total - best;
  const base = { shift, flat, tail, swell, daysToBest: Math.max(0, -flat - shift) };
  if (shift < -flat) {
    const lack = (-flat - shift) / total;
    // Созревшее уже не хуже обычного: ждать лучшего момента необязательно
    const crop = 1 + BEST_CROP - EARLY_CROP * lack;
    return { ...base, phase: 'early', crop: isDone ? Math.max(1, crop) : crop, quality: isDone ? 1 : Math.min(1, 1 - EARLY_QUALITY * (lack - EARLY_SPARE)) };
  }
  if (shift <= flat) return { ...base, phase: 'best', crop: 1 + BEST_CROP, quality: 1 };
  const left = 1 - (shift - flat) / tail;
  return left > 0 ? { ...base, phase: 'late', crop: 1 + BEST_CROP * left, quality: 1 } : { ...base, phase: 'usual', crop: 1, quality: 1 };
};

export type Grain = 'small' | 'full' | 'faded';

/** Сколько зёрен видно в лупу */
export const GRAINS = 30;
/** Какое зерно созревает каким по счёту. Порядок перемешан, чтобы спелость не шла по лупе полосой */
const TURNS = Array.from({ length: GRAINS }, (_, i) => i).sort((a, b) => ((a * 7919 + 5) % 101) - ((b * 7919 + 5) % 101));

/** Что видно в лупу. Зёрна наливаются и тускнеют не разом: чем больше полных, тем ближе лучший момент */
export const getGrains = ({ shift, flat, tail, swell }: Ripeness): Grain[] =>
  Array.from({ length: GRAINS }, (_, i) => {
    const order = (TURNS[i] + 0.5) / GRAINS;
    if (shift < -flat - swell * (1 - order)) return 'small';
    return shift > flat + tail * order ? 'faded' : 'full';
  });
