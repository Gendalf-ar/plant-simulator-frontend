import { DRYING_CABINET, FREE_RACK } from '../config/equipment/presses';
import { EQUIPMENT_SHOP } from '../config/equipment';
import type { CuringJars, DryingRack } from '../types/equipment';
import { getVpd } from './air';
import type { RawBatch } from './rosin';
import { changeScent, CURE_SCENT } from './scent';

type Inventory = { id: string; quantity: number }[];
type Harvest = Pick<RawBatch, 'quality' | 'value'>;

/** Климат, который игрок выставил в сушильном шкафу */
export interface DryRoom {
  temperature: number;
  humidity: number;
}

const has = (inventory: Inventory, id: string) => inventory.some((i) => i.id === id && i.quantity > 0);
/** Товары в списке идут от простого к лучшему, работает лучший из купленных */
const findBest = <T extends { id: string }>(items: T[], inventory: Inventory): T | null => items.filter((item) => has(inventory, item.id)).at(-1) ?? null;

export const getRack = (inventory: Inventory): Pick<DryingRack, 'name' | 'dryingPlaces' | 'dryingMinutes' | 'climateSet'> =>
  findBest(EQUIPMENT_SHOP.dryingRacks.filter((i): i is DryingRack => 'dryingPlaces' in i), inventory) ?? FREE_RACK;

export const getJars = (inventory: Inventory): CuringJars | null =>
  findBest(EQUIPMENT_SHOP.dryingRacks.filter((i): i is CuringJars => 'curingPlaces' in i), inventory);

// ---------- Сушка в шкафу ----------

export const DRY_ROOM_LIMITS = {
  temperature: { min: 14, max: 30, step: 1 },
  humidity: { min: 40, max: 75, step: 1 },
} as const;
/** Обычная комната: шкаф из коробки сушит почти как сетка */
export const START_ROOM: DryRoom = { temperature: 21, humidity: 50 };

/** Влага уходит тем быстрее, чем суше и теплее воздух */
export const getDryingMinutes = ({ temperature, humidity }: DryRoom): number =>
  Math.round((DRYING_CABINET.dryingMinutes * getVpd(START_ROOM.temperature, START_ROOM.humidity)) / getVpd(temperature, humidity));
export const LONGEST_DRYING = getDryingMinutes({ temperature: DRY_ROOM_LIMITS.temperature.min, humidity: DRY_ROOM_LIMITS.humidity.max });

/** Лучшая и худшая прибавка от сушки в шкафу, в процентах */
const BEST_DRYING = 5;
const WORST_DRYING = -15;

/** Как климат шкафа изменит качество и цену, и что игроку об этом сказать */
export const judgeDrying = (room: DryRoom): { change: number; advice: string } => {
  const vpd = getVpd(room.temperature, room.humidity);
  const losses: [number, string][] = [
    [Math.max(0, room.temperature - 20) * 1.5, 'Тепло ускоряет сушку, но уносит аромат.'],
    [Math.max(0, vpd - 1) * 10, 'Воздух суховат: снаружи цветы пересохнут, а внутри останутся сырыми.'],
    [Math.max(0, room.humidity - 60) * 1.25, 'Воздух сырой: на цветах может появиться плесень.'],
  ];
  const lost = losses.reduce((sum, [loss]) => sum + loss, 0);
  const [worst, advice] = losses.reduce((a, b) => (b[0] > a[0] ? b : a));
  return {
    change: Math.max(WORST_DRYING, Math.round(BEST_DRYING - lost)),
    advice: worst < 0.5 ? 'Сушка медленная и бережная: аромат сохранится.' : advice,
  };
};

const improve = <T extends Harvest>(harvest: T, quality: number, value: number): T => ({
  ...harvest,
  quality: Math.min(100, Math.max(1, harvest.quality + quality)),
  value: harvest.value * value,
});

export const applyDrying = <T extends Harvest>(harvest: T, room: DryRoom): T => {
  const { change } = judgeDrying(room);
  return improve(harvest, change, 1 + change / 100);
};

// ---------- Выдержка в банках ----------

/** Четыре недели выдержки: после каждой банку проветривают */
export const CURE_STEPS = 4;
export const CURE_STEP_MINUTES = 30;
const CURE_QUALITY = 2;
const CURE_VALUE = 0.05;

export const canCure = (batch: RawBatch): boolean => (batch.kind ?? 'flower') === 'flower' && !batch.jar && (batch.cured ?? 0) < CURE_STEPS;

/** Закрывает банку до следующего проветривания */
export const closeJar = (batch: RawBatch, jars: CuringJars, now: number): RawBatch => {
  const steps = Math.min(jars.stepsPerAiring, CURE_STEPS - (batch.cured ?? 0));
  return { ...batch, jar: { until: now + steps * CURE_STEP_MINUTES * 60_000, steps } };
};

/** Проветривает банку. Пока её не откроют, выдержка ждёт и цветы не портятся */
export const openJar = (batch: RawBatch): RawBatch => {
  if (!batch.jar) return batch;
  const before = batch.cured ?? 0;
  const { steps } = batch.jar;
  const cured = before + steps;
  return { ...improve(batch, CURE_QUALITY * steps, (1 + CURE_VALUE * cured) / (1 + CURE_VALUE * before)), ...changeScent(batch.scent, CURE_SCENT * steps), cured, jar: undefined };
};

export const needsAiring = (batch: RawBatch, now: number): boolean => !!batch.jar && batch.jar.until <= now;
/** Полная прибавка к цене от выдержки, в процентах */
export const CURE_BONUS = Math.round(CURE_STEPS * CURE_VALUE * 100);
