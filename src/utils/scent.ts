import type { Scent } from '../config/seeds/scents';
import { ALL_SCENTS } from '../config/seeds/scents';
import { findStrain } from '../config/seeds/registry';
import { PlantVariety } from '../types/plant';
import type { PlantState } from '../types/plant';
import type { DryRoom } from './curing';
import type { Ripeness } from './ripeness';

/** Теплее этого на созревании запах начинает улетать */
export const COOL = 23;
const HEAT_LOSS = 3;
const MAX_HEAT_LOSS = 35;
/** Сила запаха у обычного по смолистости сорта, если всё сделано верно. Остальное добавит выдержка */
const FRESH = 82;
const PER_RESIN = 3;
const LATE_LOSS = 8;
export const CURE_SCENT = 4;
/** Просеивание и стирка в ледяной воде */
export const PREP_SCENT_LOSS = { sift: 2, hash: 5, live: 5 };

const over = (value: number, limit: number) => Math.max(0, value - limit);
const limit = (value: number) => Math.min(100, Math.max(1, Math.round(value)));

/** Складывает лишние градусы за дни созревания. До него тепло запаху не мешает */
export const addScentLog = (log: PlantState['scentLog'], days: number, plant: PlantState): PlantState['scentLog'] => {
  if (plant.variety !== PlantVariety.WEED || plant.stage !== 'fruiting' || days <= 0) return log;
  const [before, heat] = log ?? [0, 0];
  return [Number((before + days).toFixed(4)), Number((heat + days * over(plant.temperature, COOL)).toFixed(4))];
};

export interface ScentLoss { points: number; text: string }
export interface FreshScent { strength: number; losses: ScentLoss[] }

const getHeat = ({ scentLog, temperature }: Pick<PlantState, 'scentLog' | 'temperature'>): number =>
  scentLog?.[0] ? scentLog[1] / scentLog[0] : over(temperature, COOL);

/** Насколько сильно пахнет урожай, если снять его сейчас. unripe – сколько не дозрел, 0–1 */
export const rateScent = (plant: Pick<PlantState, 'strainId' | 'scentLog' | 'temperature'>, quality: number, unripe: number, isLate: boolean): FreshScent => {
  const heat = getHeat(plant);
  const losses: ScentLoss[] = [
    { points: Math.min(MAX_HEAT_LOSS, heat * HEAT_LOSS), text: `Созревал в тепле, в среднем ${Math.round(COOL + heat)}°. Прохлада до ${COOL}° сохранит больше запаха.` },
    { points: unripe * 100, text: 'Сняли рано: запах не успел набраться.' },
    { points: isLate ? LATE_LOSS : 0, text: 'Лучший момент прошёл, часть запаха улетела.' },
    { points: (100 - quality) * 0.2, text: 'Растению жилось трудно, и смолы в нём меньше.' },
  ].filter(({ points }) => points >= 1).sort((a, b) => b.points - a.points);
  const fresh = FRESH + PER_RESIN * ((findStrain(plant.strainId)?.resin ?? 3) - 3);
  return { strength: limit(losses.reduce((sum, { points }) => sum - points, fresh)), losses };
};

/** Запах канны при сборе. null – у других растений его не считают */
export const getFreshScent = (plant: PlantState, quality: number, ripeness: Ripeness): FreshScent | null => {
  if (plant.variety !== PlantVariety.WEED) return null;
  const unripe = ripeness.phase === 'early' ? ripeness.daysToBest / Math.max(0.01, plant.fruitingDurationDays) : 0;
  return rateScent(plant, quality, unripe, ripeness.phase === 'usual');
};

/** Сколько запаха уйдёт при сушке */
export const getDryScentLoss = ({ temperature, humidity }: DryRoom): number =>
  Math.round(2.5 * over(temperature, 18) + 0.6 * Math.max(0, 50 - humidity) + 0.8 * over(humidity, 62));

/** Горячие плиты и долгий отжим выпаривают запах */
export const getPressScentLoss = (heat: number, seconds: number): number => Math.round(0.8 * over(heat, 80) + over(seconds, 90) / 15);

/** Урожай, снятый до появления запахов, остаётся без отметки */
export const changeScent = (scent: number | undefined, change: number): { scent?: number } => (scent === undefined ? {} : { scent: limit(scent + change) });

const WORDS: [number, string][] = [[85, 'яркий'], [70, 'заметный'], [50, 'мягкий'], [0, 'едва слышен']];
export const describeStrength = (strength: number): string => WORDS.find(([from]) => strength >= from)![1];

/** Главный запах сорта и нотка */
export const getScents = (strainId: string): Scent[] => [...new Set(findStrain(strainId)?.aroma ?? [])];

// ---------- Запах недели ----------

export const ORDER_STRENGTH = 70;
/** Надбавка к обычной цене */
export const ORDER_BONUS = 0.5;

/** На этой неделе всем нужен один и тот же запах. За восемь недель проходят все */
export const getWeekScent = (week: number): Scent => ALL_SCENTS[(week * 3) % ALL_SCENTS.length];
export const fitsScentOrder = (item: { strainId: string; scent?: number }, week: number): boolean =>
  (item.scent ?? 0) >= ORDER_STRENGTH && getScents(item.strainId).includes(getWeekScent(week));
