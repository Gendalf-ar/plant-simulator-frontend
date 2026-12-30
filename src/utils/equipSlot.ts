import { EQUIPMENT_SHOP } from '../config/equipment';
import { MANUAL_TANK_LITERS } from '../config/equipment/automations';

const sensorSlots: Record<string, string> = {
  co2: 'sensor-co2',
  temperature: 'sensor-temp',
  humidity: 'sensor-humidity',
  'substrate-moisture': 'sensor-substrate',
};

const slots = new Map<string, string>();
const fill = (items: { id: string }[], slot: string) => items.forEach((item) => slots.set(item.id, slot));

fill(EQUIPMENT_SHOP.pots, 'pot');
fill(EQUIPMENT_SHOP.hydroSystems, 'pot');
fill(EQUIPMENT_SHOP.lights, 'light');
fill(EQUIPMENT_SHOP.substrates, 'substrate');
fill(EQUIPMENT_SHOP.boxes, 'box');
fill(EQUIPMENT_SHOP.coolers, 'cooler');
fill(EQUIPMENT_SHOP.heaters, 'heater');
fill(EQUIPMENT_SHOP.co2Generators, 'co2');
fill(EQUIPMENT_SHOP.timers, 'timer');
fill(EQUIPMENT_SHOP.climateControllers, 'climate');
fill(EQUIPMENT_SHOP.humidifiers, 'humidifier');
fill(EQUIPMENT_SHOP.variableExhausts, 'variable-exhaust');
fill(EQUIPMENT_SHOP.carbonFilters, 'filter');
fill(EQUIPMENT_SHOP.phMeters, 'ph-meter');
fill(EQUIPMENT_SHOP.tdsMeters, 'tds-meter');
fill(EQUIPMENT_SHOP.autoPHMeters, 'auto-ph-meter');
fill(EQUIPMENT_SHOP.autoTDSMeters, 'auto-tds-meter');
EQUIPMENT_SHOP.ventilations.forEach((v) => slots.set(v.id, v.type));
EQUIPMENT_SHOP.automations.forEach((a) => slots.set(a.id, `auto-${a.type}`));
EQUIPMENT_SHOP.sensors.forEach((s) => slots.set(s.id, sensorSlots[s.type]));

/** Слот, в который экипируется предмет. null – предмет не экипируется (семена, удобрения, лечение) */
export const getEquipSlot = (id: string): string | null => slots.get(id) ?? null;

/** Есть ли смысл спрашивать «купить и экипировать»: вещь надевается и ещё не стоит в саду */
export const canEquipOnBuy = (id: string, selected: object): boolean => {
  const slot = getEquipSlot(id);
  return slot !== null && (selected as Record<string, unknown>)[SLOT_KEYS[slot]] !== id;
};

export const getRequiredEquipmentLevel = (id: string): number =>
  Object.values(EQUIPMENT_SHOP).flat().find((item) => item.id === id)?.requiredLevel ?? 1;

/** Где в настройках сада записан предмет каждого слота */
export const SLOT_KEYS: Record<string, string> = {
  'pot': 'potId',
  'light': 'lightId',
  'substrate': 'substrateId',
  'box': 'boxId',
  'exhaust': 'exhaustId',
  'fan': 'fanId',
  'auto-water': 'autoWaterId',
  'auto-fertilizer': 'autoFertilizerId',
  'cooler': 'coolerId',
  'heater': 'heaterId',
  'co2': 'co2GeneratorId',
  'timer': 'timerId',
  'sensor-co2': 'sensorCo2Id',
  'sensor-temp': 'sensorTempId',
  'sensor-humidity': 'sensorHumidityId',
  'sensor-substrate': 'sensorSubstrateId',
  'sensor': 'sensorCo2Id',
  'climate': 'climateControllerId',
  'humidifier': 'humidifierId',
  'variable-exhaust': 'variableExhaustId',
  'filter': 'filterId',
  'ph-meter': 'phMeterId',
  'tds-meter': 'tdsMeterId',
  'auto-ph-meter': 'autoPHMeterId',
  'auto-tds-meter': 'autoTDSMeterId',
};

/** Объём бака при выбранной автоматике */
export const getTankLiters = (...automationIds: (string | null)[]): number =>
  Math.max(MANUAL_TANK_LITERS, ...EQUIPMENT_SHOP.automations.filter((a) => automationIds.includes(a.id)).map((a) => a.tankLiters));
