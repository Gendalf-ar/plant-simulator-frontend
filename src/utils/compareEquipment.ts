import { EQUIPMENT_SHOP } from '../config/equipment';
import type { HydroSystem } from '../types/equipment';
import { getEquipSlot, SLOT_KEYS } from './equipSlot';

export interface Difference {
  text: string;
  isBetter: boolean;
}

export type Comparison =
  /** Предмет не ставится в сад: семена, удобрения, мастерская */
  | { state: 'none' }
  /** В этом месте пока пусто */
  | { state: 'empty' }
  /** Стоит именно этот предмет */
  | { state: 'same' }
  | { state: 'other'; name: string; differences: Difference[] };

type Item = Record<string, unknown> & { id: string; name: string };

const signed = (value: number, unit: string) => `${value > 0 ? '+' : '−'}${Math.abs(value)}${unit}`;
const num = (item: Item, key: string, fallback = 0) => (typeof item[key] === 'number' ? (item[key] as number) : fallback);

/** Во сколько раз предмет ускоряет рост */
const getGrowth = (item: Item) => num(item, 'bonusGrowth', 1) * (1 + ((item.hydro as HydroSystem['hydro'] | undefined)?.bonus ?? 0)) * num(item, 'lightEfficiency', 1) * (item.climateControl === true ? 1.1 : 1);

const AMOUNTS: [key: string, label: string, unit: string, scale: number][] = [
  ['bonusHealth', 'здоровье', '', 1],
  ['bonusQuality', 'качество', '%', 1],
  ['airflow', 'очистка', ' м³/ч', 1],
  ['plantSlots', 'мест', '', 1],
  ['insulation', 'теплоизоляция', '%', 100],
  ['waterRetention', 'держит воду', '%', 100],
  ['capacity', 'бак', ' л', 1],
  ['tankLiters', 'бак', ' л', 1],
  ['durationHours', 'работает', ' ч', 1],
];
const FEATURES: [has: (item: Item) => boolean, yes: string, no: string][] = [
  [(i) => !!i.hydro, 'сама подаёт раствор', 'раствор подавать вручную'],
  [(i) => i.heats === true, 'греет в холод', 'не греет'],
  [(i) => i.autoTargets === true, 'сам подбирает климат', 'климат настраивать вручную'],
  [(i) => i.autoRefill === true, 'сам набирает воду', 'воду доливать вручную'],
  [(i) => i.spectrumType === 'full', 'полный спектр', 'неполный спектр'],
  [(i) => i.hasUV === true, 'есть УФ-свет', 'нет УФ-света'],
  [(i) => i.hasIR === true, 'есть ИК-свет', 'нет ИК-света'],
  [(i) => i.dimmable === true, 'регулировка яркости', 'без регулировки яркости'],
];

export const getDifferences = (item: Item, current: Item): Difference[] => {
  const result: Difference[] = [];
  const growth = Math.round((getGrowth(item) / getGrowth(current) - 1) * 100);
  if (growth) result.push({ text: `рост ${signed(growth, '%')}`, isBetter: growth > 0 });
  const crop = Math.round(((1 + num(item, 'bonusCrop') / 100) / (1 + num(current, 'bonusCrop') / 100) - 1) * 100);
  if (crop) result.push({ text: `урожай ${signed(crop, '%')}`, isBetter: crop > 0 });
  const food = Math.round((num(item, 'nutritionBonus', 1) / num(current, 'nutritionBonus', 1) - 1) * 100);
  if (food) result.push({ text: `питание ${signed(food, '%')}`, isBetter: food > 0 });
  const volume = Math.round((num(item, 'volumeMultiplier', 1) / num(current, 'volumeMultiplier', 1) - 1) * 100);
  // У гидропоники земли нет, сравнивать объём не с чем
  if (volume && !item.hydro && !current.hydro) result.push({ text: `объём земли ${signed(volume, '%')}`, isBetter: volume > 0 });
  for (const [key, label, unit, scale] of AMOUNTS) {
    const change = Math.round((num(item, key) - num(current, key)) * scale);
    if (change) result.push({ text: `${label} ${signed(change, unit)}`, isBetter: change > 0 });
  }
  // У датчиков точность – доля, у приборов для воды – погрешность, и там меньше значит лучше
  const accuracy = num(item, 'accuracy') - num(current, 'accuracy');
  if (accuracy) {
    const isSensor = 'type' in item;
    result.push({ text: accuracy > 0 === isSensor ? 'точнее' : 'менее точный', isBetter: accuracy > 0 === isSensor });
  }
  for (const [has, yes, no] of FEATURES) {
    if (has(item) !== has(current)) result.push({ text: has(item) ? yes : no, isBetter: has(item) });
  }
  return result;
};

const findItem = (id: string | null | undefined): Item | undefined =>
  (Object.values(EQUIPMENT_SHOP).flat() as unknown as Item[]).find((i) => i.id === id);

/** Чем предмет из магазина отличается от того, что сейчас стоит в саду */
export const compareWithEquipped = (id: string, selected: object): Comparison => {
  const item = findItem(id);
  const key = SLOT_KEYS[getEquipSlot(id) ?? ''];
  if (!item || !key) return { state: 'none' };
  const current = findItem((selected as Record<string, string | null>)[key]);
  if (!current) return { state: 'empty' };
  if (current.id === id) return { state: 'same' };
  return { state: 'other', name: current.name, differences: getDifferences(item, current) };
};
