import { getEquipSlot, getTankLiters, SLOT_KEYS } from './equipSlot';

/** Сохранённый набор: какие приборы стоят и как они настроены */
export interface GearKit {
  id: string;
  name: string;
  /** Когда набор сохранили в последний раз */
  at: number;
  gear: Record<string, string | null>;
  settings: Record<string, unknown>;
}

export const MAX_KITS = 5;
export const MAX_KIT_NAME = 20;
export const KIT_NAMES = ['Рост', 'Цветение', 'Жара', 'Зима'];

/** Бокс, горшок и земля в набор не входят: они заняты растениями и климата не касаются */
export const KIT_SLOTS = [
  'lightId', 'timerId', 'exhaustId', 'fanId', 'variableExhaustId', 'filterId', 'climateControllerId',
  'heaterId', 'coolerId', 'humidifierId', 'co2GeneratorId', 'autoWaterId', 'autoFertilizerId',
  'sensorTempId', 'sensorHumidityId', 'sensorCo2Id', 'sensorSubstrateId',
  'phMeterId', 'tdsMeterId', 'autoPHMeterId', 'autoTDSMeterId',
] as const;

/** Вода в баке, остаток CO₂ и воды в увлажнителе сюда не входят: набор не должен ничего доливать */
const KIT_SETTINGS = [
  'timerOnHour', 'timerOffHour', 'lightDimLevel', 'lightSpectrumMode', 'lightManualOverride',
  'uvEnabled', 'irEnabled', 'uvIntensity', 'irIntensity',
  'coolerMode', 'coolerTargetTemp', 'heaterMode', 'heaterTargetTemp',
  'targetTemperature', 'targetHumidity', 'targetCo2', 'co2Mode', 'humidifierMode', 'humidifierManual',
  'exhaustMode', 'exhaustManualSpeed',
  'autoWaterEnabled', 'autoWaterMode', 'autoWaterInterval', 'autoWaterThreshold',
  'autoFertilizerEnabled', 'autoFertilizerByPlan', 'autoFertilizerPicks', 'autoFertilizerTargetN', 'autoFertilizerTargetP', 'autoFertilizerTargetK',
  'targetPH',
] as const;

type Gear = Record<string, unknown>;
interface Owned { id: string; quantity: number; name: string }

export const readKit = (selected: object): Pick<GearKit, 'gear' | 'settings'> => {
  const from = selected as Gear;
  return {
    gear: Object.fromEntries(KIT_SLOTS.map((slot) => [slot, (from[slot] as string | null) ?? null])),
    settings: Object.fromEntries(KIT_SETTINGS.map((key) => [key, from[key]])),
  };
};

/** Есть ли что сохранять: стоит хотя бы один прибор */
export const hasKitGear = (selected: object): boolean => KIT_SLOTS.some((slot) => (selected as Gear)[slot]);

export interface KitChange {
  /** Приборы, которые встанут в сад */
  add: string[];
  /** Приборы, которые уйдут в инвентарь */
  remove: string[];
  /** Проданы или потеряны: на их месте останется то, что стоит сейчас */
  missing: string[];
  hasNewSettings: boolean;
  /** Сколько литров не поместится в бак, если он станет меньше */
  spill: number;
}

const isOwned = (inventory: Owned[], id: string) => inventory.some((i) => i.id === id && i.quantity > 0);
/** Прибор подходит к месту: сохранение могли поправить руками */
const fits = (slot: string, id: string) => SLOT_KEYS[getEquipSlot(id) ?? ''] === slot;

/** Что изменится, если включить набор */
export const compareKit = (kit: GearKit, selected: object, inventory: Owned[]): KitChange => {
  const now = selected as Gear;
  const change: KitChange = { add: [], remove: [], missing: [], hasNewSettings: false, spill: 0 };
  for (const slot of KIT_SLOTS) {
    const next = kit.gear[slot] ?? null;
    const current = (now[slot] as string | null) ?? null;
    if (next === current) continue;
    if (next && !(isOwned(inventory, next) && fits(slot, next))) {
      change.missing.push(next);
      continue;
    }
    if (next) change.add.push(next);
    if (current) change.remove.push(current);
  }
  change.hasNewSettings = KIT_SETTINGS.some((key) => JSON.stringify(kit.settings[key] ?? null) !== JSON.stringify(now[key] ?? null));
  const pick = (slot: 'autoWaterId' | 'autoFertilizerId') => {
    const next = kit.gear[slot] ?? null;
    return next && change.missing.includes(next) ? (now[slot] as string | null) : next;
  };
  change.spill = Math.max(0, (now.tankWater as number) - getTankLiters(pick('autoWaterId'), pick('autoFertilizerId')));
  return change;
};

export const isKitOn = ({ add, remove, hasNewSettings }: KitChange): boolean => !add.length && !remove.length && !hasNewSettings;

/** Снаряжение после включения набора. Воды и газа не прибавляется */
export const applyKit = <T extends object>(kit: GearKit, selected: T, inventory: Owned[]): T => {
  const next: Gear = { ...(selected as Gear) };
  const { missing } = compareKit(kit, selected, inventory);
  for (const slot of KIT_SLOTS) {
    const id = kit.gear[slot] ?? null;
    if (!id || !missing.includes(id)) next[slot] = id;
  }
  for (const key of KIT_SETTINGS) next[key] = kit.settings[key];
  next.tankCapacity = getTankLiters(next.autoWaterId as string | null, next.autoFertilizerId as string | null);
  next.tankWater = Math.min(next.tankWater as number, next.tankCapacity as number);
  return next as T;
};
